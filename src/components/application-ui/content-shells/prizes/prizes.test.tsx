import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { generateImage } from '@/services/ai.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import PrizeCreate from './prize-create';
import { PRIZE_DEFAULTS } from './prize-form';
import { DEFAULT_COLORS, prizeImagePrompt } from './prize-image-prompt';
import PrizesList from './prizes-list';

const push = jest.fn();
let role = 'admin';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/services/upload.service', () => ({ uploadCampaignImage: jest.fn() }));
jest.mock('@/services/ai.service', () => ({ generateImage: jest.fn() }));
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { role } }) }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: (href: string) => push(href), back: jest.fn() }),
}));

const http = api as jest.Mocked<typeof api>;
const upload = uploadCampaignImage as jest.Mock;

const prizes = [
  { _id: 'p1', name: 'Televisor', description: 'De 55 pulgadas', value: 400, image: 'https://img/tv.png' },
  { _id: 'p2', name: 'Año de compras', description: 'En la tienda' },
];

jest.setTimeout(30000);

beforeEach(() => {
  jest.clearAllMocks();
  role = 'admin';
  http.get.mockResolvedValue({ data: prizes });
  http.post.mockResolvedValue({ data: {} });
  http.delete.mockResolvedValue({ data: { success: true } });
  URL.createObjectURL = jest.fn(() => 'blob:foto');
  URL.revokeObjectURL = jest.fn();
});

describe('Premios', () => {
  const renderList = () =>
    renderWithProviders(
      <ConfirmProvider>
        <PrizesList />
      </ConfirmProvider>
    );

  it('muestra nombre y valor, y busca sin importar los acentos', async () => {
    renderList();
    expect(await screen.findByText('Televisor')).toBeInTheDocument();
    expect(screen.getByText('$400.00')).toBeInTheDocument();
    expect(screen.getByText('Sin valor')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 premios');

    await userEvent.type(screen.getByLabelText('Buscar premio'), 'ano');
    expect(screen.queryByText('Televisor')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 de 2 premios');

    await userEvent.click(screen.getByRole('button', { name: 'Quitar búsqueda' }));
    expect(screen.getByText('Televisor')).toBeInTheDocument();
  });

  it('elimina sólo después de confirmar', async () => {
    renderList();
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar «Televisor»' }));
    expect(http.delete).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, eliminar' })
    );
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith('/sweepstakes/prizes/p1'));
    await waitFor(() => expect(http.get).toHaveBeenCalledTimes(2));
  });
});

describe('Nuevo premio', () => {
  const name = () => screen.getByLabelText('Nombre del premio');
  const save = () => userEvent.click(screen.getByRole('button', { name: 'Crear premio' }));

  it('pide el nombre antes de guardar', async () => {
    renderWithProviders(<PrizeCreate />);
    await save();
    expect(await screen.findByText('Escribe el nombre del premio')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('sin valor ni foto manda esos campos vacíos y vuelve a la lista', async () => {
    renderWithProviders(<PrizeCreate />);
    await userEvent.type(name(), ' Bicicleta ');
    await save();
    await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/management/prizes'));
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledWith('/sweepstakes/prizes/', {
      name: 'Bicicleta',
      description: '',
      value: undefined,
      image: undefined,
      details: '',
    });
    expect(upload).not.toHaveBeenCalled();
  });

  it('sube la foto y manda el premio completo', async () => {
    upload.mockResolvedValue({ url: 'https://img/bici.png' });
    renderWithProviders(<PrizeCreate />);
    const photo = new File(['x'], 'bici.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('Archivo de la foto'), photo);
    expect(await screen.findByAltText('Foto elegida para el premio')).toHaveAttribute('src', 'blob:foto');
    await userEvent.type(name(), 'Bicicleta');
    await userEvent.type(screen.getByLabelText('Descripción (opcional)'), 'De montaña');
    await userEvent.type(screen.getByLabelText('Valor en dólares (opcional)'), '150.5');
    await userEvent.type(screen.getByLabelText('Detalles (opcional)'), 'Roja');
    await save();
    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/sweepstakes/prizes/', {
        name: 'Bicicleta',
        description: 'De montaña',
        value: 150.5,
        image: 'https://img/bici.png',
        details: 'Roja',
      })
    );
    expect(upload).toHaveBeenCalledWith(photo, 'prizes');
  });

  it('crea una imagen con lo escrito y los premios que ya existen', async () => {
    (generateImage as jest.Mock).mockImplementation(async (_p, _text, onImage, onDone) => {
      onImage({ url: 'https://img/ia.png' });
      onDone({});
    });
    renderWithProviders(<PrizeCreate />);
    await userEvent.type(name(), 'Bicicleta');
    await userEvent.click(screen.getByRole('button', { name: /¿No tienes foto\?/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Crear imagen' }));
    expect(await screen.findByAltText('Imagen creada para el premio')).toBeInTheDocument();
    expect((generateImage as jest.Mock).mock.calls[0][0]).toEqual({
      provider: 'gemini',
      prompt: prizeImagePrompt({ ...PRIZE_DEFAULTS, name: 'Bicicleta' }, DEFAULT_COLORS, []),
    });
  });

  it('no deja crear a quien no es administrador', () => {
    role = 'design';
    renderWithProviders(<PrizeCreate />);
    expect(screen.getByText('No tienes permiso para crear premios.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nombre del premio')).not.toBeInTheDocument();
  });
});
