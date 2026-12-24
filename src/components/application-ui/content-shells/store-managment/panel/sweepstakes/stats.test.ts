import { sweepstakesClient } from '@/services/sweepstakes.service';
import { act, waitFor } from '@testing-library/react';
import { renderHookWithClient } from 'src/test-utils/render';
import { barHeight } from '../optin/use-store-optin';
import { dayRangeToIso, methodLabel, nyToday, participantsToCsv } from './constants';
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

describe('estadísticas de registro', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    client.getStoreMetrics.mockResolvedValue({
      metrics: { total: 3, newUsers: 2, existingUsers: 1, byMethod: { qr: 2, web: 1 }, recentParticipations: [] },
    } as any);
    client.getDailyMetrics.mockResolvedValue({ dailyMetrics: [] } as any);
  });

  it('las métricas se piden hasta el final del día de fin', async () => {
    const { result } = renderHookWithClient(() => useStoreSweepstakeStats('s1', 'sw1'));
    await waitFor(() => expect(result.current.total).toBe(3));

    const params = client.getStoreMetrics.mock.calls[0][1]!;
    const end = new Date(params.endDate!);
    expect([end.getHours(), end.getMinutes(), end.getSeconds()]).toEqual([23, 59, 59]);
    expect(params.sweepstakeId).toBe('sw1');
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
});
