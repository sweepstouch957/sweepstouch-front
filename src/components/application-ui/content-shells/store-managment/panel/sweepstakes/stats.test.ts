import { sweepstakesClient, type DailyMetric } from '@/services/sweepstakes.service';
import { act, waitFor } from '@testing-library/react';
import { renderHookWithClient } from 'src/test-utils/render';
import { barHeight, costPriceFor, stackHeights } from '../optin/use-store-optin';
import {
  buildDailySeries,
  dayRangeToIso,
  daysBackFor,
  methodLabel,
  methodShares,
  nyToday,
  participantsToCsv,
  periodRange,
  whenLabel,
  yesterdayTotal,
} from './constants';
import { useStoreSweepstakeStats } from './use-store-sweepstake-stats';

jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: {
    getStoreMetrics: jest.fn(),
    getDailyMetrics: jest.fn(),
    exportParticipants: jest.fn(),
  },
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const client = sweepstakesClient as jest.Mocked<typeof sweepstakesClient>;

/** 23 dic 2026, 3 pm (hora local). */
const NOW = new Date(2026, 11, 23, 15);

const day = (date: string, total: number, methodBreakdown: Record<string, number> = {}): DailyMetric => ({
  date,
  total,
  newUsers: 0,
  existingUsers: 0,
  methodBreakdown,
});

