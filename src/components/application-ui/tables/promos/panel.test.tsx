import { promoService } from '@/services/promo.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import { promoDateRange } from './constants';
import { PromoDashboard } from './panel';
import { adOrigin } from './store-ad-row';
import { rotatingLabel } from './store-ads-panel';

jest.mock('@/services/promo.service', () => ({
  promoService: { getAllPromosWithPagination: jest.fn(), deletePromo: jest.fn() },
}));
jest.mock('@/hooks/fetching/sweepstakes/useSweepstakes', () => ({
  useSweepstakes: () => ({ data: [], isLoading: false }),
}));
jest.mock('@/hooks/use-customization', () => ({ useCustomization: () => ({ stretch: false }) }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { getFixedT: () => (k: string) => k } }),
}));
jest.mock('../../dialogs/promo/promoDialog', () => ({
  CreateOrEditPromoModal: ({ promo }: any) => <div>dialogo:{promo ? promo.title : 'nuevo'}</div>,
}));
jest.mock('../../dialogs/promo/bulk-by-image-dialog', () => ({ BulkByImageDialog: () => null }));

const service = promoService as jest.Mocked<typeof promoService>;

const ad = {
  _id: 'p1',
  title: 'Oferta de pavo',
  imageMobile: 'https://img.example/a.png',
  type: 'tablet',
  category: 'custom',
  status: 'in_progress',
  isActive: true,
  startDate: '2026-12-01T12:00:00.000Z',
  endDate: '2026-12-31T12:00:00.000Z',
};
const page = (rows: any[], total: number) => ({
  customPromos: rows,
  genericPromos: [],
  meta: { customTotal: total, genericTotal: 0, total, skip: 0, limit: 10 },
});

// El primer render carga todo MUI: en frío pasa de los 5 s por defecto.
jest.setTimeout(30000);

beforeEach(() => {
  jest.clearAllMocks();
  service.getAllPromosWithPagination.mockImplementation(async (params: any = {}) => {
    // Los conteos piden 1 fila: 7 en total, 1 programado y 1 terminado (quedan 5 activos).
    if (params.limit === 1) return page([], params.status ? 1 : 7);
    return params.status === 'in_progress' ? page([ad], 5) : page([], 0);
  });
});

describe('anuncios de la tienda', () => {
  it('lista los anuncios y abre el formulario nuevo o el de edición', async () => {
    renderWithProviders(<PromoDashboard storeId="s1" />);

    expect(await screen.findByText('Oferta de pavo')).toBeInTheDocument();
    expect(screen.getByText(/^Del 1 al 31 de diciembre.* · De esta tienda$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Editar Oferta de pavo' }));
    expect(screen.getByText('dialogo:Oferta de pavo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo anuncio' }));
    expect(screen.getByText('dialogo:nuevo')).toBeInTheDocument();
  });

  it('abre en Activos, cuenta cada pestaña y dice cuántos rotan en la tablet', async () => {
    renderWithProviders(<PromoDashboard storeId="s1" />);

    expect(
      await screen.findByRole('button', { name: 'Activos 5', pressed: true })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Programados 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Terminados 1' })).toBeInTheDocument();
    expect(await screen.findByText('1 anuncio rotando')).toBeInTheDocument();
    expect(service.getAllPromosWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 's1', type: 'tablet', status: 'in_progress', limit: 1 })
    );
    expect(screen.getByRole('link', { name: 'Ver la tablet en vivo' })).toHaveAttribute(
      'href',
      '?tag=equipment'
    );
  });

  it('cambiar de pestaña pide ese estado y, si no hay nada, lo dice', async () => {
    renderWithProviders(<PromoDashboard storeId="s1" />);
    await screen.findByText('Oferta de pavo');

    await userEvent.click(screen.getByRole('button', { name: 'Terminados 1' }));

    expect(await screen.findByText('No hay anuncios con ese filtro')).toBeInTheDocument();
    expect(service.getAllPromosWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 's1', status: 'completed', page: 1, limit: 10 })
    );
  });

  it('eliminar pide confirmación, borra, refresca la lista y cierra el diálogo', async () => {
    service.deletePromo.mockResolvedValue({ data: {} } as any);
    renderWithProviders(<PromoDashboard storeId="s1" />);
    await screen.findByText('Oferta de pavo');
    const listCalls = service.getAllPromosWithPagination.mock.calls.length;

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar Oferta de pavo' }));
    expect(service.deletePromo).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' })
    );

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ad deleted'));
    expect(service.deletePromo).toHaveBeenCalledWith('p1');
    expect(service.getAllPromosWithPagination.mock.calls.length).toBeGreaterThan(listCalls);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 4000,
    });
  });

  it('si eliminar falla avisa con un toast, no con alert() del navegador', async () => {
    service.deletePromo.mockRejectedValue(new Error('x'));
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    renderWithProviders(<PromoDashboard storeId="s1" />);
    await screen.findByText('Oferta de pavo');

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar Oferta de pavo' }));
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' })
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('There was an error deleting the promotion.')
    );
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('si la lista no carga muestra el error con reintentar, no una lista vacía', async () => {
    service.getAllPromosWithPagination.mockRejectedValue(new Error('x'));
    renderWithProviders(<PromoDashboard storeId="s1" />);

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
    expect(screen.queryByText('No hay anuncios con ese filtro')).not.toBeInTheDocument();
    expect(screen.queryByText('Todavía no hay anuncios')).not.toBeInTheDocument();
  });
});

