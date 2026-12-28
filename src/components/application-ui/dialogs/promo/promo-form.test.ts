import type { z } from 'zod';
import { usePromosDashboard } from '@/components/application-ui/tables/promos/use-promos-dashboard';
import { promoService } from '@/services/promo.service';
import { act, waitFor } from '@testing-library/react';
import { differenceInCalendarDays } from 'date-fns';
import { renderHookWithClient } from 'src/test-utils/render';
import { buildPromoSchema, promoDefaults, toPromoPayload } from './promo-form';

jest.mock('@/services/promo.service', () => ({
  promoService: {
    getAllPromosWithPagination: jest.fn(),
    createPromo: jest.fn(),
    updatePromo: jest.fn(),
    updatePromosBySweepstake: jest.fn(),
    createPromosBySweepstake: jest.fn(),
    deletePromo: jest.fn(),
  },
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { getFixedT: () => (key: string) => key } }),
}));

const service = promoService as jest.Mocked<typeof promoService>;

const promo = (over: object = {}) =>
  ({
    _id: 'p1',
    title: 'Ad',
    imageMobile: 'https://img.example/a.png',
    type: 'tablet',
    category: 'custom',
    status: 'pending',
    startDate: '2026-12-01T05:00:00.000Z',
    endDate: '2026-12-31T05:00:00.000Z',
    ...over,
  }) as any;

describe('formulario de anuncio', () => {
  it('un anuncio nuevo termina después de empezar (antes inicio = fin y nunca se mostraba)', () => {
    const values = promoDefaults(undefined, 's1');
    expect(values.endDate.getTime()).toBeGreaterThan(values.startDate.getTime());
    expect(differenceInCalendarDays(values.endDate, values.startDate)).toBe(7);
    expect(values.endDate.getHours()).toBe(23);
    expect(values).toMatchObject({ category: 'custom', storeId: 's1' });
    expect(buildPromoSchema({ pickTarget: false }).safeParse({ ...values, imageMobile: 'x' }).success).toBe(true);
  });

  it('rechaza fin anterior al inicio y anuncio sin imagen', () => {
    const values = promoDefaults(undefined, 's1');
    const schema = buildPromoSchema({ pickTarget: false });
    const paths = (v: object) => {
      const r = schema.safeParse(v);
      // strict:false no estrecha la unión de safeParse: se lee el error por su forma.
      return r.success ? [] : (r as { error: z.ZodError }).error.issues.map((i) => i.path[0]);
    };
    expect(paths(values)).toEqual(['imageMobile']);
    expect(paths({ ...values, imageMobile: 'x', endDate: new Date(values.startDate.getTime() - 1) })).toEqual([
      'endDate',
    ]);
  });

  it('desde el listado general exige sorteo o tienda', () => {
    const schema = buildPromoSchema({ pickTarget: true });
    const values = { ...promoDefaults(undefined), imageMobile: 'x' };
    expect(schema.safeParse(values).success).toBe(false);
    expect(schema.safeParse({ ...values, sweepstakeId: 'sw1' }).success).toBe(true);
  });

  it('al editar toma los ids aunque vengan como objeto y manda fechas ISO', () => {
    const values = promoDefaults(promo({ storeId: { _id: 's9', name: 'T' }, sweepstakeId: { _id: 'sw9', name: 'S' } }));
    expect(values).toMatchObject({ storeId: 's9', sweepstakeId: 'sw9' });
    const payload = toPromoPayload(values);
    expect(new Date(payload.startDate).getTime()).toBe(values.startDate.getTime());
  });
});

describe('listado de anuncios', () => {
  const page = (rows: any[], total = rows.length) => ({
    customPromos: rows,
    genericPromos: [],
    meta: { customTotal: total, genericTotal: 0, total, skip: 0, limit: 10 },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Total 12, pendientes 3, completados 4 -> activos 5: conteos del servidor, no de la página.
    service.getAllPromosWithPagination.mockImplementation(async (params: any = {}) =>
      params.status === 'pending'
        ? page([], 3)
        : params.status === 'completed'
          ? page([], 4)
          : page([promo()], 12)
    );
  });

  it('los conteos por estado no dependen de la página visible', async () => {
    const { result } = renderHookWithClient(() => usePromosDashboard('s1'));
    await waitFor(() => expect(result.current.stats.loading).toBe(false));
    expect(result.current.stats).toMatchObject({ total: 12, pending: 3, completed: 4, active: 5 });
  });

  it('guardar y eliminar refrescan la lista', async () => {
    service.createPromo.mockResolvedValue({ data: {} } as any);
    service.deletePromo.mockResolvedValue({ data: {} } as any);
    const { result, client } = renderHookWithClient(() => usePromosDashboard('s1'));
    await waitFor(() => expect(result.current.isPending).toBe(false));
    const spy = jest.spyOn(client, 'invalidateQueries');

    const values = { ...promoDefaults(undefined, 's1'), imageMobile: 'x' };
    await act(() => result.current.save.mutateAsync({ values }));
    expect(service.createPromo).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 's1', category: 'custom', imageMobile: 'x' })
    );
    expect(spy).toHaveBeenCalledWith({ queryKey: ['promos'] });

    spy.mockClear();
    await act(() => result.current.remove.mutateAsync('p1'));
    expect(service.deletePromo).toHaveBeenCalledWith('p1');
    expect(spy).toHaveBeenCalledWith({ queryKey: ['promos'] });
  });

  it('editar dentro de una tienda sólo toca ese anuncio, aunque sea genérico', async () => {
    service.updatePromo.mockResolvedValue({ data: {} } as any);
    const { result } = renderHookWithClient(() => usePromosDashboard('s1'));
    const editing = promo({ category: 'generic', sweepstakeId: { _id: 'sw1', name: 'S' } });

    await act(() => result.current.save.mutateAsync({ values: promoDefaults(editing, 's1'), editing }));

    expect(service.updatePromo).toHaveBeenCalledWith('p1', expect.not.objectContaining({ sweepstakeId: 'sw1' }));
    expect(service.updatePromosBySweepstake).not.toHaveBeenCalled();
  });
});
