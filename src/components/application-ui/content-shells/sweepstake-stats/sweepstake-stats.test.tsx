import { sweepstakesClient } from '@/services/sweepstakes.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { mergeStores } from './store-metrics';
import SweepstakeStats from './sweepstake-stats';
import { presetRange, tomorrowYmd } from './use-period';
import { participantsCsv } from './use-participants-export';

jest.mock('@/services/sweepstakes.service', () => ({
  NSA_ROLE_LABEL: { owner_manager: 'Owner / Manager', seller_brand: 'Seller / Brand' },
  sweepstakesClient: {
    getSweepstakeById: jest.fn(),
    getRegistrationsByStore: jest.fn(),
    getDailyMetrics: jest.fn(),
    exportParticipants: jest.fn(),
    getStoresBySweepstkesFiltered: jest.fn(),
  },
}));
jest.mock('src/components/base/lazy-charts', () => ({
  BarChart: () => <div data-testid="barras" />,
}));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { error: jest.fn() } }));

const client = sweepstakesClient as jest.Mocked<typeof sweepstakesClient>;

const person = (over = {}) => ({
  phone: '+12015551234',
  method: 'tablet',
  isNewUser: true,
  registeredAt: new Date(2025, 11, 12, 15, 20).toISOString(),
  participantNumber: 1,
  coupon: 'ABC',
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  client.getSweepstakeById.mockResolvedValue({
    name: 'Televisor de Navidad',
    status: 'in progress',
    startDate: '2026-12-01T12:00:00Z',
    endDate: '2026-12-31T12:00:00Z',
  } as any);
  client.getRegistrationsByStore.mockResolvedValue({
    totalRegistrations: 200,
    totalNewNumbers: 50,
    totalExistingNumbers: 150,
    stores: [
      { storeId: 's1', storeName: 'Bravo Newark', totalRegistrations: 120, totalParticipations: 300, newNumbers: 10 },
      { storeId: 's2', storeName: 'Super Fresh', totalRegistrations: 80, totalParticipations: 100, newNumbers: 40 },
    ],
  });
  client.getDailyMetrics.mockResolvedValue({
    dailyMetrics: [{ date: '2026-12-01', total: 10, newUsers: 4, existingUsers: 6 }],
  } as any);
  client.exportParticipants.mockResolvedValue({ total: 1, rows: [person()] });
  client.getStoresBySweepstkesFiltered.mockResolvedValue({
    total: 1,
    data: [{ storeId: 's3', storeName: 'Tienda Sin Gente', storeType: 'elite', totalParticipations: 0 }],
  });
});

const render = () => renderWithProviders(<SweepstakeStats sweepstakeId="sw1" />);

describe('Resultados de un sorteo', () => {
  it('cabecera en palabras simples y los números con el rango de siempre', async () => {
    render();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Televisor de Navidad' })
    ).toBeInTheDocument();
    expect(screen.getByText('En curso')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '‹ Sorteos' })).toHaveAttribute(
      'href',
      '/admin/management/sweepstakes'
    );
    expect(screen.getByRole('link', { name: 'Editar sorteo' })).toHaveAttribute(
      'href',
      '/admin/management/sweepstakes/sw1/checklist'
    );
    expect(await screen.findByText('25% de los participantes')).toBeInTheDocument();
    expect(client.getRegistrationsByStore).toHaveBeenCalledWith({
      startDate: '2025-05-01',
      endDate: tomorrowYmd(),
      method: undefined,
      sweepstakeId: 'sw1',
    });
    expect(client.getDailyMetrics).toHaveBeenCalledWith({ sweepstakeId: 'sw1', days: 30 });
  });

  it('filtra por fechas y forma de registro, y «Quitar filtros» vuelve al inicio', async () => {
    const user = userEvent.setup();
    render();
    await user.click(screen.getByLabelText('Fechas'));
    await user.click(screen.getByRole('option', { name: 'Últimos 7 días' }));
    await user.click(screen.getByLabelText('Cómo se registraron'));
    await user.click(screen.getByRole('option', { name: 'En la tablet de la tienda' }));

    const week = presetRange('week');
    await waitFor(() =>
      expect(client.getRegistrationsByStore).toHaveBeenLastCalledWith({
        startDate: week.startYmd,
        endDate: week.endYmd,
        method: 'tablet',
        sweepstakeId: 'sw1',
      })
    );
    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.getByLabelText('Fechas')).toHaveTextContent('Todas las fechas');
    expect(screen.queryByRole('button', { name: 'Quitar filtros' })).not.toBeInTheDocument();
  });

  it('ordena las tiendas por clientes nuevos y muestra todas las inscritas', async () => {
    const user = userEvent.setup();
    render();
    await user.click(screen.getByRole('button', { name: 'Por tienda' }));
    const names = () =>
      within(screen.getByRole('region', { name: 'Tiendas del sorteo' }))
        .getAllByText(/Bravo Newark|Super Fresh/)
        .map((el) => el.textContent);
    await screen.findByText('Bravo Newark');
    expect(names()).toEqual(['Bravo Newark', 'Super Fresh']);

    await user.click(screen.getByLabelText('Ordenar por'));
    await user.click(screen.getByRole('option', { name: 'Más clientes nuevos primero' }));
    expect(names()).toEqual(['Super Fresh', 'Bravo Newark']);

    await user.click(screen.getByRole('button', { name: 'Todas las del sorteo' }));
    expect(await screen.findByText('Tienda Sin Gente')).toBeInTheDocument();
    expect(client.getStoresBySweepstkesFiltered).toHaveBeenCalledWith('sw1', {
      page: 1,
      limit: 10,
      sortBy: 'participants',
      sortOrder: 'desc',
    });
  });

  it('lista los participantes y descarga el mismo rango', async () => {
    Object.assign(URL, { createObjectURL: jest.fn(() => 'blob:x'), revokeObjectURL: jest.fn() });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const user = userEvent.setup();
    render();
    await user.click(screen.getByRole('button', { name: 'Participantes' }));
    expect(await screen.findByText('(201) 555-1234')).toBeInTheDocument();
    expect(screen.getByText('En la tablet de la tienda')).toBeInTheDocument();

    client.exportParticipants.mockClear();
    await user.click(screen.getByRole('button', { name: 'Descargar en Excel' }));
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(client.exportParticipants).toHaveBeenCalledWith({
      sweepstakeId: 'sw1',
      startDate: '2025-05-01',
      endDate: tomorrowYmd(),
    });
    click.mockRestore();
  });

  it('el archivo descargado no cambia, y el rol sólo sale en sorteos de feria', () => {
    expect(participantsCsv([person()], false)).toBe(
      '#,Teléfono,Método,Tipo,Cupón,Fecha\n1,+12015551234,tablet,Nuevo,ABC,12/12/2025 15:20'
    );
    expect(participantsCsv([person({ isNewUser: false, coupon: null })], true)).toBe(
      '#,Teléfono,Método,Tipo,Rol,Cupón,Fecha\n1,+12015551234,tablet,Existente,Sin responder,N/A,12/12/2025 15:20'
    );
  });

  it('una tienda repetida se suma en una sola fila', () => {
    expect(
      mergeStores([
        { storeId: 'a', newNumbers: 1, totalRegistrations: 2 },
        { storeId: 'a', newNumbers: 3, totalRegistrations: 4 },
      ])
    ).toEqual([
      { storeId: 'a', newNumbers: 4, totalRegistrations: 6, totalParticipations: 0, existingNumbers: 0 },
    ]);
  });
});
