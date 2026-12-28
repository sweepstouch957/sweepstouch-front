import { sweepstakesClient } from '@/services/sweepstakes.service';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderWithProviders } from 'src/test-utils/render';
import StoreSweepstakesPanel from './StoreSweepstakesPanel';

jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: {
    getSweepstakeByStoreId: jest.fn(),
    reasignSweepstake: jest.fn(),
    getStoreMetrics: jest.fn(),
    getDailyMetrics: jest.fn(),
    exportParticipants: jest.fn(),
    getAudienceByStore: jest.fn(),
    getAudienceHistory: jest.fn(),
  },
}));
jest.mock('@/hooks/fetching/sweepstakes/useSweepstakes', () => ({
  useSweepstakes: () => ({ data: [{ id: 'sw2', name: 'Sorteo B' }], isLoading: false }),
}));
jest.mock('@/components/base/confirm', () => ({ useConfirm: () => jest.fn() }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const client = sweepstakesClient as jest.Mocked<typeof sweepstakesClient>;

const renderPanel = () => {
  const onGoToSection = jest.fn();
  renderWithProviders(
    <StoreSweepstakesPanel
      storeId="s1"
      onGoToSection={onGoToSection}
    />
  );
  return { onGoToSection };
};

/** La ficha (StatTile) de una etiqueta: de ahí se leen su cifra y su ayuda. */
const tile = (label: string) => screen.getByText(label).parentElement as HTMLElement;

describe('sección Sorteos del panel de tienda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    client.getSweepstakeByStoreId.mockResolvedValue({ id: 'sw1', name: 'Sorteo A', participants: 12 } as any);
    client.getStoreMetrics.mockResolvedValue({
      metrics: {
        total: 1400,
        newUsers: 588,
        existingUsers: 812,
        byMethod: { tablet: 3, qr: 1 },
        recentParticipations: [
          {
            id: 'p1',
            customer: { phone: '+12015550142' },
            method: 'tablet',
            isNewUser: true,
            registeredAt: new Date().toISOString(),
          },
          { id: 'p2', customer: { phone: '9735550118' }, method: 'qr', isNewUser: false },
        ],
      },
    } as any);
    client.getDailyMetrics.mockResolvedValue({ dailyMetrics: [] } as any);
  });

  it('muestra los bloques del diseño con los números del sorteo activo', async () => {
    renderPanel();

    expect(await screen.findByText('Sorteo A')).toBeInTheDocument();
    await waitFor(() => expect(within(tile('Registros')).getByText('1,400')).toBeInTheDocument());
    expect(within(tile('Clientes nuevos')).getByText('588')).toBeInTheDocument();
    expect(within(tile('Ya registrados')).getByText('812')).toBeInTheDocument();
    // 1,400 registros en 14 días.
    expect(within(tile('Promedio por día')).getByText('100')).toBeInTheDocument();
    expect(await within(tile('Promedio por día')).findByText('Ayer: 0')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Sorteo activo', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '14 días', pressed: true })).toBeInTheDocument();
    expect(client.getStoreMetrics.mock.calls[0][1]).toMatchObject({ sweepstakeId: 'sw1' });

    for (const title of ['Registros por día', 'Por dónde se registran', 'Últimos registros']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
    expect(screen.getByText('75%')).toBeInTheDocument();

    const row = screen.getByRole('row', { name: /\(201\) 555-0142/ });
    expect(within(row).getByText('Tablet')).toBeInTheDocument();
    expect(within(row).getByText('Nuevo')).toBeInTheDocument();
    expect(within(row).getByText(/^Hoy, /)).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /\(973\) 555-0118/ })).getByText('Ya registrado')).toBeInTheDocument();
  });

  it('"Todos los sorteos" y "7 días" vuelven a pedir los números con ese filtro', async () => {
    renderPanel();
    await waitFor(() => expect(client.getStoreMetrics).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Todos los sorteos' }));
    await waitFor(() => expect(client.getStoreMetrics).toHaveBeenCalledTimes(2));
    expect(client.getStoreMetrics.mock.calls[1][1]!.sweepstakeId).toBeUndefined();

    fireEvent.click(screen.getByRole('button', { name: '7 días' }));
    await waitFor(() => expect(client.getDailyMetrics).toHaveBeenLastCalledWith(expect.objectContaining({ days: 7 })));
  });

  it('sin sorteo activo sólo ofrece "Todos los sorteos"', async () => {
    client.getSweepstakeByStoreId.mockRejectedValue({ response: { status: 404 } });
    renderPanel();

    expect(await screen.findByText('No hay un sorteo activo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos los sorteos', pressed: true })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sorteo activo' })).not.toBeInTheDocument();
    await waitFor(() => expect(client.getStoreMetrics).toHaveBeenCalled());
    expect(client.getStoreMetrics.mock.calls[0][1]!.sweepstakeId).toBeUndefined();
  });

  it('"Descargar participantes" exporta con el sorteo y el período elegidos', async () => {
    client.exportParticipants.mockResolvedValue({ total: 0, rows: [] });
    renderPanel();
    await screen.findByText('Sorteo A');
    await waitFor(() => expect(client.getStoreMetrics).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: 'Descargar participantes' }));

    await waitFor(() => expect(client.exportParticipants).toHaveBeenCalledTimes(1));
    expect(client.exportParticipants.mock.calls[0][0]).toMatchObject({ storeId: 's1', sweepstakeId: 'sw1' });
  });

  it('el ritmo normal va plegado y sólo pide sus datos al abrirlo', async () => {
    client.getAudienceByStore.mockResolvedValue({
      data: [{ dailyAverage: 41, totalContacts30d: 1230, daysWithData: 30, activationDaysExcluded: 0, customerCount: 9000 }],
    } as any);
    client.getAudienceHistory.mockResolvedValue({ data: [], trend: null } as any);
    renderPanel();
    await screen.findByText('Sorteo A');

    expect(client.getAudienceByStore).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }));

    expect(await screen.findByText('Un día normal')).toBeInTheDocument();
    expect(within(tile('Un día normal')).getByText('41')).toBeInTheDocument();
  });

  it('la nota final lleva a Captación', async () => {
    const { onGoToSection } = renderPanel();

    expect(screen.getByText('El mensaje de confirmación y la pausa a nuevos registros')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ir a Captación' }));
    expect(onGoToSection).toHaveBeenCalledWith('opt-in');
    await screen.findByText('Sorteo A');
  });
});