describe('rango de fechas de las estadísticas', () => {
  it('incluye completo el día de fin (antes se cortaba a las 00:00)', () => {
    const { startDate, endDate } = dayRangeToIso({ startYmd: '2026-12-01', endYmd: '2026-12-23' });
    expect(new Date(startDate!).getTime()).toBe(new Date(2026, 11, 1, 0, 0, 0, 0).getTime());
    expect(new Date(endDate!).getTime()).toBe(new Date(2026, 11, 23, 23, 59, 59, 999).getTime());
    // Un registro de las 6 pm del último día entra en el rango.
    expect(new Date(2026, 11, 23, 18).getTime()).toBeLessThanOrEqual(new Date(endDate!).getTime());
  });

  it('sin fechas no manda rango', () => {
    expect(dayRangeToIso({ startYmd: '', endYmd: '' })).toEqual({
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('"hoy" sale como YYYY-MM-DD en hora de Nueva York', () => {
    expect(nyToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('pestañas de período', () => {
  it('7 y 14 días terminan hoy y cuentan hoy; "Este mes" arranca el día 1', () => {
    expect(periodRange('7d', NOW)).toEqual({ startYmd: '2026-12-17', endYmd: '2026-12-23' });
    expect(periodRange('14d', NOW)).toEqual({ startYmd: '2026-12-10', endYmd: '2026-12-23' });
    expect(periodRange('month', NOW)).toEqual({ startYmd: '2026-12-01', endYmd: '2026-12-23' });
  });

  it('al backend se le piden los días que cubren el rango, y siempre ayer', () => {
    expect(daysBackFor(periodRange('14d', NOW), NOW)).toBe(14);
    // "Este mes" el día 1: el rango es sólo hoy, pero "Ayer: N" necesita ayer.
    const firstOfMonth = new Date(2026, 11, 1, 9);
    expect(daysBackFor(periodRange('month', firstOfMonth), firstOfMonth)).toBe(2);
  });
});

describe('registros por día', () => {
  const metrics = [day('2026-12-21', 5, { qr: 2 }), day('2026-12-22', 8, { qr: 3 }), day('2026-12-23', 4)];

  it('hay una barra por día del rango: los días sin registros valen 0', () => {
    const series = buildDailySeries(metrics, periodRange('7d', NOW), undefined, NOW);
    expect(series).toHaveLength(7);
    expect(series.map((p) => p.total)).toEqual([0, 0, 0, 0, 5, 8, 4]);
    expect(series[0].label).toBe('17 dic');
    expect(series[6].isToday).toBe(true);
    expect(series[5].isToday).toBe(false);
  });

  it('con filtro de método usa el desglose del día', () => {
    const series = buildDailySeries(metrics, periodRange('7d', NOW), 'qr', NOW);
    expect(series.map((p) => p.total)).toEqual([0, 0, 0, 0, 2, 3, 0]);
  });

  it('un rango que termina en el futuro se corta en hoy', () => {
    const series = buildDailySeries([], { startYmd: '2026-12-22', endYmd: '2027-01-15' }, undefined, NOW);
    expect(series.map((p) => p.date)).toEqual(['2026-12-22', '2026-12-23']);
  });

  it('"Ayer" sale del día anterior, también con filtro de método', () => {
    expect(yesterdayTotal(metrics, undefined, NOW)).toBe(8);
    expect(yesterdayTotal(metrics, 'qr', NOW)).toBe(3);
    expect(yesterdayTotal([], undefined, NOW)).toBe(0);
  });
});

describe('por dónde se registran', () => {
  it('ordena de mayor a menor, con porcentaje, y omite las vías en cero', () => {
    const shares = methodShares([
      { method: 'web', count: 1 },
      { method: 'tablet', count: 3 },
      { method: 'pinpad', count: 0 },
    ]);
    expect(shares).toEqual([
      { method: 'tablet', label: 'Tablet', count: 3, pct: 75 },
      { method: 'web', label: 'Página web', count: 1, pct: 25 },
    ]);
  });
});

describe('cuándo se registró', () => {
  it('dice "Hoy" y "Ayer" en vez de la fecha', () => {
    expect(whenLabel(new Date(2026, 11, 23, 16, 12).toISOString(), NOW)).toBe('Hoy, 4:12 pm');
    expect(whenLabel(new Date(2026, 11, 22, 9, 5).toISOString(), NOW)).toBe('Ayer, 9:05 am');
    expect(whenLabel(new Date(2026, 11, 12, 15, 20).toISOString(), NOW)).toBe('12 dic, 3:20 pm');
    expect(whenLabel(new Date(2025, 11, 12, 15, 20).toISOString(), NOW)).toBe('12 dic 2025, 3:20 pm');
    expect(whenLabel(undefined, NOW)).toBe('—');
  });
});

describe('estadísticas de registro', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    client.getStoreMetrics.mockResolvedValue({
      metrics: { total: 28, newUsers: 20, existingUsers: 8, byMethod: { qr: 2, web: 1 }, recentParticipations: [] },
    } as any);
    client.getDailyMetrics.mockResolvedValue({ dailyMetrics: [] } as any);
  });

  it('las métricas se piden hasta el final del día de fin', async () => {
    const { result } = renderHookWithClient(() => useStoreSweepstakeStats('s1', 'sw1'));
    await waitFor(() => expect(result.current.total).toBe(28));

    const params = client.getStoreMetrics.mock.calls[0][1]!;
    const end = new Date(params.endDate!);
    expect([end.getHours(), end.getMinutes(), end.getSeconds()]).toEqual([23, 59, 59]);
    expect(params.sweepstakeId).toBe('sw1');
  });

  it('arranca en 14 días y el promedio por día reparte el total entre ellos', async () => {
    const { result } = renderHookWithClient(() => useStoreSweepstakeStats('s1'));
    await waitFor(() => expect(result.current.total).toBe(28));

    expect(result.current.period).toBe('14d');
    expect(result.current.daily).toHaveLength(14);
    expect(result.current.dailyAverage).toBe(2);
    await waitFor(() => expect(result.current.yesterday).toBe(0));
    expect(client.getDailyMetrics).toHaveBeenCalledWith({ storeId: 's1', sweepstakeId: undefined, days: 14 });
  });

  it('elegir fechas a mano deja el período sin pestaña, y "quitar filtros" vuelve a 14 días', async () => {
    const { result } = renderHookWithClient(() => useStoreSweepstakeStats('s1'));

    act(() => result.current.setDateRange({ startYmd: '2026-01-01', endYmd: '2026-01-03' }));
    act(() => result.current.setMethod('qr'));
    expect(result.current.period).toBe('custom');
    expect(result.current.hasExtraFilters).toBe(true);

    act(() => result.current.resetFilters());
    expect(result.current.period).toBe('14d');
    expect(result.current.method).toBe('all');
    expect(result.current.hasExtraFilters).toBe(false);
  });

  it('no pide nada mientras no se sabe cuál es el sorteo activo', () => {
    const { result } = renderHookWithClient(() => useStoreSweepstakeStats('s1', undefined, false));
    expect(result.current.loadingMetrics).toBe(true);
    expect(client.getStoreMetrics).not.toHaveBeenCalled();
    expect(client.getDailyMetrics).not.toHaveBeenCalled();
  });

  it('el CSV respeta el filtro de método y avisa si no hay nada', async () => {
    const createUrl = jest.fn(() => 'blob:x');
    Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: jest.fn() });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    client.exportParticipants.mockResolvedValue({
      total: 2,
      rows: [
        { phone: '111', method: 'qr', isNewUser: true, registeredAt: '', participantNumber: 1, coupon: null },
        { phone: '222', method: 'web', isNewUser: false, registeredAt: '', participantNumber: 2, coupon: null },
      ],
    });
    const toast = (await import('react-hot-toast')).default;
    const { result } = renderHookWithClient(() => useStoreSweepstakeStats('s1'));

    act(() => result.current.setMethod('qr'));
    act(() => result.current.exportCsv());
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect((toast.success as jest.Mock).mock.calls[0][0]).toContain('1 participantes');
    expect(click).toHaveBeenCalledTimes(1);

    // Falla del backend: antes no pasaba nada en pantalla.
    client.exportParticipants.mockRejectedValue(new Error('boom'));
    act(() => result.current.exportCsv());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('boom'));
    click.mockRestore();
  });

  it('el CSV escapa comillas y usa el nombre del método en español', () => {
    const csv = participantsToCsv([
      { phone: '1"2', method: 'promotor', isNewUser: true, registeredAt: '', participantNumber: 1, coupon: null },
    ]);
    expect(csv.split('\n')[1]).toBe('"1","1""2","Promotoras","Nuevo","N/A",""');
    expect(methodLabel('desconocido')).toBe('desconocido');
  });
});

describe('barras de la tendencia de opt-in', () => {
  it('nunca pasan del 100% del área (con 0 enviados se salían de la tarjeta)', () => {
    // Antes la escala era sólo "enviados": 0 enviados y 40 omitidos daba 4000%.
    expect(barHeight(40, 1, 4)).toBe(100);
    expect(barHeight(40, 40, 4)).toBe(100);
    expect(barHeight(0, 40, 6)).toBe(0);
    expect(barHeight(1, 1000, 6)).toBe(6);
    expect(barHeight(5, 0, 6)).toBe(0);
  });

  it('apiladas (sin mensaje sobre con mensaje) tampoco pasan del 100%', () => {
    // El mínimo visible de la barra chica no puede empujar a la grande fuera del área.
    const tight = stackHeights(1000, 1, 1001);
    expect(tight.skipped).toBe(3);
    expect(tight.sent + tight.skipped).toBe(100);
    expect(stackHeights(50, 50, 200)).toEqual({ sent: 25, skipped: 25 });
    expect(stackHeights(0, 0, 10)).toEqual({ sent: 0, skipped: 0 });
  });

  it('el costo se estima con la tarifa de la opción elegida', () => {
    expect(costPriceFor('mms')).toBe(0.0585);
    expect(costPriceFor('sms')).toBe(0.019);
    // «Nada» no manda: lo que haya salido en el período fue con la opción de antes.
    expect(costPriceFor('none')).toBe(0.0585);
  });
});
