/**
 * Circular & Listas: lo que "no se guardaba" o "no se refrescaba". Las reglas puras (fechas,
 * teléfono, vigentes) también están en domain/domain.test.mjs; acá van hooks y pantallas.
 */
import { circularService } from '@/services/circular';
import { updateStorePatch } from '@/services/store.service';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { useProductPatches } from './catalog/use-catalog-mutations';
import { useScheduleCircular } from './circular-pdf/use-circular-pdf';
import { ListsCard } from './config/ListsCard';
import { dayInNY, nyDayStart } from './domain/dates';
import { validateListsPhone } from './domain/phone';
import { useExtractProducts } from './hooks';
import { circularKeys } from './query-keys';

jest.mock('react-hot-toast', () => {
  const toast: any = jest.fn();
  toast.success = jest.fn();
  toast.error = jest.fn();
  return { __esModule: true, default: toast };
});
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { firstName: 'Ana' } }) }));
jest.mock('@/services/store.service', () => ({ updateStorePatch: jest.fn() }));
jest.mock('@/services/circular', () => ({
  circularService: {
    schedule: jest.fn(),
    upload: jest.fn(),
    uploadPages: jest.fn(),
    extractProducts: jest.fn(),
    updateStoreProduct: jest.fn(),
    updatePending: jest.fn(),
  },
}));

const svc = circularService as jest.Mocked<typeof circularService>;
const savePatch = updateStorePatch as jest.Mock;

const invalidated = (spy: jest.SpyInstance) =>
  spy.mock.calls.map(([f]) => JSON.stringify((f as any).queryKey));
const key = (k: readonly unknown[]) => JSON.stringify(k);

beforeEach(() => jest.clearAllMocks());

describe('agendar el circular', () => {
  const values = { files: [], start: '2026-12-21', end: '2026-12-27', title: '' } as any;

  it('"Sobrescribir" sin archivo manda override (antes el 409 se repetía para siempre)', async () => {
    svc.schedule.mockResolvedValue({ circular: { _id: 'c1' } } as any);
    const { result } = renderHookWithClient(() => useScheduleCircular('tienda'));
    await act(() => result.current.mutateAsync({ values, override: true }));
    expect(svc.schedule).toHaveBeenCalledWith(expect.objectContaining({ override: true }));
  });

  it('el primer intento no manda override', async () => {
    svc.schedule.mockResolvedValue({ circular: { _id: 'c1' } } as any);
    const { result } = renderHookWithClient(() => useScheduleCircular('tienda'));
    await act(() => result.current.mutateAsync({ values }));
    expect(svc.schedule.mock.calls[0][0]).not.toHaveProperty('override');
  });
});

describe('editar un producto en la tabla', () => {
  it('al guardar refresca el catálogo, el resumen de la cabecera y Próximos', async () => {
    svc.updateStoreProduct.mockResolvedValue({} as any);
    const { result, client } = renderHookWithClient(() => useProductPatches('tienda'));
    const spy = jest.spyOn(client, 'invalidateQueries');
    act(() => result.current.onPatch('p1', { name: 'Arroz' }));
    await waitFor(() =>
      expect(invalidated(spy)).toEqual(
        expect.arrayContaining([
          key(circularKeys.catalog('tienda')),
          key(circularKeys.catalogSummary('tienda')),
          key(circularKeys.upcoming('tienda')),
        ])
      )
    );
  });

  it('si el guardado falla, la celda vuelve a lo que tiene el servidor', async () => {
    svc.updateStoreProduct.mockRejectedValue({ response: { data: { error: 'nope' } } });
    const { result } = renderHookWithClient(() => useProductPatches('tienda'));
    const revert = jest.fn();
    act(() => result.current.onPatch('p1', { name: 'Arroz' }, revert));
    await waitFor(() => expect(revert).toHaveBeenCalledTimes(1));
  });

  it('el precio que espera fecha también se deshace si falla', async () => {
    svc.updatePending.mockRejectedValue(new Error('red'));
    const { result } = renderHookWithClient(() => useProductPatches('tienda'));
    const revert = jest.fn();
    act(() => result.current.onPatchPending('p1', { price: '$2' } as any, revert));
    await waitFor(() => expect(revert).toHaveBeenCalledTimes(1));
  });
});

describe('extraer productos', () => {
  it('en segundo plano (202) pide la bitácora y refresca la pestaña Circular', async () => {
    svc.extractProducts.mockResolvedValue({ background: true });
    const { result, client } = renderHookWithClient(() => useExtractProducts('tienda'));
    const spy = jest.spyOn(client, 'invalidateQueries');
    await act(() => result.current.mutateAsync({ id: 'c1', max: 0 }));
    expect(invalidated(spy)).toEqual(
      expect.arrayContaining([
        key(circularKeys.pipeline('c1')),
        key(circularKeys.circulars('tienda')),
        key(circularKeys.catalogSummary('tienda')),
      ])
    );
  });
});

describe('¿Quiere lista?', () => {
  it('apagarla pide confirmación antes de guardar', async () => {
    savePatch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(
      <ListsCard
        storeId="s1"
        listsEnabled
      />
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('¿Dejar la tienda sin lista?')).toBeInTheDocument();
    expect(savePatch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Sí, sin lista' }));
    await waitFor(() =>
      expect(savePatch).toHaveBeenCalledWith('s1', { listsEnabled: false, listsLinkUrl: '' })
    );
  });

  it('cancelar no guarda nada', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ListsCard
        storeId="s1"
        listsEnabled
      />
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(savePatch).not.toHaveBeenCalled();
  });

  it('prenderla guarda directo, sin preguntar', async () => {
    savePatch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(
      <ListsCard
        storeId="s1"
        listsEnabled={false}
      />
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(savePatch).toHaveBeenCalledWith('s1', { listsEnabled: true, listsLinkUrl: '' })
    );
    expect(screen.queryByText('¿Dejar la tienda sin lista?')).not.toBeInTheDocument();
  });
});

describe('fechas de la tienda (Nueva York)', () => {
  it('el día empieza a las 05:00Z en invierno y a las 04:00Z en verano', () => {
    expect(nyDayStart('2026-12-25')).toBe('2026-12-25T05:00:00.000Z');
    expect(nyDayStart('2026-07-04')).toBe('2026-07-04T04:00:00.000Z');
  });

  it('"Sale el" vuelve a mostrar el mismo día que se eligió', () => {
    for (const day of ['2026-12-25', '2026-07-04', '2026-03-08', '2026-11-01'])
      expect(dayInNY(nyDayStart(day))).toBe(day);
  });

  it('a las 23:30 de Nueva York en invierno todavía es hoy', () => {
    expect(dayInNY('2026-12-24T04:30:00.000Z')).toBe('2026-12-23');
  });
});

describe('número para listas', () => {
  it('prendido en el bot exige un número', () => {
    expect(validateListsPhone('', true)).not.toBe(true);
    expect(validateListsPhone('', false)).toBe(true);
    expect(validateListsPhone('(718) 293-3032', true)).toBe(true);
  });
});
