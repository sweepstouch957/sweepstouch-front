'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import type { Store, UpdateStoreBody } from '@/services/store.service';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Stack } from '@mui/material';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Segmented } from '../../panel-kit';
import { PROFILE_TABS, SECTION_TITLE, type ProfileTab, type SectionId } from './constants';
import ContactsSection from './ContactsSection';
import ContractsSection from './ContractsSection';
import type { SectionProps } from './form-fields';
import IdentitySection from './IdentitySection';
import KioskSection from './KioskSection';
import LocationSection from './LocationSection';
import MessagingSection from './MessagingSection';
import PausesSection from './PausesSection';
import PlanSection from './PlanSection';
import { CardGrid } from './profile-card';
import {
  buildProfilePatch,
  buildProfileValues,
  isSensitivePatch,
  profileSchema,
  type ProfileFormValues,
} from './profile-form';
import ProfileActions from './ProfileActions';
import PublicLinksSection from './PublicLinksSection';
import SensitiveChangeDialog from './SensitiveChangeDialog';
import SensitiveSection from './SensitiveSection';

/** La tarjeta abierta y la tienda tal como estaba al abrirla (contra eso se compara). */
type EditSession = { id: SectionId; baseline: Store };

const firstErrorMessage = (errors: FieldErrors<ProfileFormValues>): string => {
  const first = Object.values(errors)[0] as { message?: string } | undefined;
  return first?.message || 'Revisa los campos marcados.';
};

/**
 * El formulario del perfil: un solo `useForm` para todas las tarjetas, que se
 * editan de a una. Las pestañas sólo deciden qué tarjetas se ven. No sabe de
 * red: recibe la tienda y entrega el PATCH.
 */
export default function StoreProfileForm({
  store,
  saving,
  onSubmit,
  kpis,
  merchantAccess,
  renderHealth,
}: {
  store: Store;
  saving: boolean;
  /** Guarda el PATCH y devuelve la tienda guardada. Si falla, rechaza (el aviso ya salió). */
  onSubmit: (patch: UpdateStoreBody) => Promise<Store>;
  /** Los números de la pestaña Resumen. */
  kpis?: ReactNode;
  /** La tarjeta "Acceso del merchant" (pestaña Accesos y envío). */
  merchantAccess?: ReactNode;
  /** "Salud de la tienda": recibe cómo abrir una pestaña para resolver un pendiente. */
  renderHealth?: (goToTab: (tab: ProfileTab) => void) => ReactNode;
}) {
  const saved = useMemo(() => buildProfileValues(store), [store]);
  const [tab, setTab] = useState<ProfileTab>('resumen');
  const [session, setSession] = useState<EditSession | null>(null);
  const [pendingPatch, setPendingPatch] = useState<UpdateStoreBody | null>(null);

  const form = useForm<ProfileFormValues>({
    defaultValues: saved,
    // Con todo cerrado el formulario sigue a la tienda; con una tarjeta abierta
    // no, para que un refresco del servidor no pise lo que se está escribiendo.
    values: session ? undefined : saved,
    resolver: zodResolver(profileSchema, undefined, { raw: true }),
  });
  const { isDirty } = form.formState;
  useUnsavedChanges(isDirty);

  const close = (values: ProfileFormValues) => {
    form.reset(values);
    setSession(null);
    setPendingPatch(null);
  };

  /**
   * Cambiar de pestaña desmonta la tarjeta abierta. Si tiene algo escrito, no se
   * cambia: se avisa. Si sólo se abrió sin tocar nada, se cierra y se sigue.
   */
  const goToTab = (next: ProfileTab) => {
    if (next === tab) return true;
    if (session) {
      if (isDirty) {
        toast.error(
          `Guarda o cancela los cambios de "${SECTION_TITLE[session.id]}" antes de cambiar de pestaña.`
        );
        return false;
      }
      close(saved);
    }
    setTab(next);
    return true;
  };

  /** Desde "Salud de la tienda": abre la pestaña y baja hasta ella, para que se vea que algo pasó. */
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const showTab = (next: ProfileTab) => {
    if (goToTab(next)) tabsRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const save = async (patch: UpdateStoreBody) => {
    if (!session) return;
    try {
      const updated = await onSubmit(patch);
      close(buildProfileValues({ ...session.baseline, ...updated }));
    } catch {
      // El aviso lo da la mutación. La tarjeta queda abierta para corregir el dato.
      setPendingPatch(null);
    }
  };

  const submit = form.handleSubmit(
    (values) => {
      if (!session) return;
      const patch = buildProfilePatch(session.baseline, values);
      if (Object.keys(patch).length === 0) {
        toast('No hay cambios por guardar.');
        close(saved);
        return;
      }
      if (isSensitivePatch(patch)) {
        setPendingPatch(patch);
        return;
      }
      return save(patch);
    },
    (errors) => {
      toast.error(firstErrorMessage(errors));
    }
  );

  const sectionProps = (id: SectionId): SectionProps => ({
    saved,
    editing: session?.id === id,
    actions: {
      editing: session?.id === id,
      locked: session !== null && session.id !== id,
      saving,
      onEdit: () => setSession((current) => current ?? { id, baseline: store }),
      onCancel: () => close(saved),
      onSave: submit,
    },
  });

  return (
    <FormProvider {...form}>
      {/* Sin <form>: se guarda con el botón de la tarjeta abierta, y así ningún
          botón de adentro (subir foto, copiar, abrir enlace) dispara un envío. */}
      <Stack gap={2}>
        <ProfileActions
          name={saved.name}
          address={saved.address}
          slug={saved.slug}
        />

        {/* Primero lo que hay que atender; después, la ficha por pestañas. */}
        {renderHealth?.(showTab)}

        <Box ref={tabsRef}>
          <Segmented
            value={tab}
            onChange={goToTab}
            options={PROFILE_TABS}
            ariaLabel="Partes del perfil"
          />
        </Box>

        {tab === 'resumen' && (
          <>
            {kpis}
            <CardGrid>
              <ContactsSection {...sectionProps('contactos')} />
              <PublicLinksSection {...sectionProps('enlaces')} />
            </CardGrid>
          </>
        )}

        {tab === 'datos' && (
          <CardGrid>
            <IdentitySection {...sectionProps('identidad')} />
            <LocationSection {...sectionProps('ubicacion')} />
            <SensitiveSection {...sectionProps('zona')} />
          </CardGrid>
        )}

        {tab === 'comercial' && (
          <CardGrid>
            <PlanSection {...sectionProps('plan')} />
            <ContractsSection {...sectionProps('contratos')} />
            <PausesSection {...sectionProps('pausas')} />
          </CardGrid>
        )}

        {tab === 'accesos' && (
          <CardGrid>
            {merchantAccess}
            <MessagingSection
              store={store}
              {...sectionProps('mensajeria')}
            />
            {/* El diseño no la trae: es el acceso de la tablet de piso, así que va con los accesos. */}
            <KioskSection {...sectionProps('kiosko')} />
          </CardGrid>
        )}
      </Stack>

      <SensitiveChangeDialog
        patch={pendingPatch}
        currentSlug={session?.baseline.slug ?? ''}
        saving={saving}
        onConfirm={() => pendingPatch && save(pendingPatch)}
        onClose={() => setPendingPatch(null)}
      />
    </FormProvider>
  );
}
