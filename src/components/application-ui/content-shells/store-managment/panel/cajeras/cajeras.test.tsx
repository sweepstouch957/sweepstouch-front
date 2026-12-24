import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rankOf } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import {
  NUMBERS_CSV_HEAD,
  numbersCsvRow,
} from '@/components/application-ui/tables/cashiers/use-cashier-numbers-export';
import { useAudienceWindows } from '@/hooks/fetching/cashiers/useCashiers';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { currentWeekRange, formatRangeLabel, fromYMD, shiftRange, toYMD } from '@/utils/ymd-range';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { DateRangeControl } from './DateRangeControl';
import { matchesSmsFilter, SMS_FILTERS } from './sms-audit-status';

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
      <DateRangeControl value={{ start: '2026-01-05', end: '2026-01-11' }}
onChange={onChange}
minDate="2025-11-03" />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
    expect(onChange).toHaveBeenCalledWith({ start: '2025-12-29', end: '2026-01-04' });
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

describe('filtros de la auditoría SMS', () => {
  it('hay filtro para «No entregado» e «Inválidos»', () => {
    const values = SMS_FILTERS.map((f) => f.value);
    expect(values).toEqual(expect.arrayContaining(['undelivered', 'invalid']));
    const row = { smsStatus: 'delivered', isPhoneValid: false } as any;
    expect(matchesSmsFilter(row, 'invalid')).toBe(true);
    expect(matchesSmsFilter(row, 'undelivered')).toBe(false);
  });
});
