import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import AudienceExperiment from './audience-experiment';
import { monthLabel, refillTotals, runBlockedReason, toSaveDto } from './refill-model';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const http = api as jest.Mocked<typeof api>;
const BASE = '/campaigns/audience-experiment';

const sources = [{ storeId: 's1', name: 'Cirilo Moronta', pool: 45000, provided: 30 }];

const config = {
  active: true,
  sourceStoreIds: ['s1'],
  threshold: 10000,
  extraPct: 2,
  startDate: '2026-12-01T05:00:00.000Z',
  lastRunDay: null as string | null,
  updatedAt: '2026-12-02T10:00:00.000Z',
  sources,
};

const stores = [
  {
    storeId: 't1',
    name: 'Bravo Newark',
    audience: 5000,
    purged: 100,
    quota: 102,
    added: 30,
    remaining: 72,
    today: 9,
    addedToday: 0,
  },
  {
    storeId: 't2',
    name: 'Fine Fare Bronx',
    audience: 800,
    purged: 0,
    quota: 0,
    added: 0,
    remaining: 0,
    today: 0,
    addedToday: 0,
  },
];

const result = {
  period: '2026-12',
  day: '2026-12-24',
  since: '2026-12-01T05:00:00.000Z',
  applied: false,
  stores,
  sources,
};

function serve(overrides: Partial<typeof config> = {}) {
  http.get.mockResolvedValue({ data: { ok: true, config: { ...config, ...overrides }, result } });
}

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <AudienceExperiment />
    </ConfirmProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  serve();
});

describe('Relleno de audiencia', () => {
  it('dice qué es, a cuántos toca hoy y deja una sola acción principal', async () => {
    renderScreen();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Relleno de audiencia' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Bravo Newark')).toBeInTheDocument();
    expect(screen.getByText(/Hoy tocan 9 clientes para 1 tienda/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reponer lo de hoy' })).toBeEnabled();
    // «Guardar ajustes» vive en su pestaña: acá no hay un segundo botón principal.
    expect(screen.getByRole('button', { name: 'Guardar ajustes', hidden: true })).not.toBeVisible();
  });

  it('reponer pregunta antes, con los números, y sólo entonces lo hace', async () => {
    http.post.mockResolvedValue({
      data: { result: { ...result, stores: [{ ...stores[0], addedToday: 9 }] } },
    });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Reponer lo de hoy' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('¿Reponer ahora lo que toca hoy?')).toBeInTheDocument();
    expect(within(dialog).getByText('9 clientes')).toBeInTheDocument();
    expect(within(dialog).getByText('1 tienda')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, reponer' }));
    await waitFor(() => expect(http.post).toHaveBeenCalledWith(`${BASE}/run`));
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('decir que no en la confirmación no repone nada', async () => {
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Reponer lo de hoy' }));
    await userEvent.click(await screen.findByRole('button', { name: 'No, todavía no' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(http.post).not.toHaveBeenCalled();
  });

  it('apagado o ya repuesto hoy: el botón se apaga y dice por qué', async () => {
    serve({ active: false });
    const first = renderScreen();
    expect(
      await screen.findByText(
        'El relleno está apagado. Para reponer, enciéndelo en Ajustes y guarda.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reponer lo de hoy' })).toBeDisabled();
    first.unmount();

    serve({ lastRunDay: '2026-12-24' });
    renderScreen();
    expect(await screen.findByText('Hoy ya se repuso. Mañana vuelve a tocar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reponer lo de hoy' })).toBeDisabled();
  });

  it('quitar los repuestos de una tienda pregunta antes y manda la tienda y el mes', async () => {
    http.post.mockResolvedValue({ data: { undone: 30 } });
    renderScreen();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Quitar los clientes repuestos a Bravo Newark' })
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('30 clientes')).toBeInTheDocument();
    expect(within(dialog).getByText('diciembre de 2026')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, quitarlos' }));
    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith(`${BASE}/undo`, { storeId: 't1', period: '2026-12' })
    );
  });

  it('guardar los ajustes manda lo mismo de siempre', async () => {
    http.put.mockResolvedValue({ data: { config } });
    renderScreen();
    await screen.findByText('Bravo Newark');

    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar ajustes' }));

    await waitFor(() =>
      expect(http.put).toHaveBeenCalledWith(BASE, {
        active: true,
        sourceStoreIds: ['s1'],
        threshold: 10000,
        extraPct: 2,
        startDate: new Date('2026-12-01T00:00:00').toISOString(),
      })
    );
  });

  it('sin tiendas de origen no se guarda y lo dice', async () => {
    http.get.mockResolvedValue({
      data: { ok: true, config: { ...config, sources: [] }, result },
    });
    renderScreen();
    await screen.findByText('Bravo Newark');

    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar ajustes' }));

    expect(await screen.findByText('Elige al menos una tienda de origen')).toBeInTheDocument();
    expect(http.put).not.toHaveBeenCalled();
  });
});

describe('Cuentas del relleno', () => {
  it('suma el mes y cuenta a cuántas tiendas les toca', () => {
    expect(refillTotals(stores)).toEqual({
      purged: 100,
      quota: 102,
      added: 30,
      today: 9,
      storesWithLoss: 1,
      storesToday: 1,
    });
  });

  it('el motivo del botón apagado sigue la misma regla que lo apaga', () => {
    expect(runBlockedReason({ active: true, ranToday: false, today: 9 })).toBeNull();
    expect(runBlockedReason({ active: false, ranToday: false, today: 9 })).toMatch(/apagado/);
    expect(runBlockedReason({ active: true, ranToday: true, today: 9 })).toMatch(/ya se repuso/);
    expect(runBlockedReason({ active: true, ranToday: false, today: 0 })).toMatch(/no toca/);
  });

  it('el día elegido viaja como la medianoche local, y vacío como null', () => {
    const values = {
      active: false,
      sources: [
        { _id: 'a', name: 'A' },
        { _id: 'b', name: 'B' },
      ],
      threshold: 8000,
      extraPct: 2.5,
      startDate: '2026-11-15',
    };
    expect(toSaveDto(values)).toEqual({
      active: false,
      sourceStoreIds: ['a', 'b'],
      threshold: 8000,
      extraPct: 2.5,
      startDate: new Date('2026-11-15T00:00:00').toISOString(),
    });
    expect(toSaveDto({ ...values, startDate: '' }).startDate).toBeNull();
  });

  it('el mes se lee con su nombre', () => {
    expect(monthLabel('2026-12')).toBe('diciembre de 2026');
  });
});
