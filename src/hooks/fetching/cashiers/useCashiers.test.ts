import { createCashier } from '@/services/cashier.service';
import { act } from '@testing-library/react';
import { renderHookWithClient } from 'src/test-utils/render';
import { useCashierStats, useCreateCashier } from './useCashiers';

jest.mock('@/services/cashier.service', () => ({
  ...jest.requireActual('@/services/cashier.service'),
  createCashier: jest.fn(),
  getCashierStats: jest.fn(),
}));

describe('cajeras', () => {
  it('crear cajera refresca el ranking (antes la tabla no se actualizaba)', async () => {
    (createCashier as jest.Mock).mockResolvedValue({});
    const { result, client } = renderHookWithClient(() => useCreateCashier());
    const spy = jest.spyOn(client, 'invalidateQueries');
    await act(() => result.current.mutateAsync({ firstName: 'Ana' } as any));
    expect(spy).toHaveBeenCalledWith({ queryKey: ['cashiers'] });
  });

  it('el detalle no pide datos con el diálogo cerrado', () => {
    const { result } = renderHookWithClient(() =>
      useCashierStats(undefined, { startDate: '2026-12-01', endDate: '2026-12-07' })
    );
    expect(result.current.fetchStatus).toBe('idle');
  });
});
