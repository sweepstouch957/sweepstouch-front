import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import Results from './results';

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
    startDate: '2026-12-24T15:00:00Z',
    audience: 51498,
    sent: 0,
    cost: 3012.63,
    ...over,
  }) as any;

const filters = { status: 'scheduled', title: '', page: 1, limit: 15, storeId: 's1' };

function renderResults(props: Partial<React.ComponentProps<typeof Results>> = {}) {
  const setFilters = jest.fn();
  const onDuplicate = jest.fn();
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  renderWithProviders(
    <Results
      campaigns={[campaign({}), campaign({ _id: 'c2', title: 'Recordatorio', status: 'completed', sent: 46863 })]}
      filters={filters}
      setFilters={setFilters}
      total={2}
      isLoading={false}
      storeId="s1"
      counts={{ scheduled: 1, completed: 1, all: 2 }}
      duplicableId="c1"
      onDuplicate={onDuplicate}
      {...props}
    />
  );
  return { setFilters, onDuplicate, open };
}

describe('campañas dentro de una tienda', () => {
  afterEach(() => jest.restoreAllMocks());

  it('pestañas por estado y tabla del diseño, sin Proveedor ni Tienda', () => {
    renderResults();
    const tabs = screen.getByRole('group', { name: 'Campañas por estado' });
    expect(within(tabs).getByRole('button', { name: 'Programadas 1' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(within(tabs).getByRole('button', { name: 'Todas' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar campaña' })).toBeInTheDocument();

    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Campaña',
      'Estado',
      'Sale',
      'Audiencia',
      'Entrega',
      'Costo',
    ]);
    expect(screen.getByText('Programada')).toBeInTheDocument();
    expect(screen.getByText('Enviada')).toBeInTheDocument();
    expect(screen.getByText('Estimado')).toBeInTheDocument();
    expect(screen.getByText('91%')).toBeInTheDocument();
  });

  it('cambiar de pestaña filtra por estado y vuelve a la página 1', async () => {
    const user = userEvent.setup();
    const { setFilters } = renderResults({ filters: { ...filters, page: 3 } });
    await user.click(screen.getByRole('button', { name: 'Enviadas 1' }));
    expect(setFilters).toHaveBeenCalledWith(expect.objectContaining({ status: 'completed', page: 1 }));
    await user.click(screen.getByRole('button', { name: 'Todas' }));
    expect(setFilters).toHaveBeenLastCalledWith(expect.objectContaining({ status: '', page: 1 }));
  });

  it('la fila abre los resultados; Editar y Duplicar no la abren', async () => {
    const user = userEvent.setup();
    const { onDuplicate, open } = renderResults();

    // "Duplicar" sólo en la campaña que se puede repetir (la última).
    expect(screen.getAllByRole('button', { name: 'Duplicar' })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Duplicar' }));
    expect(onDuplicate).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    expect(open).toHaveBeenLastCalledWith('/admin/management/campaings/edit/c1');

    await user.click(screen.getByRole('button', { name: 'Ver resultados' }));
    expect(open).toHaveBeenLastCalledWith('/admin/management/campaings/stats/c2', '_blank');

    await user.click(screen.getByText('Recordatorio'));
    expect(open).toHaveBeenCalledTimes(3);
  });

  it('eliminar una programada pide confirmación', async () => {
    const user = userEvent.setup();
    renderResults();
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(screen.getByText('¿Eliminar esta campaña programada?')).toBeInTheDocument();
  });

  it('sin campañas dice qué hacer; "Más filtros" guarda lo que el diseño no muestra', async () => {
    const user = userEvent.setup();
    renderResults({ campaigns: [], total: 0 });
    expect(screen.getByText('No hay campañas aquí')).toBeInTheDocument();
    expect(
      screen.getByText('Cambia el filtro o crea la primera con «Nueva campaña».')
    ).toBeInTheDocument();

    expect(screen.queryByText('Circularss')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Más filtros' }));
    expect(screen.getByText('Circularss')).toBeInTheDocument();
    expect(screen.queryByText('Todo estado')).not.toBeInTheDocument();
  });
});
