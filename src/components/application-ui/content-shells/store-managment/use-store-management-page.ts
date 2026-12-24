'use client';

import { useStoreById } from '@/hooks/fetching/stores/useStoreById';
import { useAuth } from '@/hooks/use-auth';
import { selectHasUnsaved, useStoreManagementStore } from '@/slices/store_managment';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { kioskUrl, kioskUrlByAccessCode, merchantSwitchUrl } from 'src/utils/sweepstouch-urls';
import { canAccessSection, DEFAULT_SECTION, findSection, STORES_HREF } from './sections';

/** Acciones de Campañas que abren un formulario de creación. */
const CREATE_ACTIONS = ['create', 'create-rcs'];

/**
 * Estado y navegación del panel de tienda. La URL manda: `?tag=` es la sección
 * y `?action=` el modo dentro de Campañas. Acá se resuelven una vez la sección,
 * el permiso del rol y la regla "sólo una tienda activa crea campañas", para
 * que cabecera, rail y contenido no decidan cada uno por su lado.
 */
export function useStoreManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const { user } = useAuth();
  const storeId = params?.id as string;
  // Al entrar sin ?tag, la primera pantalla es el perfil de la tienda: es el
  // contexto que hace falta antes de mirar campañas, no al revés.
  const tag = searchParams.get('tag') || DEFAULT_SECTION;
  const action = searchParams.get('action');

  const { data: store, isLoading, error, refetch } = useStoreById(storeId);
  const toggleSidebar = useStoreManagementStore((s) => s.toggleSidebar);

  const [inactiveOpen, setInactiveOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  // Salida en espera mientras se pregunta por los cambios sin guardar.
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);

  const section = findSection(tag);
  const canAccess = !!section && canAccessSection(section, user?.role);
  const isCreating = tag === 'campaigns' && !!action && CREATE_ACTIONS.includes(action);

  const nav = useMemo(() => {
    const sectionHref = (id: string, sectionAction?: string) =>
      `${STORES_HREF}/edit/${storeId}?tag=${id}${sectionAction ? `&action=${sectionAction}` : ''}`;

    /** Con la tienda todavía cargando no se sabe si está activa: no hace nada. */
    const whenActive = (run: () => void) => () => {
      if (!store) return;
      if (store.active) run();
      else setInactiveOpen(true);
    };

    /** Salir de la pantalla: con un formulario a medio editar, primero pregunta. */
    const leave = (run: () => void) => {
      if (selectHasUnsaved(useStoreManagementStore.getState())) setPendingLeave(() => run);
      else run();
    };
    /** Crear abre pestaña nueva: se pueden armar varias campañas a la vez. */
    const openTab = (href: string) => window.open(href, '_blank', 'noopener');

    return {
      goToStores: () => leave(() => router.push(STORES_HREF)),
      goToSection: (id: string) => leave(() => router.push(sectionHref(id))),
      goToCampaigns: () => leave(() => router.push(sectionHref('campaigns'))),
      /** Tras crear la campaña ya no hay nada que perder: va directo. */
      afterCampaignCreated: () => router.push(sectionHref('campaigns')),
      createCampaign: whenActive(() => openTab(sectionHref('campaigns', 'create'))),
      createRcs: whenActive(() => openTab(sectionHref('campaigns', 'create-rcs'))),
      openMmsGenerator: whenActive(() =>
        leave(() => router.push(`/admin/management/mms?storeId=${storeId}`))
      ),
      openQuick: whenActive(() => setQuickOpen(true)),
      openMerchant: () => {
        if (store?.accessCode) window.open(merchantSwitchUrl(store.accessCode), '_blank');
      },
      openKiosk: () => {
        // Normalizar: quitar comas y "_" final (formato ConfigurationName de tablets).
        const slug = store?.slug ? store.slug.replace(/,/g, '').replace(/_+$/, '') : null;
        window.open(slug ? kioskUrl(slug) : kioskUrlByAccessCode(storeId), '_blank');
      },
    };
  }, [router, store, storeId]);

  return {
    storeId,
    tag,
    action,
    section,
    canAccess,
    isCreating,
    /** Entró por URL a crear campaña en una tienda desactivada. */
    createBlocked: isCreating && !!store && !store.active,
    store,
    /** Sin código de acceso no hay a qué Merchant entrar. */
    merchantBlocked: store && !store.accessCode ? 'La tienda no tiene código de acceso' : '',
    isLoading,
    error,
    retry: () => void refetch(),
    toggleSidebar,
    inactiveOpen,
    closeInactive: () => setInactiveOpen(false),
    quickOpen,
    closeQuick: () => setQuickOpen(false),
    guideOpen,
    openGuide: () => setGuideOpen(true),
    closeGuide: () => setGuideOpen(false),
    leaveOpen: !!pendingLeave,
    stay: () => setPendingLeave(null),
    confirmLeave: () => {
      pendingLeave?.();
      setPendingLeave(null);
    },
    ...nav,
  };
}
