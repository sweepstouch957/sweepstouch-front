import { campaignClient } from '@/services/campaing.service';
import { getCampaignHold, updateStorePatch, type Store } from '@/services/store.service';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderWithProviders } from 'src/test-utils/render';
import StoreOptinPanel from './StoreOptinPanel';

jest.mock('@/services/campaing.service', () => ({
  campaignClient: { getOptinMmsCount: jest.fn() },
}));
jest.mock('@/services/store.service', () => ({
  getCampaignHold: jest.fn(),
  updateStorePatch: jest.fn(),
}));
const confirm = jest.fn();
jest.mock('@/components/base/confirm', () => ({ useConfirm: () => confirm }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const getCount = campaignClient.getOptinMmsCount as jest.Mock;
const getHold = getCampaignHold as jest.Mock;
const patchStore = updateStorePatch as jest.Mock;

const makeStore = (extra: Partial<Store> = {}) =>
  ({ _id: 's1', id: 's1', name: 'Tienda Uno', active: true, ...extra }) as Store;

const HOLD_OFF = { active: false, since: null, releasedSweepstakes: [] };

/**
 * La ficha (StatTile) de una etiqueta: de ahí se leen su cifra y su ayuda.
 * «Con mensaje» y «Sin mensaje» también están en la leyenda del gráfico, más abajo.
 */
const tile = (label: string) => screen.getAllByText(label)[0].parentElement as HTMLElement;

describe('sección Captación del panel de tienda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getCount.mockResolvedValue({ sent: 1140, skipped: 96, total: 1236, estimatedCost: 66.69 });
    getHold.mockResolvedValue({ hold: HOLD_OFF, sweepstakes: [], held: 0 });
    patchStore.mockResolvedValue({});
    confirm.mockResolvedValue(true);
  });

  it('ofrece las 3 opciones con su precio y guarda al elegir', async () => {
    renderWithProviders(
      <StoreOptinPanel
        storeId="s1"
        store={makeStore()}
      />
    );

    const options = within(screen.getByRole('group', { name: 'Al registrarse, el cliente recibe' }));
    expect(options.getByRole('button', { name: /Mensaje con imagen/, pressed: true })).toHaveTextContent(
      '$0.0585 por registro'
    );
    expect(options.getByRole('button', { name: /Nada/ })).toHaveTextContent('Sin costo');

    fireEvent.click(options.getByRole('button', { name: /Sólo texto/ }));

    await waitFor(() => expect(patchStore).toHaveBeenCalledWith('s1', { optinConfirmation: 'sms' }));
  });

  it('los resultados muestran registros, con y sin mensaje, y el costo de la opción elegida', async () => {
    renderWithProviders(
      <StoreOptinPanel
        storeId="s1"
        store={makeStore({ optinConfirmation: 'sms' })}
      />
    );

    expect(screen.getByRole('button', { name: 'Este mes', pressed: true })).toBeInTheDocument();
    await waitFor(() => expect(within(tile('Registros')).getByText('1,236')).toBeInTheDocument());
    expect(within(tile('Con mensaje')).getByText('1,140')).toBeInTheDocument();
    expect(within(tile('Con mensaje')).getByText('Recibieron la confirmación · 92%')).toBeInTheDocument();
    expect(within(tile('Sin mensaje')).getByText('96')).toBeInTheDocument();
    // 1,140 mensajes de sólo texto a $0.019.
    expect(within(tile('Costo estimado')).getByText('$21.66')).toBeInTheDocument();
    expect(within(tile('Costo estimado')).getByText('1,140 × $0.019')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Últimos 6 meses' })).toBeInTheDocument();
  });

  it('cambiar de mes pide los resultados de ese mes', async () => {
    renderWithProviders(
      <StoreOptinPanel
        storeId="s1"
        store={makeStore()}
      />
    );
    await waitFor(() => expect(within(tile('Registros')).getByText('1,236')).toBeInTheDocument());
    const before = getCount.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Mes pasado' }));

    expect(screen.getByRole('button', { name: 'Mes pasado', pressed: true })).toBeInTheDocument();
    await waitFor(() => expect(getCount.mock.calls.length).toBeGreaterThan(before));
  });

  it('si los resultados no cargan no inventa ceros', async () => {
    getCount.mockRejectedValue(new Error('boom'));
    renderWithProviders(
      <StoreOptinPanel
        storeId="s1"
        store={makeStore()}
      />
    );

    expect(await screen.findByText(/No se pudieron cargar los resultados/)).toBeInTheDocument();
    expect(within(tile('Registros')).getByText('—')).toBeInTheDocument();
  });

  it('la pausa apagada se activa con confirmación, desde la fecha elegida', async () => {
    renderWithProviders(
      <StoreOptinPanel
        storeId="s1"
        store={makeStore()}
      />
    );

    expect(screen.getByText('Apagada')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-20' } });
    const activate = screen.getByRole('button', { name: 'Activar pausa' });
    await waitFor(() => expect(activate).toBeEnabled());
    fireEvent.click(activate);

    await waitFor(() => expect(patchStore).toHaveBeenCalledTimes(1));
    expect(confirm).toHaveBeenCalledTimes(1);
    const { campaignHold } = patchStore.mock.calls[0][1];
    expect(campaignHold.active).toBe(true);
    expect(new Date(campaignHold.since).getTime()).toBe(new Date(2026, 11, 20).getTime());
  });

  it('con la pausa prendida dice cuántos hay en pausa y deja habilitar por sorteo', async () => {
    const hold = { active: true, since: '2026-12-20T05:00:00.000Z', releasedSweepstakes: [] };
    getHold.mockResolvedValue({
      hold,
      held: 37,
      sweepstakes: [{ id: 'sw1', name: 'Sorteo A', status: null, count: 37, lastAt: '', released: false }],
    });
    renderWithProviders(
      <StoreOptinPanel
        storeId="s1"
        store={makeStore({ campaignHold: hold })}
      />
    );

    expect(await screen.findByText('37 en pausa')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habilitar a todos' })).toBeInTheDocument();
    expect(screen.getByLabelText('Desde')).toBeDisabled();

    fireEvent.click(within(screen.getByRole('row', { name: /Sorteo A/ })).getByRole('button', { name: 'Habilitar' }));

    await waitFor(() =>
      expect(patchStore).toHaveBeenCalledWith('s1', {
        campaignHold: { ...hold, releasedSweepstakes: ['sw1'] },
      })
    );
  });

  it('sin la tienda (el router todavía no la pasa) muestra sólo los resultados', async () => {
    renderWithProviders(<StoreOptinPanel storeId="s1" />);

    expect(screen.getByRole('heading', { name: 'Resultados' })).toBeInTheDocument();
    expect(screen.queryByText('Al registrarse, el cliente recibe')).not.toBeInTheDocument();
    expect(getHold).not.toHaveBeenCalled();
    await waitFor(() => expect(within(tile('Registros')).getByText('1,236')).toBeInTheDocument());
  });
});
