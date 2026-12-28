import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import {
  fetchRaspaQrBlob,
  getStoreGenericQr,
  getStoreWelcomeQr,
  upsertStoreGenericQr,
} from '@/services/qr.service';
import { shortLinkService } from '@/services/short-link.service';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { getStoreById } from '@/services/store.service';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { GeneratedQrRow } from './GeneratedQrRow';
import { LinktreeRow, RaspaRow } from './OtherQrRows';
import QrDuetMUI from './QrContainer';
import { formatFileSize, qrFileName } from './qr-parts';
import { useStoreQrs } from './use-store-qrs';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn() }),
}));
jest.mock('@/services/qr.service', () => ({
  ...jest.requireActual('@/services/qr.service'),
  getStoreGenericQr: jest.fn(),
  getStoreWelcomeQr: jest.fn(),
  getSweepstakeOptinQr: jest.fn(),
  upsertStoreGenericQr: jest.fn(),
  fetchRaspaQrBlob: jest.fn(),
}));
jest.mock('@/services/short-link.service', () => ({
  shortLinkService: { forStore: jest.fn() },
}));
jest.mock('@/services/store.service', () => ({
  ...jest.requireActual('@/services/store.service'),
  getStoreById: jest.fn(),
}));
// jsdom no dibuja en canvas: el QR que se baja se reemplaza por un canvas vacío.
jest.mock('qrcode.react', () => ({
  ...jest.requireActual('qrcode.react'),
  QRCodeCanvas: () => <canvas data-testid="qr-para-descargar" />,
}));

const httpError = (status: number, error?: string) => ({ response: { status, data: { error } } });
const doc = { slug: 'mi-tienda', link: 'https://st.sweepstouch.com/?slug=mi-tienda', qr: { secureUrl: 'x.png', publicId: 'p' }, updatedAt: '2026-12-01T10:00:00Z' };
const shortLink = {
  code: 'AB12CD',
  shortUrl: 'https://swtrcs.com/s/AB12CD',
  target: 'https://links.sweepstouch.com/?slug=mi-tienda',
  storeSlug: 'mi-tienda',
  hits: 1284,
  createdAt: '2026-12-01T10:00:00Z',
};
const rowProps = {
  kind: 'store' as const,
  loading: false,
  generating: false,
  onGenerate: jest.fn(),
  onPreview: jest.fn(),
  onRetry: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  (getStoreById as jest.Mock).mockResolvedValue({ _id: 's1', slug: 'mi-tienda', name: 'Mi tienda' });
  (getStoreWelcomeQr as jest.Mock).mockResolvedValue(null);
  (fetchRaspaQrBlob as jest.Mock).mockRejectedValue(httpError(404));
  (shortLinkService.forStore as jest.Mock).mockResolvedValue(shortLink);
  jest.spyOn(sweepstakesClient, 'getSweepstakeByStoreId').mockRejectedValue(httpError(404));
});

