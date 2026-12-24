import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { ConfirmProvider } from '@/components/base/confirm';
import { clearKioskTag, getKioskDevices, groupDeviceAction } from '@/services/kiosk.service';
import { updateStorePatch } from '@/services/store.service';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { buildInventoryPatch, printerRows } from './equipment-inventory';
import { KioskTabletPanel } from './KioskTabletPanel';
import { useKioskActions } from './use-kiosk-actions';
import { useStoreInventory } from './use-store-inventory';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn() }),
}));
jest.mock('@/services/kiosk.service', () => ({
  ...jest.requireActual('@/services/kiosk.service'),
  getKioskDevices: jest.fn(),
  clearKioskTag: jest.fn(),
  groupDeviceAction: jest.fn(),
}));
jest.mock('@/services/store.service', () => ({
  ...jest.requireActual('@/services/store.service'),
  updateStorePatch: jest.fn(),
}));

beforeEach(() => jest.clearAllMocks());

describe('alias de las tablets', () => {
  it('quitarlo pide confirmación y, al confirmar, refresca las tablets', async () => {
    (getKioskDevices as jest.Mock).mockResolvedValue([]);
    (clearKioskTag as jest.Mock).mockResolvedValue({});
    const user = userEvent.setup();
    const { client } = renderWithProviders(
      <ConfirmProvider>
        <KioskTabletPanel storeId="s1"
slug="mi-tienda"
alias="alias-viejo" />
      </ConfirmProvider>
    );
    const invalidate = jest.spyOn(client, 'invalidateQueries');

    await user.click(await screen.findByRole('button', { name: 'Cambiar alias' }));
    await user.click(screen.getByRole('button', { name: 'Quitar alias' }));

    // Un clic no borra nada: primero explica qué deja de verse.
    const confirmDialog = await screen.findByRole('dialog', { name: /Quitar el alias de las tablets/ });
    expect(clearKioskTag).not.toHaveBeenCalled();

    await user.click(within(confirmDialog).getByRole('button', { name: 'Quitar alias' }));

    await waitFor(() => expect(clearKioskTag).toHaveBeenCalledWith('s1'));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['kiosk', 's1'] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['store', 's1'] });
  });
});

describe('acciones en grupo', () => {
  const devices = [
    { identifier: 'a', name: 'mi-tienda_caja01' },
    { identifier: 'b', name: 'mi-tienda_caja02' },
  ] as any;

  it('si una tablet falla, lo dice y nombra cuál (antes siempre decía «enviado a N»)', async () => {
    (groupDeviceAction as jest.Mock).mockResolvedValue({
      data: [
        { identifier: 'a', ok: true },
        { identifier: 'b', ok: false, error: 'timeout' },
      ],
    });
    const { result } = renderHookWithClient(() => useKioskActions('s1', devices, jest.fn()));

    act(() => result.current.runGroupAction('restartApp' as any));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect((toast.error as jest.Mock).mock.calls[0][0]).toMatch(/enviada a 1 de 2 tablets\. Fallaron: Caja 2/);
    expect(toast.success).not.toHaveBeenCalled();
    // El fallo queda en el registro de esa tablet.
    await waitFor(() => expect(result.current.activityLog.b?.[0]).toMatchObject({ status: 'error', errorMsg: 'timeout' }));
    expect(result.current.activityLog.a?.[0]).toMatchObject({ status: 'success' });
  });

  it('si todas responden bien, avisa el éxito', async () => {
    (groupDeviceAction as jest.Mock).mockResolvedValue({
      data: devices.map((d: any) => ({ identifier: d.identifier, ok: true })),
    });
    const { result } = renderHookWithClient(() => useKioskActions('s1', devices, jest.fn()));
    act(() => result.current.runGroupAction('restartApp' as any));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('inventario físico', () => {
  const equipment = [
    { id: 'tablet-x', type: 'tablet', label: 'Tablet', price: 300, qty: 2, imei: ['1', '2'] },
    { id: 'impresora-vieja', type: 'printer', label: 'Impresora fuera de catálogo', price: 77, qty: 1 },
  ] as any;
  const materials = [{ id: 'material-propio', name: 'Material propio', material: 'PVC', price: 9, qty: 3 }] as any;

  it('guardar impresoras no borra tablets, materiales ni lo que no está en el catálogo', () => {
    const rows = printerRows(equipment).map((r) => (r.id === 'impresora-vieja' ? { ...r, qty: 4 } : r));
    const patch = buildInventoryPatch('printers', equipment, materials, rows);

    expect(patch.equipment).toContainEqual(equipment[0]);
    // Conserva nombre y precio guardados: sólo cambia la cantidad.
    expect(patch.equipment).toContainEqual({ ...equipment[1], qty: 4 });
    expect(patch.materials).toEqual(materials);
    expect(patch.grandTotal).toBe(300 * 2 + 77 * 4 + 9 * 3);
  });

  it('si el guardado falla, muestra el error en vez de quedarse callado', async () => {
    (updateStorePatch as jest.Mock).mockRejectedValue({ response: { data: { error: 'Sin permiso' } } });
    const store = { equipment, materials } as any;
    const { result } = renderHookWithClient(() => useStoreInventory(store, 's1'));

    act(() => result.current.save.mutate({ section: 'printers', rows: printerRows(equipment) }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Sin permiso'));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('al guardar refresca la tienda', async () => {
    (updateStorePatch as jest.Mock).mockResolvedValue({});
    const { result, client } = renderHookWithClient(() => useStoreInventory({ equipment, materials } as any, 's1'));
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    await act(() => result.current.save.mutateAsync({ section: 'printers', rows: printerRows(equipment) }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['store', 's1'] });
  });
});
