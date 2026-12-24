import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { ConfirmProvider } from '@/components/base/confirm';
import {
  clearKioskTag, deviceAction, getBatteryReport, getKioskDevices, getKioskScreenshot,
  groupDeviceAction, setKioskAlias,
} from '@/services/kiosk.service';
import { updateStorePatch } from '@/services/store.service';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { buildInventoryPatch, deliveredRows, printerRows } from './equipment-inventory';
import {
  ADVANCED_ACTIONS, GROUP_ACTIONS, QUICK_ACTIONS, REBOOT_ACTION, SCREENSHOT_ACTION,
  batteryAlertText, batteryText, lastSeenLabel,
} from './kiosk-constants';
import { KioskTabletPanel } from './KioskTabletPanel';
import { StoreEquipmentPanel } from './StoreEquipmentPanel';
import { useKioskActions } from './use-kiosk-actions';
import { useStoreInventory } from './use-store-inventory';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn() }),
}));
jest.mock('@/services/kiosk.service', () => ({
  ...jest.requireActual('@/services/kiosk.service'),
  getKioskDevices: jest.fn(),
  getBatteryReport: jest.fn(),
  getKioskScreenshot: jest.fn(),
  clearKioskTag: jest.fn(),
  setKioskAlias: jest.fn(),
  deviceAction: jest.fn(),
  groupDeviceAction: jest.fn(),
}));
jest.mock('@/services/store.service', () => ({
  ...jest.requireActual('@/services/store.service'),
  updateStorePatch: jest.fn(),
}));

// El primer render carga todo MUI: en frío pasa de los 5 s por defecto.
jest.setTimeout(30000);

const tablet = (n: number, patch: Record<string, unknown> = {}) => ({
  identifier: `id-${n}`,
  name: `mi-tienda_caja0${n}`,
  model: 'Tab A9',
  serial: `SN${n}`,
  online: true,
  batteryLevel: 92,
  isCharging: true,
  screenOn: true,
  wiFiNetwork: 'Tienda',
  kioskVersion: '4.2',
  androidVersion: '14',
  lastSeen: new Date().toISOString(),
  ...patch,
});

/** Caja 1 bien, Caja 2 con poca batería y desenchufada, Caja 3 sin conexión. */
const fleet = [
  tablet(1),
  tablet(2, { batteryLevel: 35, isCharging: false }),
  tablet(3, { online: false }),
];

const renderPanel = (alias?: string) =>
  renderWithProviders(
    <ConfirmProvider>
      <KioskTabletPanel
        storeId="s1"
        slug="mi-tienda"
        alias={alias}
      />
    </ConfirmProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  (getKioskDevices as jest.Mock).mockResolvedValue(fleet);
  // Sin reporte, el aviso de batería sale de las propias tablets.
  (getBatteryReport as jest.Mock).mockRejectedValue(new Error('sin reporte'));
  (getKioskScreenshot as jest.Mock).mockResolvedValue({});
});

describe('nombre alternativo de las tablets', () => {
  it('quitarlo pide confirmación y, al confirmar, refresca las tablets', async () => {
    (getKioskDevices as jest.Mock).mockResolvedValue([]);
    (clearKioskTag as jest.Mock).mockResolvedValue({});
    const user = userEvent.setup();
    const { client } = renderPanel('alias-viejo');
    const invalidate = jest.spyOn(client, 'invalidateQueries');

    expect(await screen.findByText('Esta tienda no tiene tablets ligadas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar nombre' }));

    // Un clic no borra nada: primero explica qué deja de verse.
    const confirmDialog = await screen.findByRole('dialog', { name: /Quitar el nombre alternativo/ });
    expect(clearKioskTag).not.toHaveBeenCalled();

    await user.click(within(confirmDialog).getByRole('button', { name: 'Quitar nombre' }));

    await waitFor(() => expect(clearKioskTag).toHaveBeenCalledWith('s1'));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['kiosk', 's1'] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['store', 's1'] });
  });

  it('se guarda sin la caja: con «_caja01» no deja y dice por qué', async () => {
    (getKioskDevices as jest.Mock).mockResolvedValue([]);
    (setKioskAlias as jest.Mock).mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel();

    const field = await screen.findByLabelText('Nombre alternativo');
    await user.type(field, 'mysuper_caja01');
    await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));
    expect(await screen.findByText('Escríbelo sin la caja (sin «_caja01»)')).toBeInTheDocument();
    expect(setKioskAlias).not.toHaveBeenCalled();

    await user.clear(field);
    await user.type(field, ' mysuper ');
    await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));
    await waitFor(() => expect(setKioskAlias).toHaveBeenCalledWith('s1', 'mysuper'));
  });
});

