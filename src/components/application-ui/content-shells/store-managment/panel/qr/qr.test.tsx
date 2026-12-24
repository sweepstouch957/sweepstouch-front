import { act, screen, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import {
  fetchRaspaQrBlob,
  getStoreGenericQr,
  getStoreWelcomeQr,
  upsertStoreGenericQr,
} from '@/services/qr.service';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { getStoreById } from '@/services/store.service';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { GeneratedQrCard } from './GeneratedQrCard';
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
jest.mock('@/services/store.service', () => ({
  ...jest.requireActual('@/services/store.service'),
  getStoreById: jest.fn(),
}));

const httpError = (status: number, error?: string) => ({ response: { status, data: { error } } });
const doc = { slug: 'mi-tienda', link: 'https://st.sweepstouch.com/?slug=mi-tienda', qr: { secureUrl: 'x.png', publicId: 'p' }, updatedAt: '2026-12-01T10:00:00Z' };

beforeEach(() => {
  jest.clearAllMocks();
  (getStoreById as jest.Mock).mockResolvedValue({ _id: 's1', slug: 'mi-tienda', name: 'Mi tienda' });
  (getStoreWelcomeQr as jest.Mock).mockResolvedValue(null);
  (fetchRaspaQrBlob as jest.Mock).mockRejectedValue(httpError(404));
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

  it('la tarjeta muestra el estado neutro, sin alerta roja', () => {
    renderWithProviders(
      <GeneratedQrCard kind="store"
doc={null}
loading={false}
expectedLink="https://st.sweepstouch.com/?slug=mi-tienda"
generating={false}
onGenerate={jest.fn()}
onPreview={jest.fn()} />
    );
    expect(screen.getByText('QR aún no generado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generar QR' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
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
  it('el archivo se llama igual desde la tarjeta y la vista previa', () => {
    expect(qrFileName('sweepstake', doc as any)).toBe('sweepstake-mi-tienda.png');
  });
});
