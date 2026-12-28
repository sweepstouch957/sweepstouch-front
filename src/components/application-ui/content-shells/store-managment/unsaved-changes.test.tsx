import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { selectHasUnsaved, useStoreManagementStore } from '@/slices/store_managment';
import { act, renderHook } from '@testing-library/react';
import { useStoreManagementPage } from './use-store-management-page';

const push = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useParams: () => ({ id: 's1' }),
  useSearchParams: () => new URLSearchParams('tag=brand'),
}));
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { role: 'admin' } }) }));
jest.mock('@/hooks/fetching/stores/useStoreById', () => ({
  useStoreById: () => ({
    data: { id: 's1', name: 'Tienda', active: true },
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

const hasUnsaved = () => selectHasUnsaved(useStoreManagementStore.getState());

beforeEach(() => {
  push.mockClear();
  useStoreManagementStore.setState({ unsaved: {} });
});

describe('cambios sin guardar', () => {
  it('el formulario se marca al ensuciarse y se limpia al guardar o desmontar', () => {
    const form = renderHook(({ dirty }) => useUnsavedChanges(dirty), {
      initialProps: { dirty: false },
    });
    expect(hasUnsaved()).toBe(false);
    form.rerender({ dirty: true });
    expect(hasUnsaved()).toBe(true);
    form.rerender({ dirty: false });
    expect(hasUnsaved()).toBe(false);
    form.rerender({ dirty: true });
    form.unmount();
    expect(hasUnsaved()).toBe(false);
  });

  it('sin cambios, cambiar de sección navega directo', () => {
    const page = renderHook(() => useStoreManagementPage());
    act(() => page.result.current.goToSection('campaigns'));
    expect(push).toHaveBeenCalledWith('/admin/management/stores/edit/s1?tag=campaigns');
    expect(page.result.current.leaveOpen).toBe(false);
  });

  it('con cambios pregunta: "seguir editando" no navega, "salir" sí', () => {
    renderHook(() => useUnsavedChanges(true));
    const page = renderHook(() => useStoreManagementPage());

    act(() => page.result.current.goToSection('campaigns'));
    expect(push).not.toHaveBeenCalled();
    expect(page.result.current.leaveOpen).toBe(true);

    act(() => page.result.current.stay());
    expect(page.result.current.leaveOpen).toBe(false);
    expect(push).not.toHaveBeenCalled();

    act(() => page.result.current.goToStores());
    act(() => page.result.current.confirmLeave());
    expect(push).toHaveBeenCalledWith('/admin/management/stores');
    expect(page.result.current.leaveOpen).toBe(false);
  });

  it('crear campaña y RCS abren pestaña nueva, sin sacar al usuario de la actual', () => {
    const open = jest.spyOn(window, 'open').mockImplementation(() => null);
    const page = renderHook(() => useStoreManagementPage());
    act(() => page.result.current.createCampaign());
    act(() => page.result.current.createRcs());
    expect(open).toHaveBeenNthCalledWith(
      1,
      '/admin/management/stores/edit/s1?tag=campaigns&action=create',
      '_blank',
      'noopener'
    );
    expect(open.mock.calls[1][0]).toContain('action=create-rcs');
    expect(push).not.toHaveBeenCalled();
    open.mockRestore();
  });
});
