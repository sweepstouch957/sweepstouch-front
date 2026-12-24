import { campaignClient } from '@/services/campaing.service';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import NetworkCampaignsList from './NetworkCampaignsList';

jest.mock('@/services/campaing.service', () => ({
  campaignClient: { getRcsSummary: jest.fn(), deleteCampaign: jest.fn() },
}));
jest.mock('@/hooks/stores/useStoresWithoutFilter', () => ({
  useStoresWithoutFilters: () => ({ data: [], isLoading: false }),
}));

const campaign = (over: Record<string, unknown>) =>
  ({
    _id: 'c1',
    title: 'Ofertas de la semana',
    type: 'MMS',
    status: 'scheduled',
    platform: 'infobip',
    store: { _id: 's1', name: 'Súper La Esquina' },
    startDate: '2026-12-24T15:00:00Z',
    audience: 51498,
    sent: 0,
    cost: 3012.63,
    ...over,
  }) as any;

const filters = { status: '', title: '', page: 2, limit: 15 };

function renderList(props: Partial<React.ComponentProps<typeof NetworkCampaignsList>> = {}) {
  const setFilters = jest.fn();
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  renderWithProviders(
    <NetworkCampaignsList
      campaigns={[
        campaign({}),
        campaign({ _id: 'c2', title: 'Recordatorio', status: 'completed', sent: 46863 }),
      ]}
      filters={filters}
      setFilters={setFilters}
      total={40}
      isLoading={false}
      {...props}
    />
  );
  return { setFilters, open };
}

describe('listado general de campañas', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('tabla con tienda y proveedor, estados en palabras y números de la fila', () => {
    renderList();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Campaña',
      'Tienda',
      'Estado',
      'Sale',
      'Proveedor',
      'Audiencia',
      'Entrega',
      'Costo',
    ]);
    expect(screen.getByText('Programada')).toBeInTheDocument();
    expect(screen.getByText('Enviada')).toBeInTheDocument();
    expect(screen.getByText('Estimado')).toBeInTheDocument();
    expect(screen.getByText('91%')).toBeInTheDocument();
    expect(screen.getAllByText('Infobip')).toHaveLength(2);
    expect(screen.getByText('40 campañas')).toBeInTheDocument();
  });

  it('cada acción va a donde iba: resultados, edición y la tienda', async () => {
    const user = userEvent.setup();
    const { open } = renderList();

    await user.click(screen.getByRole('button', { name: 'Ver resultados de Recordatorio' }));
    expect(open).toHaveBeenLastCalledWith('/admin/management/campaings/stats/c2', '_blank');

    await user.click(screen.getByRole('button', { name: 'Editar Ofertas de la semana' }));
    expect(open).toHaveBeenLastCalledWith('/admin/management/campaings/edit/c1');

    await user.click(screen.getAllByRole('button', { name: 'Abrir la tienda Súper La Esquina' })[0]);
    expect(open).toHaveBeenLastCalledWith('/admin/management/stores/edit/s1', '_blank');
    expect(open).toHaveBeenCalledTimes(3);

    // La fila entera abre los resultados.
    await user.click(screen.getByText('Recordatorio'));
    expect(open).toHaveBeenLastCalledWith('/admin/management/campaings/stats/c2', '_blank');

    // Lo enviado ya no se edita ni se elimina; sólo lo programado se puede eliminar.
    expect(screen.queryByRole('button', { name: 'Editar Recordatorio' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Eliminar/ })).toHaveLength(1);
  });

  it('eliminar pide confirmación y borra esa campaña, ninguna otra', async () => {
    const user = userEvent.setup();
    (campaignClient.deleteCampaign as jest.Mock).mockResolvedValue({});
    renderList();

    await user.click(screen.getByRole('button', { name: 'Eliminar Ofertas de la semana' }));
    expect(campaignClient.deleteCampaign).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('¿Eliminar esta campaña programada?')).toBeInTheDocument();
    expect(within(dialog).getByText('Súper La Esquina')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Sí, eliminar' }));
    await waitFor(() => expect(campaignClient.deleteCampaign).toHaveBeenCalledTimes(1));
    expect((campaignClient.deleteCampaign as jest.Mock).mock.calls[0][0]).toBe('c1');
  });

  it('las pestañas filtran por estado y vuelven a la página 1', async () => {
    const user = userEvent.setup();
    const { setFilters } = renderList();
    const tabs = screen.getByRole('group', { name: 'Campañas por estado' });
    expect(within(tabs).getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(within(tabs).getByRole('button', { name: 'Enviadas' }));
    expect(setFilters).toHaveBeenLastCalledWith({ ...filters, status: 'completed', page: 1 });
  });

  it('el buscador filtra por título al dejar de escribir', () => {
    jest.useFakeTimers();
    try {
      const { setFilters } = renderList();
      fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar campaña por título' }), {
        target: { value: ' ofertas ' },
      });
      expect(setFilters).not.toHaveBeenCalled();
      act(() => {
        jest.advanceTimersByTime(400);
      });
      expect(setFilters).toHaveBeenCalledWith({ ...filters, title: 'ofertas', page: 1 });
    } finally {
      jest.useRealTimers();
    }
  });

  it('"Quitar filtros" deja sólo el tamaño de página', async () => {
    const user = userEvent.setup();
    const { setFilters } = renderList({
      filters: { ...filters, status: 'scheduled', type: 'MMS', storeId: 's1', limit: 25 },
    });
    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(setFilters).toHaveBeenLastCalledWith({
      status: '',
      type: '',
      platform: '',
      startDate: '',
      endDate: '',
      storeId: '',
      deliveryRate: '',
      circularss: '',
      page: 1,
      limit: 25,
    });
  });

  it('páginas con Anterior y Siguiente, y cuántas por página', async () => {
    const user = userEvent.setup();
    const { setFilters } = renderList();
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(setFilters).toHaveBeenLastCalledWith({ ...filters, page: 3 });
    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(setFilters).toHaveBeenLastCalledWith({ ...filters, page: 1 });

    await user.click(screen.getByRole('combobox', { name: 'Por página' }));
    await user.click(screen.getByRole('option', { name: '50' }));
    expect(setFilters).toHaveBeenLastCalledWith({ ...filters, limit: 50, page: 1 });
  });

  it('sin campañas dice qué hacer y no ofrece páginas', () => {
    renderList({ campaigns: [], total: 0 });
    expect(screen.getByText('No hay campañas que mostrar')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Páginas de campañas' })).not.toBeInTheDocument();
  });

  it('en tarjetas (teléfono) están los mismos datos y acciones', () => {
    renderList({ forceCards: true });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    // El año sólo se escribe si la campaña no es de este año.
    expect(screen.getAllByText(/^Sale: Jue 24 dic( 2026)? · 10:00 am, hora NY$/)).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Eliminar Ofertas de la semana' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver resultados de Recordatorio' })).toBeInTheDocument();
  });
});
