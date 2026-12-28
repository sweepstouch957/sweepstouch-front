import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rankOf } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import {
  NUMBERS_CSV_HEAD,
  numbersCsvRow,
} from '@/components/application-ui/tables/cashiers/use-cashier-numbers-export';
import { ConfirmProvider } from '@/components/base/confirm';
import { useAudienceWindows } from '@/hooks/fetching/cashiers/useCashiers';
import { api } from '@/libs/axios';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { currentWeekRange, formatRangeLabel, fromYMD, shiftRange, toYMD } from '@/utils/ymd-range';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { namesLine } from './CajerasKpis';
import CajerasPanel from './cajeras-panel';
import { DateRangeControl } from './DateRangeControl';
import { formatPeriod, formatWhen, presetRange } from './period';
import { countByFilter, matchesSmsFilter, SMS_FILTERS } from './sms-audit-status';
import { pendingPrizes, summarizePrize, type Prize } from './use-prizes';
import { periodTotals, validPercent } from './use-team';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const http = api as jest.Mocked<typeof api>;

beforeEach(() => jest.clearAllMocks());

describe('rango de fechas de Cajeras', () => {
  it('el día elegido es el día que se usa (antes se corría un día por leerlo como UTC)', () => {
    const monday = fromYMD('2026-12-21');
    expect([monday.getFullYear(), monday.getMonth(), monday.getDate(), monday.getHours()]).toEqual([2026, 11, 21, 0]);
    expect(toYMD(monday)).toBe('2026-12-21');
    expect(formatRangeLabel({ start: '2026-12-21', end: '2026-12-27' })).toBe('21 dic 2026 — 27 dic 2026');
  });

  it('la consulta de audiencia pide la medianoche local de esos mismos días', async () => {
    const spy = jest
      .spyOn(sweepstakesClient, 'getAudienceWindows')
      .mockResolvedValue({ byDay: [], audience: { newInRange: 0 } } as any);
    renderHookWithClient(() => useAudienceWindows('s1', '2026-12-21', '2026-12-27'));
    await waitFor(() => expect(spy).toHaveBeenCalled());
    const [, start, end] = spy.mock.calls[0];
    expect(start.startsWith('2026-12-21T00:00:00')).toBe(true);
    expect(end.startsWith('2026-12-27T00:00:00')).toBe(true);
    spy.mockRestore();
  });

  it('la semana por defecto va de lunes a domingo', () => {
    const { start, end } = currentWeekRange();
    expect(fromYMD(start).getDay()).toBe(1);
    expect(fromYMD(end).getDay()).toBe(0);
  });

  it('las flechas no salen de los días con datos', () => {
    const bounds = { min: fromYMD('2025-11-03'), max: fromYMD('2026-12-27') };
    const week = { start: '2026-12-21', end: '2026-12-27' };
    expect(shiftRange(week, -1, bounds)).toEqual({ start: '2026-12-14', end: '2026-12-20' });
    expect(shiftRange(week, 1, bounds)).toBeNull();
    expect(shiftRange({ start: '2025-11-03', end: '2025-11-09' }, -1, bounds)).toBeNull();
    // Un período que quedaría a medias se recorta al primer día con datos.
    expect(shiftRange({ start: '2025-11-08', end: '2025-11-14' }, -1, bounds)).toEqual({
      start: '2025-11-03',
      end: '2025-11-07',
    });
  });

  it('el control avisa el período anterior con el mismo largo', async () => {
    const onChange = jest.fn();
    renderWithProviders(
      <DateRangeControl
        value={{ start: '2026-01-05', end: '2026-01-11' }}
        onChange={onChange}
        minDate="2025-11-03"
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
    expect(onChange).toHaveBeenCalledWith({ start: '2025-12-29', end: '2026-01-04' });
  });
});

describe('período de la sección', () => {
  const wednesday = new Date(2026, 11, 23, 10);

  it('«Esta semana» y «Semana pasada» van de lunes a domingo; «Este mes», del 1 al último día', () => {
    expect(presetRange('week', wednesday)).toEqual({ start: '2026-12-21', end: '2026-12-27' });
    expect(presetRange('lastWeek', wednesday)).toEqual({ start: '2026-12-14', end: '2026-12-20' });
    expect(presetRange('month', wednesday)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('el período se lee en palabras, sin repetir mes ni año cuando no cambian', () => {
    expect(formatPeriod({ start: '2026-12-21', end: '2026-12-27' }, wednesday)).toBe('Lun 21 – dom 27 dic');
    expect(formatPeriod({ start: '2026-12-01', end: '2026-12-31' }, wednesday)).toBe('1 – 31 dic');
    expect(formatPeriod({ start: '2026-11-30', end: '2026-12-06' }, wednesday)).toBe('Lun 30 nov – dom 6 dic');
    expect(formatPeriod({ start: '2025-12-29', end: '2026-01-04' }, wednesday)).toBe(
      'Lun 29 dic 2025 – dom 4 ene 2026'
    );
    expect(formatPeriod({ start: '2026-12-23', end: '2026-12-23' }, wednesday)).toBe('Mié 23 dic');
  });

  it('una fecha que no se entiende no rompe la tabla', () => {
    expect(formatWhen('no-es-fecha')).toBe('—');
    expect(formatWhen(null)).toBe('—');
    expect(formatWhen(new Date().toISOString())).toMatch(/^Hoy, \d{1,2}:\d{2} [ap]m$/);
  });
});

describe('ranking y exportación', () => {
  it('el puesto es el del ranking completo, no el de la página', () => {
    expect(rankOf(0, 10, 0)).toBe(1);
    expect(rankOf(1, 10, 0)).toBe(11);
  });

  it('cada fila del CSV tiene las columnas del encabezado, sin «undefined» ni «Invalid Date»', () => {
    const row = numbersCsvRow({ customerPhone: '+15551234567', isNewUser: true, registeredAt: '2026-12-21T15:30:00' });
    expect(row).toHaveLength(NUMBERS_CSV_HEAD.length);
    expect(row).toEqual(['+15551234567', 'Sí', '', 'Sin validar', 'Pendiente', '21/12/2026 15:30']);
    expect(numbersCsvRow({ registeredAt: 'no-es-fecha' }).join()).not.toMatch(/undefined|Invalid/);
  });
});

describe('filtros de la calidad de los números', () => {
  it('hay filtro para «No entregado» e «Inválidos»', () => {
    const values = SMS_FILTERS.map((f) => f.value);
    expect(values).toEqual(expect.arrayContaining(['undelivered', 'invalid']));
    const row = { smsStatus: 'delivered', isPhoneValid: false } as any;
    expect(matchesSmsFilter(row, 'invalid')).toBe(true);
    expect(matchesSmsFilter(row, 'undelivered')).toBe(false);
  });

  it('cada píldora sabe cuántos números tiene', () => {
    const rows = [
      { smsStatus: 'delivered', isPhoneValid: true },
      { smsStatus: 'delivered', isPhoneValid: false },
      { smsStatus: 'no_sms', isPhoneValid: null },
    ] as any[];
    expect(countByFilter(rows)).toMatchObject({ all: 3, delivered: 2, no_sms: 1, invalid: 1, failed: 0 });
  });
});

describe('números y premios', () => {
  const progress = {
    current: 467,
    goal: 500,
    percent: 93,
    earnedRewards: 2,
    totalNewSinceBaseline: 1467,
    since: '2025-11-03',
  };
  const reward = (id: string, countAtAchievement: number, status: 'pending' | 'paid') =>
    ({ _id: id, cashierId: 'c1', storeId: 's1', periodStart: '2025-11-03', countAtAchievement, status }) as any;

  it('«válidos» es sobre los números ya revisados; sin revisar ninguno no hay porcentaje', () => {
    expect(
      validPercent({ totalRegistered: 100, validPhones: 48, invalidPhones: 2, unknownPhones: 50, invalidPercent: 2 })
    ).toBe(96);
    expect(
      validPercent({ totalRegistered: 9, validPhones: 0, invalidPhones: 0, unknownPhones: 9, invalidPercent: 0 })
    ).toBeNull();
    expect(validPercent(null)).toBeNull();
  });

  it('los números del período salen de los totales del ranking', () => {
    const totals = periodTotals({
      totals: { participantsNew: 259 },
      phoneAudit: { totalRegistered: 473, validPhones: 91, invalidPhones: 9, unknownPhones: 373, invalidPercent: 2 },
    } as any);
    expect(totals).toEqual({ registrations: 473, newNumbers: 259, validPercent: 91, invalid: 9, checked: 100 });
  });

  it('le faltan = meta − avance; por pagar son sólo los premios sin pagar, el más viejo primero', () => {
    const prize = summarizePrize(progress, [
      reward('r2', 1000, 'pending'),
      reward('r0', 500, 'paid'),
      reward('r1', 500, 'pending'),
    ]);
    expect(prize.missing).toBe(33);
    expect(prize.pending.map((r) => r._id)).toEqual(['r1', 'r2']);
    expect(summarizePrize(undefined, undefined)).toEqual({ missing: null, pending: [] });
  });

  it('«Premios por pagar» cuenta los premios y nombra a las cajeras', () => {
    const ready = (pending: any[]): Prize => ({ state: 'ready', missing: 10, pending });
    const prizes = new Map<string, Prize>([
      ['c1', ready([reward('r1', 500, 'pending'), reward('r2', 1000, 'pending')])],
      ['c2', ready([])],
      ['c3', ready([reward('r3', 500, 'pending')])],
    ]);
    const members = [
      { cashierId: 'c1', name: 'Ana Ruiz' },
      { cashierId: 'c2', name: 'Eva Paz' },
      { cashierId: 'c3', name: null },
    ];
    expect(pendingPrizes(members, prizes)).toEqual({ count: 3, names: ['Ana Ruiz', 'Sin nombre'], loading: false });
    expect(namesLine(['Ana', 'Eva'])).toBe('Ana y Eva');
    expect(namesLine(['Ana', 'Eva', 'Luz', 'Sol'])).toBe('Ana, Eva y 2 más');
  });
});

describe('panel de Cajeras', () => {
  const cashier = (id: string, name: string, extra: object = {}) => ({
    cashierId: id,
    name,
    email: null,
    phoneNumber: '+12015550142',
    accessCode: `COD-${id}`,
    active: true,
    store: 's1',
    count: 0,
    totalPoints: 0,
    newNumbers: 0,
    existingNumbers: 0,
    phoneAudit: null,
    ...extra,
  });
  const ranking = {
    total: 219,
    totalCashiers: 2,
    page: 1,
    limit: 25,
    totals: { participantsNew: 219 },
    phoneAudit: { totalRegistered: 381, validPhones: 190, invalidPhones: 10, unknownPhones: 181, invalidPercent: 3 },
    data: [
      cashier('c1', 'Ana Ruiz', {
        newNumbers: 131,
        existingNumbers: 83,
        totalPoints: 172.5,
        phoneAudit: { totalRegistered: 214, validPhones: 96, invalidPhones: 4, unknownPhones: 114, invalidPercent: 2 },
      }),
      cashier('c2', 'Eva Paz', { newNumbers: 88, existingNumbers: 79, totalPoints: 127.5, active: false }),
    ],
  };
  const pendingReward = {
    _id: 'rw1',
    cashierId: 'c1',
    storeId: 's1',
    periodStart: '2025-11-03',
    countAtAchievement: 500,
    status: 'pending',
  };
  const audit = {
    storeId: 's1',
    summary: {
      total: 2,
      delivered: 1,
      pending: 0,
      failed: 1,
      noSms: 0,
      invalid: 1,
      unknown: 0,
      deliveredPct: 50,
      failedPct: 50,
      noSmsPct: 0,
      invalidPct: 50,
      lastCampaignTitle: null,
    },
    rows: [
      {
        participantId: 'p1',
        phone: '+12015550133',
        cashierName: 'Ana Ruiz',
        smsStatus: 'delivered',
        isPhoneValid: true,
        registeredAt: '2026-12-21T16:12:00',
      },
      {
        participantId: 'p2',
        phone: '+15515550102',
        cashierName: 'Eva Paz',
        smsStatus: 'failed',
        isPhoneValid: false,
        phoneValidationReason: 'No existe',
        registeredAt: '2026-12-21T13:20:00',
      },
    ],
  };

  /** Respuestas del backend por ruta; una ruta que no está acá hace fallar el test. */
  const serve = () =>
    http.get.mockImplementation(async (url: string, config?: any) => {
      const who = config?.params?.cashierId;
      if (url === '/auth/cashiers/ranking') return { data: ranking };
      if (url.endsWith('/cashier/progress'))
        return {
          data: {
            current: who === 'c1' ? 12 : 467,
            goal: 500,
            percent: 0,
            earnedRewards: 0,
            totalNewSinceBaseline: 0,
            since: '2025-11-03',
          },
        };
      if (url.endsWith('/cashier/rewards')) return { data: who === 'c1' ? [pendingReward] : [] };
      if (url.includes('/audience-windows/'))
        return {
          data: {
            audience: { newInRange: 75 },
            byDay: [
              { date: '2026-12-21', total: 31 },
              { date: '2026-12-22', total: 44 },
            ],
          },
        };
      if (url.endsWith('/sms-audit')) return { data: audit };
      if (url === '/auth/cashiers/c1/stats')
        return {
          data: {
            cashierId: 'c1',
            totals: { total: 214, newNumbers: 131, existingNumbers: 83 },
            breakdown: [{ date: '2026-12-21', total: 60, newNumbers: 40, existingNumbers: 20 }],
          },
        };
      throw new Error(`sin respuesta de prueba para ${url}`);
    });

  const renderPanel = () =>
    renderWithProviders(
      <ConfirmProvider>
        <CajerasPanel
          storeId="s1"
          storeName="Tienda"
          customerCount={13412}
        />
      </ConfirmProvider>
    );

  it('muestra el período, los cuatro números y el ranking con su premio, sin repetir el título', async () => {
    serve();
    renderPanel();

    expect(screen.getByRole('button', { name: 'Nueva cajera' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /^Cajeras/ })).not.toBeInTheDocument();
    for (const label of ['Esta semana', 'Semana pasada', 'Este mes', 'Otro rango'])
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Esta semana' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/el mismo período aplica a las tres pestañas/)).toBeInTheDocument();

    const kpis = within(screen.getByRole('region', { name: 'Números del período' }));
    expect(await kpis.findByText('381')).toBeInTheDocument();
    expect(kpis.getByText('219')).toBeInTheDocument();
    expect(kpis.getByText('95%')).toBeInTheDocument();
    expect(await kpis.findByText('Ana Ruiz')).toBeInTheDocument();

    const table = within(screen.getByRole('table'));
    for (const head of ['N.º', 'Cajera', 'Código', 'Registros', 'Nuevos', 'Válidos', 'Premio'])
      expect(table.getByRole('columnheader', { name: head })).toBeInTheDocument();
    const ana = within(table.getByRole('row', { name: /Ana Ruiz/ }));
    expect(ana.getByText('(201) 555-0142')).toBeInTheDocument();
    expect(ana.getByText('214')).toBeInTheDocument();
    expect(ana.getByText('131')).toBeInTheDocument();
    expect(ana.getByText('96%')).toBeInTheDocument();
    const eva = within(table.getByRole('row', { name: /Eva Paz/ }));
    expect(await eva.findByText('Le faltan 33')).toBeInTheDocument();
    expect(eva.getByText('Inactiva')).toBeInTheDocument();
    expect(screen.getByText(/El puesto se calcula con todas las cajeras, no por página/)).toBeInTheDocument();

    // Los números de arriba y la tabla comparten consulta: una del ranking y una por cajera.
    const asked = (path: string) => http.get.mock.calls.filter(([url]) => String(url).endsWith(path)).length;
    expect(asked('/cashiers/ranking')).toBe(1);
    expect(asked('/cashier/progress')).toBe(2);
    expect(asked('/cashier/rewards')).toBe(2);
  });

  it('«Pagar premio» no paga hasta confirmar, y manda el premio de esa cajera', async () => {
    serve();
    http.post.mockResolvedValue({ data: { ...pendingReward, status: 'paid' } });
    renderPanel();

    await userEvent.click(await screen.findByRole('button', { name: 'Pagar premio de Ana Ruiz' }));
    expect(await screen.findByText('¿Marcar recompensa como pagada?')).toBeInTheDocument();
    // Un clic sólo abre la confirmación; tampoco abre el detalle de la fila.
    expect(http.post).not.toHaveBeenCalled();
    expect(screen.queryByText('Su período')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Sí, ya se pagó' }));
    await waitFor(() => expect(http.post).toHaveBeenCalledTimes(1));
    expect(http.post.mock.calls[0][0]).toBe('/sweepstakes/rewards/cashier/rewards/rw1/pay');
  });

  it('tocar una fila abre su detalle: día por día, premios y exportación', async () => {
    serve();
    renderPanel();

    await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Ana Ruiz' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('heading', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(dialog.getByText(/Código COD-c1/)).toBeInTheDocument();
    expect(await dialog.findByRole('heading', { name: 'Día por día' })).toBeInTheDocument();
    expect(dialog.getByText('172,5')).toBeInTheDocument();
    expect(await dialog.findByText(/le faltan 488/)).toBeInTheDocument();
    expect(await dialog.findByRole('button', { name: 'Marcar pagada' })).toBeEnabled();
    expect(dialog.getByRole('button', { name: 'Exportar sus números (CSV)' })).toBeEnabled();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('«Otro rango» deja mover el período a mano sin perder el que estaba', async () => {
    serve();
    renderPanel();

    expect(screen.queryByRole('button', { name: 'Período anterior' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Otro rango' }));
    const week = currentWeekRange();
    expect(screen.getByRole('button', { name: `Elegir fechas. Ahora: ${formatPeriod(week)}` })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
    const previous = presetRange('lastWeek');
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith(
        '/auth/cashiers/ranking',
        expect.objectContaining({ params: expect.objectContaining({ startDate: previous.start, endDate: previous.end }) })
      )
    );
  });

  it('«Crecimiento» pinta una barra por día y «Calidad» el estado de cada número', async () => {
    serve();
    renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Crecimiento' }));
    expect(screen.getByRole('heading', { name: 'Números nuevos por día' })).toBeInTheDocument();
    const bars = within(await screen.findByRole('list', { name: 'Números nuevos por día' }));
    expect(bars.getAllByRole('listitem')).toHaveLength(2);
    expect(bars.getByText('44')).toBeInTheDocument();
    expect(screen.getByText(/La tienda tiene 13\.412 clientes en total/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Calidad de los números' }));
    const table = within(await screen.findByRole('table'));
    for (const head of ['Teléfono', 'Cajera', 'Mensaje de bienvenida', 'Registrado'])
      expect(table.getByRole('columnheader', { name: head })).toBeInTheDocument();
    expect(table.queryByRole('columnheader', { name: 'Última campaña' })).not.toBeInTheDocument();
    expect(table.getByText('Entregado')).toBeInTheDocument();
    expect(within(table.getByRole('row', { name: /Eva Paz/ })).getByText('Número inválido')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Número inválido (1)' }));
    expect(table.queryByText('(201) 555-0133')).not.toBeInTheDocument();
    expect(table.getByText('(551) 555-0102')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar a Excel' })).toBeEnabled();
  });
});