describe('tablets de la tienda', () => {
  it('muestra los números, la tabla y el aviso de la que está desenchufada', async () => {
    renderPanel();

    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    const caja2 = within(table).getByRole('row', { name: /Caja 2/ });
    expect(within(caja2).getByText('35% · desenchufada')).toBeInTheDocument();
    const caja3 = within(table).getByRole('row', { name: /Caja 3/ });
    expect(within(caja3).getByText('Sin conexión')).toBeInTheDocument();
    expect(within(caja3).getAllByText('Sin dato')).toHaveLength(2);

    expect(screen.getByText('Menos de 40%')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Caja 2 está en 35% y desenchufada. Pídele a la tienda que la conecte antes de que se apague.'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Avisar por WhatsApp' }));
    expect(await screen.findByLabelText(/Número de WhatsApp/)).toBeInTheDocument();
  });

  it('tocar una fila cambia el detalle a esa tablet', async () => {
    renderPanel();
    expect(await screen.findByRole('complementary', { name: 'Detalle de Caja 1' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Caja 2' }));

    const detail = screen.getByRole('complementary', { name: 'Detalle de Caja 2' });
    expect(within(detail).getByText('35% · desenchufada')).toBeInTheDocument();
  });

  it('una orden a una tablet sale directo, con su nombre y a esa tablet', async () => {
    (deviceAction as jest.Mock).mockResolvedValue({});
    renderPanel();
    const detail = await screen.findByRole('complementary', { name: 'Detalle de Caja 1' });

    await userEvent.click(within(detail).getByRole('button', { name: 'Hacerla sonar' }));

    await waitFor(() => expect(deviceAction).toHaveBeenCalledWith('s1', 'locate-sound', 'id-1'));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Hacerla sonar: orden enviada'));
  });

  it('reiniciar la tablet completa no se envía sin confirmar', async () => {
    (deviceAction as jest.Mock).mockResolvedValue({});
    renderPanel();
    const detail = await screen.findByRole('complementary', { name: 'Detalle de Caja 1' });

    await userEvent.click(within(detail).getByRole('button', { name: /Soporte avanzado/ }));
    await userEvent.click(within(detail).getByRole('button', { name: 'Reiniciar la tablet completa' }));

    const confirmDialog = await screen.findByRole('dialog', { name: /Reiniciar la tablet completa · esta tablet/ });
    expect(deviceAction).not.toHaveBeenCalled();
    await userEvent.click(
      within(confirmDialog).getByRole('button', { name: 'Reiniciar la tablet completa' })
    );
    await waitFor(() => expect(deviceAction).toHaveBeenCalledWith('s1', 'reboot', 'id-1'));
  });

  it('«Acciones para todas» está plegado y reiniciar la app en todas pide confirmación', async () => {
    (groupDeviceAction as jest.Mock).mockResolvedValue({ data: [] });
    renderPanel();
    await screen.findByRole('table');
    expect(screen.queryByText('Se aplica a las 3 tablets.')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Acciones para todas' }));
    const fleetCard = screen.getByRole('region', { name: 'Acciones para todas' });
    expect(within(fleetCard).getByText('Se aplica a las 3 tablets.')).toBeInTheDocument();
    await userEvent.click(within(fleetCard).getByRole('button', { name: 'Reiniciar la app' }));

    const confirmDialog = await screen.findByRole('dialog', { name: /Reiniciar la app · 3 tablets/ });
    expect(groupDeviceAction).not.toHaveBeenCalled();
    await userEvent.click(within(confirmDialog).getByRole('button', { name: 'Reiniciar la app' }));
    await waitFor(() => expect(groupDeviceAction).toHaveBeenCalledWith('s1', 'restart-app'));
  });

  it('cada botón manda la misma orden de siempre y las delicadas siguen pidiendo confirmación', () => {
    const summary = (defs: { action: string; confirm?: string }[]) =>
      defs.map((d) => `${d.action}${d.confirm ? ' (confirma)' : ''}`);

    expect(summary([SCREENSHOT_ACTION, ...QUICK_ACTIONS, ...ADVANCED_ACTIONS, REBOOT_ACTION]).sort()).toEqual(
      [
        'clear-app-data (confirma)', 'clear-cache (confirma)', 'clear-cookies (confirma)', 'identify',
        'locate-sound', 'open-wifi', 'reboot (confirma)', 'reload-home', 'request-status',
        'restart-app (confirma)', 'screen-off', 'screen-on', 'screenshot', 'update-kiosk (confirma)',
        'upload-logs',
      ]
    );
    expect(summary(GROUP_ACTIONS)).toEqual([
      'request-status', 'screen-on', 'screen-off', 'restart-app (confirma)', 'clear-cache (confirma)',
      'reboot (confirma)',
    ]);
  });
});

describe('textos de una tablet', () => {
  const now = new Date(2026, 11, 23, 15, 0);
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const MIN = 60 * 1000;

  it('la última conexión se dice como hablando', () => {
    expect(lastSeenLabel(ago(20 * 1000), now)).toBe('Hace un momento');
    expect(lastSeenLabel(ago(2 * MIN), now)).toBe('Hace 2 min');
    expect(lastSeenLabel(ago(3 * 60 * MIN), now)).toMatch(/^Hoy, /);
    expect(lastSeenLabel(ago(20 * 60 * MIN), now)).toMatch(/^Ayer, /);
    expect(lastSeenLabel(ago(5 * 24 * 60 * MIN), now)).toMatch(/^18 dic/);
    expect(lastSeenLabel(null, now)).toBe('Sin dato');
    expect(lastSeenLabel('no-es-fecha', now)).toBe('Sin dato');
  });

  it('de una tablet sin conexión no se inventa la batería', () => {
    expect(batteryText({ online: true, batteryLevel: 92, isCharging: true })).toBe('92% · cargando');
    expect(batteryText({ online: true, batteryLevel: 35, isCharging: false })).toBe('35% · desenchufada');
    expect(batteryText({ online: false, batteryLevel: 80, isCharging: true })).toBe('Sin dato');
  });

  it('el aviso de batería nombra a una o a varias', () => {
    expect(batteryAlertText([{ name: 'x_caja03', batteryLevel: 35 }]).lead).toBe(
      'Caja 3 está en 35% y desenchufada.'
    );
    expect(
      batteryAlertText([
        { name: 'x_caja03', batteryLevel: 35 },
        { name: 'x_caja05', batteryLevel: 12 },
        { name: 'x_caja07', batteryLevel: 20 },
      ])
    ).toEqual({
      lead: 'Caja 3, Caja 5 y Caja 7 tienen batería baja y están desenchufadas.',
      rest: 'Pídele a la tienda que las conecte antes de que se apaguen.',
    });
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

describe('inventario entregado', () => {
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

  it('la tabla lista lo que hay (una impresora en cero no) con el valor de cada línea', () => {
    const printers = [
      { id: 'p1', type: 'printer', label: 'Impresora térmica', price: 200, qty: 2 },
      { id: 'p2', type: 'printer', label: 'Impresora devuelta', price: 200, qty: 0 },
    ] as any;
    const delivery = { id: 'b-deliv', name: 'Delivery, instalación', material: '—', price: 100, qty: 1 };

    expect(deliveredRows(printers, [...materials, delivery])).toEqual([
      { key: 'printer-p1', name: 'Impresora térmica', detail: undefined, kind: 'Impresora', qty: 2, value: 400 },
      { key: 'material-material-propio', name: 'Material propio', detail: 'PVC', kind: 'Material', qty: 3, value: 27 },
      { key: 'material-b-deliv', name: 'Delivery, instalación', detail: undefined, kind: 'Material', qty: 1, value: 100 },
    ]);
  });

  it('la sección muestra el inventario con su total y abre el formulario que se elige', async () => {
    (getKioskDevices as jest.Mock).mockResolvedValue([]);
    const store = { slug: 'mi-tienda', equipment, materials } as any;
    renderWithProviders(
      <ConfirmProvider>
        <StoreEquipmentPanel
          store={store}
          storeId="s1"
        />
      </ConfirmProvider>
    );

    const table = await screen.findByRole('table');
    expect(within(table).getByRole('row', { name: /Impresora fuera de catálogo/ })).toHaveTextContent('$77');
    expect(within(table).getByRole('row', { name: /Total entregado/ })).toHaveTextContent('4$104');

    await userEvent.click(screen.getByRole('button', { name: 'Editar inventario' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Materiales' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Posters, ánforas, stands y servicios');
  });
});
