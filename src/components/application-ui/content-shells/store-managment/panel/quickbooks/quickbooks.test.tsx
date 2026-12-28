import {
  QboPreviewChangedError,
  syncPreviewSignature,
  useQboSyncStore,
} from '@/hooks/fetching/qbo/useQbo';
import { qboQK, qboService, type QboSyncPreview } from '@/services/qbo.service';
import { act } from '@testing-library/react';
import { renderHookWithClient } from 'src/test-utils/render';
import { sameStoreName } from './SyncFromQboDialog';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const preview = (deleteInvoices: number): QboSyncPreview => ({
  ok: true,
  storeId: 's1',
  storeName: 'Tienda',
  qboCustomerId: 'c1',
  willDelete: { invoices: deleteInvoices, payments: 2, invoicedTotal: 100, paidTotal: 40, pending: 60 },
  willImport: { invoices: 5, payments: 3, invoicedTotal: 120, paidTotal: 50, pending: 70 },
  sample: [],
});

const done = { ok: true, storeId: 's1', storeName: 'Tienda', deleted: { invoices: 4, payments: 2 }, imported: { invoices: 5, payments: 3 }, unlinkedPayments: 0 };

afterEach(() => jest.restoreAllMocks());

describe('Reemplazar facturación local (destructivo)', () => {
  it('si lo que se borraría cambió desde que se aceptó, no borra nada y muestra lo nuevo', async () => {
    const fresh = preview(9);
    jest.spyOn(qboService, 'syncPreview').mockResolvedValue(fresh);
    const sync = jest.spyOn(qboService, 'syncFromQbo').mockResolvedValue(done);

    const { result, client } = renderHookWithClient(() => useQboSyncStore('s1'));
    await act(async () => {
      await expect(result.current.mutateAsync(preview(4))).rejects.toBeInstanceOf(QboPreviewChangedError);
    });

    expect(sync).not.toHaveBeenCalled();
    expect(client.getQueryData(qboQK.syncPreview('s1'))).toEqual(fresh);
  });

  it('si no se puede volver a revisar, tampoco borra', async () => {
    jest.spyOn(qboService, 'syncPreview').mockRejectedValue(new Error('QuickBooks no responde'));
    const sync = jest.spyOn(qboService, 'syncFromQbo').mockResolvedValue(done);

    const { result } = renderHookWithClient(() => useQboSyncStore('s1'));
    await act(async () => {
      await expect(result.current.mutateAsync(preview(4))).rejects.toThrow('QuickBooks no responde');
    });

    expect(sync).not.toHaveBeenCalled();
  });

  it('con la revisión fresca igual a la aceptada, reemplaza y refresca facturación', async () => {
    jest.spyOn(qboService, 'syncPreview').mockResolvedValue(preview(4));
    const sync = jest.spyOn(qboService, 'syncFromQbo').mockResolvedValue(done);

    const { result, client } = renderHookWithClient(() => useQboSyncStore('s1'));
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    await act(async () => {
      await result.current.mutateAsync(preview(4));
    });

    expect(sync).toHaveBeenCalledTimes(1);
    const keys = invalidate.mock.calls.map(([f]) => JSON.stringify((f as any).queryKey));
    expect(keys).toEqual(
      expect.arrayContaining([
        JSON.stringify(['billing', 'store-balance', 's1']),
        JSON.stringify(['billing', 'store-invoices', 's1']),
        JSON.stringify(['billing', 'store-payments', 's1']),
      ])
    );
  });

  it('la firma cambia con cualquier número del resumen', () => {
    expect(syncPreviewSignature(preview(4))).not.toBe(syncPreviewSignature(preview(5)));
    expect(syncPreviewSignature(preview(4))).toBe(syncPreviewSignature(preview(4)));
  });
});

describe('escribir el nombre de la tienda para reemplazar', () => {
  it('acepta el nombre sin fijarse en mayúsculas ni espacios, y nada más', () => {
    expect(sameStoreName('  tienda la 5  ', 'Tienda La 5')).toBe(true);
    expect(sameStoreName('Tienda', 'Tienda La 5')).toBe(false);
    expect(sameStoreName('', 'Tienda La 5')).toBe(false);
  });

  it('si la revisión no trae nombre, no se pide', () => {
    expect(sameStoreName('', '')).toBe(true);
    expect(sameStoreName('', undefined)).toBe(true);
  });
});