describe('anuncios de todas las tiendas', () => {
  it('sin tienda sigue siendo la administración general, no la sección de tienda', async () => {
    service.getAllPromosWithPagination.mockImplementation(async () => page([ad], 7));
    renderWithProviders(<PromoDashboard />);

    expect(await screen.findByText('Ads Management')).toBeInTheDocument();
    expect((await screen.findAllByText('Oferta de pavo')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Ahora en la tablet')).not.toBeInTheDocument();
    // La administración general no arranca filtrada por estado.
    expect(service.getAllPromosWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 10, storeId: undefined })
    );
    expect(service.getAllPromosWithPagination).not.toHaveBeenCalledWith(
      expect.objectContaining({ status: 'in_progress' })
    );
  });
});

describe('textos de un anuncio', () => {
  const today = new Date(2026, 11, 23);

  it('la vigencia repite el mes sólo si cambia y pone el año sólo si no es el de hoy', () => {
    expect(promoDateRange('2026-12-17T12:00:00', '2026-12-23T12:00:00', today)).toBe(
      'Del 17 al 23 de diciembre'
    );
    expect(promoDateRange('2026-11-30T12:00:00', '2026-12-05T12:00:00', today)).toBe(
      'Del 30 de noviembre al 5 de diciembre'
    );
    expect(promoDateRange('2026-12-30T12:00:00', '2027-01-05T12:00:00', today)).toBe(
      'Del 30 de diciembre al 5 de enero de 2027'
    );
    expect(promoDateRange('x', '2026-12-05T12:00:00', today)).toBe('');
  });

  it('el origen distingue lo de la tienda de lo que viene del sorteo', () => {
    expect(adOrigin({ category: 'custom' })).toBe('De esta tienda');
    expect(adOrigin({ category: 'generic' })).toBe('De sorteo');
    expect(adOrigin({ category: 'generic', sweepstakeId: { _id: 'w', name: 'TV semanal' } })).toBe(
      'De sorteo · TV semanal'
    );
  });

  it('el resumen de la tablet habla en singular, plural y cero', () => {
    expect([0, 1, 4].map(rotatingLabel)).toEqual([
      'Ningún anuncio rotando',
      '1 anuncio rotando',
      '4 anuncios rotando',
    ]);
  });
});
