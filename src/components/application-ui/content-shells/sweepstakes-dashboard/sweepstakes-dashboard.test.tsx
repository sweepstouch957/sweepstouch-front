import { sweepstakesClient } from '@/services/sweepstakes.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { lastActivityText } from './constants';
import SweepstakesDashboard from './sweepstakes-dashboard';

jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: {
    getCeoDashboard: jest.fn(),
    getAudienceDailyTotal: jest.fn(),
    getActiveStoresStatus: jest.fn(),
  },
}));
jest.mock('src/components/base/lazy-charts', () => ({
  BarChart: ({ xAxis }: any) => <div data-testid="barras">{xAxis[0].data.join('|')}</div>,
}));

const client = sweepstakesClient as jest.Mocked<typeof sweepstakesClient>;

beforeEach(() => {
  jest.clearAllMocks();
  client.getCeoDashboard.mockResolvedValue({
    success: true,
    data: [
      {
        id: 'sw1',
        name: 'Televisor de Navidad',
        status: 'in progress',
        startDate: '2026-12-01T12:00:00Z',
        endDate: '2026-12-31T12:00:00Z',
        totalParticipants: 200,
        totalNewUsers: 50,
        topStores: [{ storeId: 's1', storeName: 'Bravo Newark', participants: 120, newUsers: 30 }],
        storesLackingOptin: 1,
      },
    ],
    globalTrend: [{ date: '2026-12-01', count: 10, newUsers: 4 }],
  });
  client.getAudienceDailyTotal.mockResolvedValue({
    today: { total: 80, newUsers: 30, existingUsers: 50 },
    comparisons: { vsYesterday: { total: 100, delta: -20, deltaPercent: -20 } },
  } as any);
  client.getActiveStoresStatus.mockResolvedValue({
    summary: { totalActive: 10, online: 7, offline: 2, noDataToday: 1, belowAverage: 0 },
    data: [
      { storeId: 's1', storeName: 'Bravo Newark', status: 'ok', hoursSinceLastActivity: 1 },
      { storeId: 's2', storeName: 'Super Fresh', status: 'offline', hoursSinceLastActivity: 72 },
    ],
  } as any);
});

describe('Métricas de sorteos', () => {
  it('muestra los números de hoy y no manda filtros de entrada', async () => {
    renderWithProviders(<SweepstakesDashboard />);
    expect(await screen.findByText('-20.0%')).toBeInTheDocument();
    expect(screen.getByText('De 10 activas · 70%')).toBeInTheDocument();
    expect(client.getCeoDashboard).toHaveBeenCalledWith({});
    expect(await screen.findByText('1 sorteo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Quitar filtros' })).not.toBeInTheDocument();
    // El día se lee en hora local, no el anterior.
    expect(screen.getByTestId('barras')).toHaveTextContent('1 dic');
  });

  it('los filtros mandan los mismos parámetros que antes y se quitan juntos', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SweepstakesDashboard />);

    await user.click(screen.getByLabelText('Qué sorteos'));
    await user.click(screen.getByRole('option', { name: 'Sólo los que están en curso' }));
    await user.click(screen.getByLabelText('Cómo se registraron'));
    await user.click(screen.getByRole('option', { name: 'Con el código QR' }));
    await waitFor(() =>
      expect(client.getCeoDashboard).toHaveBeenLastCalledWith({ status: 'in progress', method: 'qr' })
    );

    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.queryByRole('button', { name: 'Quitar filtros' })).not.toBeInTheDocument();
  });

  it('cada sorteo lleva a sus resultados y cada tienda por revisar a su panel', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SweepstakesDashboard />);

    await user.click(screen.getByRole('button', { name: 'Por sorteo' }));
    expect(
      await screen.findByRole('link', { name: 'Ver resultados de Televisor de Navidad' })
    ).toHaveAttribute('href', '/admin/management/sweepstakes/sw1/stats');
    expect(screen.getByText('En curso')).toBeInTheDocument();
    expect(screen.getByText('Falta el enlace de registro en 1 tienda')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tiendas por revisar (1)' }));
    expect(screen.getByText('Hace 3 días')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver la tienda Super Fresh' })).toHaveAttribute(
      'href',
      '/admin/management/stores/edit/s2?tag=sweepstakes'
    );
    expect(screen.queryByRole('group', { name: 'Filtros' })).not.toBeInTheDocument();
  });

  it('una tienda que nunca registró dice «Nunca», no «hace 0 horas»', () => {
    expect(lastActivityText(null)).toBe('Nunca');
    expect(lastActivityText(1)).toBe('Hace 1 hora');
  });
});
