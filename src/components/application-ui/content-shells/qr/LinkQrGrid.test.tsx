import { fetchRaspaQrBlob } from '@/services/qr.service';
import { shortLinkService } from '@/services/short-link.service';
import { getAllStores } from '@/services/store.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import { downloadCanvasPng } from '../store-managment/panel/qr/qr-parts';
import { LinkQrGrid } from './LinkQrGrid';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn() }),
}));
jest.mock('@/services/store.service', () => ({ getAllStores: jest.fn() }));
jest.mock('@/services/short-link.service', () => ({ shortLinkService: { list: jest.fn() } }));
jest.mock('@/services/qr.service', () => ({ fetchRaspaQrBlob: jest.fn() }));
jest.mock('../store-managment/panel/qr/qr-parts', () => ({
  ...jest.requireActual('../store-managment/panel/qr/qr-parts'),
  downloadCanvasPng: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  (getAllStores as jest.Mock).mockResolvedValue([
    { _id: '1', name: 'Uno', slug: 'uno', active: true },
    { _id: '2', name: 'Dos', slug: 'dos', active: true },
    { _id: '3', name: 'Cerrada', slug: 'cerrada', active: false },
  ]);
});

it('póster: un QR por tienda activa y cada descarga es la de su tienda', async () => {
  const user = userEvent.setup();
  renderWithProviders(<LinkQrGrid kind="poster" />);
  expect(await screen.findByText('links.sweepstouch.com/poster/uno')).toBeInTheDocument();
  expect(screen.queryByText('Cerrada')).not.toBeInTheDocument();
  await user.click(screen.getAllByRole('button', { name: 'Descargar QR' })[1]);
  await waitFor(() => expect(downloadCanvasPng).toHaveBeenCalledTimes(1));
  expect(downloadCanvasPng).toHaveBeenCalledWith(expect.any(HTMLCanvasElement), 'poster-dos.png');
});

it('el filtro deja sólo la tienda elegida', async () => {
  renderWithProviders(<LinkQrGrid kind="welcome" storeId="2" />);
  expect(await screen.findByText('st.sweepstouch.com/w?slug=dos')).toBeInTheDocument();
  expect(screen.queryByText('Uno')).not.toBeInTheDocument();
});

it('linktree usa el link corto y avisa a la tienda que no lo tiene', async () => {
  (shortLinkService.list as jest.Mock).mockResolvedValue({
    links: [{ storeSlug: 'uno', shortUrl: 'https://swtrcs.com/s/AB12CD' }],
  });
  renderWithProviders(<LinkQrGrid kind="linktree" />);
  expect(await screen.findByText('swtrcs.com/s/AB12CD')).toBeInTheDocument();
  expect(screen.getByText(/Todavía no tiene link corto/)).toBeInTheDocument();
});

it('raspa con el juego apagado no descarga un QR muerto', async () => {
  (fetchRaspaQrBlob as jest.Mock).mockRejectedValue({ response: { status: 404 } });
  const user = userEvent.setup();
  renderWithProviders(<LinkQrGrid kind="raspa" storeId="1" />);
  await user.click(await screen.findByRole('button', { name: 'Descargar QR' }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('juego apagado')));
});
