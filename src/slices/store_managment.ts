// src/slices/store_managment.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Estado de UI del panel de tienda que comparten el shell y el rail de secciones.
 * La sección activa NO vive acá: es el `?tag=` de la URL, una sola fuente.
 */
interface StorePanelUiState {
  /** Cajón del rail en pantallas chicas. */
  sidebarOpen: boolean;
  /** Rail angosto en desktop. Preferencia del usuario: se recuerda entre visitas. */
  collapsed: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  toggleCollapsed: () => void;
  /** Formularios con cambios sin guardar, por id. No se persiste. */
  unsaved: Record<string, true>;
  setUnsaved: (id: string, on: boolean) => void;
}

export const selectHasUnsaved = (s: StorePanelUiState) => Object.keys(s.unsaved).length > 0;

export const useStoreManagementStore = create<StorePanelUiState>()(
  persist(
    (set) => ({
      sidebarOpen: false,
      collapsed: false,
      openSidebar: () => set({ sidebarOpen: true }),
      closeSidebar: () => set({ sidebarOpen: false }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
      unsaved: {},
      setUnsaved: (id, on) =>
        set((s) => {
          const { [id]: _removed, ...rest } = s.unsaved;
          return { unsaved: on ? { ...rest, [id]: true } : rest };
        }),
    }),
    {
      name: 'storePanel.sidebar',
      partialize: (s) => ({ collapsed: s.collapsed }),
      // El servidor no conoce la preferencia: se lee al montar (StoreSidebar) para
      // que el primer render coincida con el HTML que llegó.
      skipHydration: true,
    }
  )
);

export default useStoreManagementStore;