describe('QR que nunca se generó', () => {
  it('el 404 del QR genérico es «sin generar», no un error', async () => {
    (getStoreGenericQr as jest.Mock).mockRejectedValue(httpError(404));
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));

    await waitFor(() => expect(result.current.generic.loading).toBe(false));
    expect(result.current.generic.doc).toBeNull();
    expect(result.current.generic.error).toBe(false);
    expect(result.current.generic.expectedLink).toContain('slug=mi-tienda');
  });

  it('un fallo real del servidor sí se marca como error', async () => {
    (getStoreGenericQr as jest.Mock).mockRejectedValue(httpError(500));
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));
    // La consulta reintenta una vez antes de darse por vencida.
    await waitFor(() => expect(result.current.generic.error).toBe(true), { timeout: 4000 });
  });

  it('sin sorteo activo (404) no es error; raspa sin activar tampoco', async () => {
    (getStoreGenericQr as jest.Mock).mockResolvedValue(doc);
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));
    await waitFor(() => expect(result.current.sweepstake.loading).toBe(false));
    expect(result.current.sweepstake.id).toBeUndefined();
    expect(result.current.sweepstake.error).toBe(false);
    await waitFor(() => expect(result.current.raspa.notActive).toBe(true));
    expect(result.current.raspa.error).toBe(false);
  });

  it('trae el link corto del linktree con el identificador de la tienda', async () => {
    (getStoreGenericQr as jest.Mock).mockResolvedValue(doc);
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));
    await waitFor(() => expect(result.current.linktree.data).toEqual(shortLink));
    expect(shortLinkService.forStore).toHaveBeenCalledWith('mi-tienda');
    expect(result.current.linktree.error).toBe(false);
  });

  it('la fila muestra el estado neutro, sin alerta roja, con el link que llevará', () => {
    renderWithProviders(
      <GeneratedQrRow
        {...rowProps}
        doc={null}
        expectedLink="https://st.sweepstouch.com/?slug=mi-tienda"
      />
    );
    expect(screen.getByText('Registro en la tienda')).toBeInTheDocument();
    expect(screen.getByText('Sin generar')).toBeInTheDocument();
    expect(screen.getByText('st.sweepstouch.com/?slug=mi-tienda')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generar QR' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('filas de Links y QR', () => {
  it('un QR listo se copia y se descarga; el QR chico se dibuja en el navegador', async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onPreview = jest.fn();
    const { container } = renderWithProviders(
      <GeneratedQrRow
        {...rowProps}
        doc={doc as any}
        onPreview={onPreview}
      />
    );

    expect(screen.getByText('Listo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar QR' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /generar/i })).not.toBeInTheDocument();
    // Nada de imágenes de servicios de QR de afuera: es un SVG hecho acá.
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));
    expect(writeText).toHaveBeenCalledWith(doc.link);
    expect(toast.success).toHaveBeenCalledWith('Link copiado');

    await user.click(screen.getByRole('button', { name: 'Ver en grande: Registro en la tienda' }));
    expect(onPreview).toHaveBeenCalled();
  });

  it('«Volver a generar» aparece cuando cambió el identificador de la tienda', () => {
    renderWithProviders(
      <GeneratedQrRow
        {...rowProps}
        doc={doc as any}
        outdated
      />
    );
    expect(screen.getByText('Desactualizado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a generar' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Descargar QR' })).not.toBeInTheDocument();
  });

  it('si no se pudo consultar, ofrece reintentar', async () => {
    const user = userEvent.setup();
    const onRetry = jest.fn();
    renderWithProviders(
      <GeneratedQrRow
        {...rowProps}
        doc={null}
        loadError
        onRetry={onRetry}
      />
    );
    expect(screen.getByText('No se pudo cargar')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('raspa con el juego apagado no tiene link ni descarga', () => {
    renderWithProviders(
      <RaspaRow
        slug="mi-tienda"
        loading={false}
        notActive
        error={false}
        onRetry={jest.fn()}
      />
    );
    expect(screen.getByText('Juego apagado')).toBeInTheDocument();
    expect(screen.getByText('Sin link mientras el juego esté apagado')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('el linktree muestra su link corto y los clics reales', async () => {
    const user = userEvent.setup();
    const onDownload = jest.fn();
    renderWithProviders(
      <LinktreeRow
        slug="mi-tienda"
        data={shortLink}
        loading={false}
        error={false}
        onRetry={jest.fn()}
        onDownload={onDownload}
      />
    );
    expect(screen.getByText('swtrcs.com/s/AB12CD')).toBeInTheDocument();
    expect(screen.getByText(/1.?284 clics/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Descargar QR' }));
    expect(onDownload).toHaveBeenCalled();
  });
});

describe('sección Links y QR', () => {
  it('lista los seis códigos reales y el linktree compartido', async () => {
    (getStoreGenericQr as jest.Mock).mockResolvedValue(doc);
    renderWithProviders(<QrDuetMUI storeId="s1" />);

    ['Registro en la tienda', 'Sorteo activo', 'Postal de bienvenida', 'Póster', 'Linktree', 'Raspa y gana'].forEach(
      (name) => expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    );
    expect(screen.getByRole('heading', { name: 'Linktree compartido' })).toBeInTheDocument();

    expect(await screen.findByText('swtrcs.com/s/AB12CD')).toBeInTheDocument();
    // El slug va en la ruta: con `?slug=` el alias del linktree registraría en otra sucursal.
    expect(await screen.findByText('links.sweepstouch.com/poster/mi-tienda')).toBeInTheDocument();
    expect(await screen.findByText('Sin sorteo')).toBeInTheDocument();
    expect(await screen.findByText('Juego apagado')).toBeInTheDocument();
    expect(await screen.findByLabelText('Mostrar el linktree de')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Descargar todos' })).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  });

  it('sin nada listo no hay qué descargar', async () => {
    (getStoreById as jest.Mock).mockResolvedValue({ _id: 's1', name: 'Mi tienda' });
    (getStoreGenericQr as jest.Mock).mockRejectedValue(httpError(404));
    (shortLinkService.forStore as jest.Mock).mockRejectedValue(httpError(500));
    renderWithProviders(<QrDuetMUI storeId="s1" />);

    expect(await screen.findAllByText('Sin generar')).not.toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Descargar todos' })).toBeDisabled();
  });
});

describe('generar un QR', () => {
  it('si falla, se avisa con el mensaje del backend (antes fallaba en silencio)', async () => {
    (getStoreGenericQr as jest.Mock).mockRejectedValue(httpError(404));
    (upsertStoreGenericQr as jest.Mock).mockRejectedValue(httpError(500, 'Cloudinary no respondió'));
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));

    act(() => result.current.generate.store.mutate());

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Cloudinary no respondió'));
  });

  it('si sale bien, avisa y vuelve a pedir el QR', async () => {
    (getStoreGenericQr as jest.Mock).mockRejectedValueOnce(httpError(404)).mockResolvedValue(doc);
    (upsertStoreGenericQr as jest.Mock).mockResolvedValue({ success: true, generic: doc });
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));
    await waitFor(() => expect(result.current.generic.loading).toBe(false));

    await act(() => result.current.generate.store.mutateAsync());

    expect(toast.success).toHaveBeenCalled();
    await waitFor(() => expect(result.current.generic.doc).toEqual(doc));
  });

  it('avisa cuando el slug de la tienda cambió y el QR quedó viejo', async () => {
    (getStoreGenericQr as jest.Mock).mockResolvedValue({ ...doc, slug: 'slug-anterior' });
    const { result } = renderHookWithClient(() => useStoreQrs('s1'));
    await waitFor(() => expect(result.current.generic.outdated).toBe(true));
  });
});

describe('datos del QR', () => {
  it('el peso se muestra en KB, no como píxeles', () => {
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(undefined)).toBeUndefined();
  });
  it('el archivo se llama igual desde la fila y la vista previa', () => {
    expect(qrFileName('sweepstake', doc as any)).toBe('sweepstake-mi-tienda.png');
  });
});
