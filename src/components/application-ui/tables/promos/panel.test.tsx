import { promoService } from '@/services/promo.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import { adStatus, adStoreLabel, promoDateRange } from './constants';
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

/** Pantalla ancha (tabla) o de teléfono (tarjetas). */
function setWide(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })) as any;
}

describe('anuncios de todas las tiendas', () => {
  const storeAd = { ...ad, storeId: { _id: 's9', name: 'Super Fresh Market', image: '' } };

  beforeEach(() => {
    setWide(false);
    service.getAllPromosWithPagination.mockImplementation(async (params: any = {}) => {
      if (params.limit === 1) return page([], params.status ? 1 : 7);
      return params.status === 'pending' ? page([], 0) : page([storeAd], 7);
    });
  });

  it('sin tienda es la pantalla Anuncios de todas las tiendas, no la sección de tienda', async () => {
    renderWithProviders(<PromoDashboard />);

    expect(screen.getByRole('heading', { level: 1, name: 'Anuncios' })).toBeInTheDocument();
    expect(await screen.findByText('Oferta de pavo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Super Fresh Market' })).toHaveAttribute(
      'href',
      '/admin/management/stores/edit/s9'
    );
    expect(screen.getByText(/^Del 1 al 31 de diciembre/)).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.queryByText('Ahora en la tablet')).not.toBeInTheDocument();
    expect(screen.queryByText(/in_progress|Ads Management|Generic/)).not.toBeInTheDocument();
    // La administración general no arranca filtrada por estado.
    expect(service.getAllPromosWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 10, storeId: undefined })
    );
    expect(service.getAllPromosWithPagination).not.toHaveBeenCalledWith(
      expect.objectContaining({ status: 'in_progress' })
    );
  });

  it('una sola acción principal: «Nuevo anuncio» abre el formulario vacío y «Editar» el del anuncio', async () => {
    renderWithProviders(<PromoDashboard />);

    await userEvent.click(screen.getByRole('button', { name: 'Nuevo anuncio' }));
    expect(screen.getByText('dialogo:nuevo')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Oferta de pavo' }));
    expect(screen.getByText('dialogo:Oferta de pavo')).toBeInTheDocument();
  });

  it('en pantalla ancha la misma lista sale como tabla', async () => {
    setWide(true);
    renderWithProviders(<PromoDashboard />);

    expect(await screen.findByRole('columnheader', { name: 'Dónde se muestra' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: /Oferta de pavo/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Tablet' })).toBeInTheDocument();
  });

  it('el filtro por estado lo resuelve el servidor y vuelve a la primera página', async () => {
    renderWithProviders(<PromoDashboard />);
    await screen.findByText('Oferta de pavo');

    const states = screen.getByRole('group', { name: 'Filtrar por estado' });
    await userEvent.click(within(states).getByRole('button', { name: 'Programados' }));

    expect(await screen.findByText('Ningún anuncio coincide')).toBeInTheDocument();
    expect(service.getAllPromosWithPagination).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'pending', page: 1, limit: 10, storeId: undefined })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(await screen.findByText('Oferta de pavo')).toBeInTheDocument();
  });

  it('la búsqueda por título espera a que se deje de escribir y manda `q`', async () => {
    renderWithProviders(<PromoDashboard />);
    await screen.findByText('Oferta de pavo');

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar anuncio' }), 'pavo');

    await waitFor(() =>
      expect(service.getAllPromosWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'pavo', page: 1, limit: 10 })
      )
    );
    expect(service.getAllPromosWithPagination).not.toHaveBeenCalledWith(
      expect.objectContaining({ q: 'pav' })
    );
  });

  it('eliminar pregunta antes, dice qué anuncio y de qué tienda, y borra sólo al confirmar', async () => {
    service.deletePromo.mockResolvedValue({ data: {} } as any);
    renderWithProviders(<PromoDashboard />);

    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar Oferta de pavo' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('¿Eliminar este anuncio?')).toBeInTheDocument();
    expect(within(dialog).getByText('Super Fresh Market')).toBeInTheDocument();
    expect(service.deletePromo).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, eliminar' }));

    await waitFor(() => expect(service.deletePromo).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ad deleted'));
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

  it('el estado y la tienda se dicen con palabras, también lo que no se conoce', () => {
    expect(adStatus('in_progress')).toEqual({ label: 'Activo', tone: 'success' });
    expect(adStatus('active').label).toBe('Activo');
    expect(adStatus('pending').label).toBe('Programado');
    expect(adStatus('completed')).toEqual({ label: 'Terminado', tone: 'neutral' });
    expect(adStatus('raro')).toEqual({ label: 'raro', tone: 'neutral' });

    expect(adStoreLabel({ storeId: { _id: 's', name: 'La Placita', image: '' } })).toBe('La Placita');
    expect(adStoreLabel({ genericType: 'root' })).toBe('Todas las tiendas del sorteo');
    expect(adStoreLabel({})).toBe('Sin tienda');
  });

  it('el resumen de la tablet habla en singular, plural y cero', () => {
    expect([0, 1, 4].map(rotatingLabel)).toEqual([
      'Ningún anuncio rotando',
      '1 anuncio rotando',
      '4 anuncios rotando',
    ]);
  });
});
