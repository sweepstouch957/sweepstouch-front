/**
 * Circular & Listas: lo que "no se guardaba" o "no se refrescaba". Las reglas puras (fechas,
 * teléfono, vigentes) también están en domain/domain.test.mjs; acá van hooks y pantallas.
 */
import { circularService } from '@/services/circular';
import { updateStorePatch } from '@/services/store.service';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { CatalogToolbar } from './catalog/catalog-toolbar';
import { ReviewNotice } from './catalog/review-notice';
import { useProductPatches } from './catalog/use-catalog-mutations';
import { reviewSummary } from './catalog/utils';
import { useScheduleCircular } from './circular-pdf/use-circular-pdf';
import ConfigSection from './config';
import { dayInNY, nyDayStart } from './domain/dates';
import { validateListsPhone } from './domain/phone';
import { homeOf, parsePanelTab, sectionOf } from './header/tabs';
import { useExtractProducts } from './hooks';
import { dayLabel, rangeLabel, rulingTitle } from './list-status/utils';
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

describe('¿La tienda quiere lista? (Ajustes)', () => {
  const settings = (listsEnabled: boolean) => (
    <ConfigSection
      storeId="s1"
      storeSlug="tienda"
      listsEnabled={listsEnabled}
    />
  );
  const save = { name: 'Guardar ajustes' };

  it('sin cambios no hay nada que guardar', () => {
    renderWithProviders(settings(true));
    expect(screen.getByRole('button', save)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sí quiere' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('apagarla pide confirmación antes de guardar', async () => {
    savePatch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(settings(true));
    await user.click(screen.getByRole('button', { name: 'No quiere' }));
    await user.click(screen.getByRole('button', save));

    expect(await screen.findByText('¿Dejar la tienda sin lista?')).toBeInTheDocument();
    expect(savePatch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Sí, sin lista' }));
    await waitFor(() =>
      expect(savePatch).toHaveBeenCalledWith('s1', { listsEnabled: false, listsLinkUrl: '' })
    );
    // Un solo botón para toda la pestaña, pero sólo se manda el grupo que cambió.
    expect(savePatch).toHaveBeenCalledTimes(1);
  });

  it('cancelar no guarda nada', async () => {
    const user = userEvent.setup();
    renderWithProviders(settings(true));
    await user.click(screen.getByRole('button', { name: 'No quiere' }));
    await user.click(screen.getByRole('button', save));
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(savePatch).not.toHaveBeenCalled();
  });

  it('prenderla guarda directo, sin preguntar', async () => {
    savePatch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(settings(false));
    await user.click(screen.getByRole('button', { name: 'Sí quiere' }));
    await user.click(screen.getByRole('button', save));
    await waitFor(() =>
      expect(savePatch).toHaveBeenCalledWith('s1', { listsEnabled: true, listsLinkUrl: '' })
    );
    expect(screen.queryByText('¿Dejar la tienda sin lista?')).not.toBeInTheDocument();
  });

  it('el número prendido en el bot no se guarda vacío', async () => {
    const user = userEvent.setup();
    renderWithProviders(settings(true));
    await user.click(screen.getByLabelText('Mostrar este número en el bot'));
    await user.click(screen.getByRole('button', save));
    expect(
      await screen.findByText('Escribe el número para mostrarlo en el bot')
    ).toBeInTheDocument();
    expect(savePatch).not.toHaveBeenCalled();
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

describe('las 5 pestañas y la URL', () => {
  it('los links viejos abren la pestaña nueva que los contiene', () => {
    expect(sectionOf('products')).toBe('hoy');
    expect(sectionOf('upcoming')).toBe('proximo');
    expect(sectionOf('circular')).toBe('subir');
    for (const view of ['lists', 'purchases', 'messages'] as const)
      expect(sectionOf(view)).toBe('clientes');
    for (const view of ['config', 'agents', 'postcard'] as const)
      expect(sectionOf(view)).toBe('ajustes');
  });

  it('?tab= acepta la vista vieja, el nombre de la pestaña y nada más', () => {
    expect(parsePanelTab('agents')).toBe('agents');
    expect(parsePanelTab('ajustes')).toBe('config');
    expect(parsePanelTab('clientes')).toBe(homeOf('clientes'));
    expect(parsePanelTab('customers')).toBeNull();
    expect(parsePanelTab(null)).toBeNull();
  });
});

describe('textos de la tarjeta de arriba y del aviso de la IA', () => {
  it('el título dice qué manda hoy y de qué día a qué día', () => {
    const ruling = { kind: 'circular', startDate: '2026-12-17T05:00:00Z' } as any;
    expect(rulingTitle({ ...ruling, endDate: '2026-12-24T04:59:00Z' })).toBe(
      'Circular del 17 al 23 de diciembre'
    );
    expect(rulingTitle(null)).toBe('Hoy no hay circular ni flyer');
  });

  it('un rango que cruza de mes nombra los dos meses', () => {
    expect(rangeLabel('2026-12-28T05:00:00Z', '2027-01-04T04:59:00Z')).toBe(
      '28 de diciembre al 3 de enero'
    );
    expect(dayLabel('2026-12-24T05:00:00Z')).toBe('jueves 24');
  });

  it('el aviso habla de precios sólo si todo lo dudoso son precios', () => {
    expect(reviewSummary([{ kind: 'price' }, { kind: 'price' }])).toBe(
      '2 precios distintos a los del flyer'
    );
    expect(reviewSummary([{ kind: 'price' }, { kind: 'name' }])).toBe(
      '2 datos distintos a los del flyer'
    );
    expect(reviewSummary([{ kind: 'price' }])).toBe('1 precio distinto al del flyer');
  });
});

describe('pestaña Hoy', () => {
  const toolbar = (show: any, onShow = jest.fn()) =>
    renderWithProviders(
      <CatalogToolbar
        search=""
        onSearch={jest.fn()}
        show={show}
        onShow={onShow}
        onAdd={jest.fn()}
        menu={[]}
        reviewCount={2}
      />
    );

  it('la barra trae Visibles / Ocultos / Todo, buscar, más herramientas y agregar', async () => {
    const onShow = jest.fn();
    const user = userEvent.setup();
    toolbar('visible', onShow);
    expect(screen.getByRole('button', { name: 'Visibles' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('searchbox', { name: 'Buscar producto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar producto' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ocultos' }));
    expect(onShow).toHaveBeenCalledWith('hidden');

    // Los filtros que el diseño no trae siguen estando, dentro de «Más herramientas».
    await user.click(screen.getByRole('button', { name: 'Más herramientas' }));
    await user.click(await screen.findByText('Ver: Por revisar (2)'));
    expect(onShow).toHaveBeenCalledWith('review');
  });

  it('un filtro de «Más herramientas» se ve y se quita con un toque', async () => {
    const onShow = jest.fn();
    const user = userEvent.setup();
    toolbar('pending', onShow);
    await user.click(screen.getByRole('button', { name: 'Esperan fecha · quitar' }));
    expect(onShow).toHaveBeenCalledWith('visible');
  });

  it('el aviso de la IA abre lo que hay que decidir, y sin nada por decidir no sale', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const item = (id: string) =>
      ({
        _id: id,
        name: `Arroz ${id}`,
        page: 1,
        kind: 'price',
        confidence: 0.6,
        current: { price: '$1' },
        proposed: { price: '$2' },
        evidence: '',
      }) as any;
    const { rerender } = renderWithProviders(
      <ReviewNotice
        items={[item('a'), item('b')]}
        onApply={onApply}
        onIgnore={jest.fn()}
      />
    );
    expect(
      screen.getByText('La IA encontró 2 precios distintos a los del flyer.')
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Revisar los 2' }));
    await user.click((await screen.findAllByRole('button', { name: 'Aplicar' }))[0]);
    expect(onApply).toHaveBeenCalledWith('a');

    rerender(
      <ReviewNotice
        items={[]}
        onApply={onApply}
        onIgnore={jest.fn()}
      />
    );
    expect(screen.queryByText(/La IA encontró/)).not.toBeInTheDocument();
  });
});
