'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import type { Store, UpdateStoreBody } from '@/services/store.service';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Grid, Stack } from '@mui/material';
import { useMemo, useState, type ReactNode } from 'react';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';
import toast from 'react-hot-toast';
import { PanelCard } from '../../panel-kit';
import type { SectionId } from './constants';
import ContactsSection from './ContactsSection';
import ContractsSection from './ContractsSection';
import { SectionActions, type SectionProps } from './form-fields';
import IdentitySection from './IdentitySection';
import KioskSection from './KioskSection';
import LocationSection from './LocationSection';
import MessagingSection from './MessagingSection';
import PausesSection from './PausesSection';
import PlanSection from './PlanSection';
import {
  buildProfilePatch,
  buildProfileValues,
  isSensitivePatch,
  profileSchema,
  type ProfileFormValues,
} from './profile-form';
import ProfileHero from './ProfileHero';
import SensitiveChangeDialog from './SensitiveChangeDialog';

/** La tarjeta abierta y la tienda tal como estaba al abrirla (contra eso se compara). */
type EditSession = { id: SectionId; baseline: Store };

const firstErrorMessage = (errors: FieldErrors<ProfileFormValues>): string => {
  const first = Object.values(errors)[0] as { message?: string } | undefined;
  return first?.message || 'Revisa los campos marcados.';
};

/**
 * El formulario del perfil: un solo `useForm` para todas las tarjetas, que se
 * editan de a una. No sabe de red: recibe la tienda y entrega el PATCH.
 */
export default function StoreProfileForm({
  store,
  saving,
  onSubmit,
  merchantUrl,
  kpis,
  merchantAccess,
  health,
}: {
  store: Store;
  saving: boolean;
  /** Guarda el PATCH y devuelve la tienda guardada. Si falla, rechaza (el aviso ya salió). */
  onSubmit: (patch: UpdateStoreBody) => Promise<Store>;
  merchantUrl: string;
  kpis: ReactNode;
  merchantAccess: ReactNode;
  health: ReactNode;
}) {
  const saved = useMemo(() => buildProfileValues(store), [store]);
  const [session, setSession] = useState<EditSession | null>(null);
  const [pendingPatch, setPendingPatch] = useState<UpdateStoreBody | null>(null);

  const form = useForm<ProfileFormValues>({
    defaultValues: saved,
    // Con todo cerrado el formulario sigue a la tienda; con una tarjeta abierta
    // no, para que un refresco del servidor no pise lo que se está escribiendo.
    values: session ? undefined : saved,
    resolver: zodResolver(profileSchema, undefined, { raw: true }),
  });
  useUnsavedChanges(form.formState.isDirty);

  const close = (values: ProfileFormValues) => {
    form.reset(values);
    setSession(null);
    setPendingPatch(null);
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
    action: (
      <SectionActions
        editing={session?.id === id}
        locked={session !== null && session.id !== id}
        saving={saving}
        onEdit={() => setSession({ id, baseline: store })}
        onCancel={() => close(saved)}
        onSave={submit}
      />
    ),
  });

  const identity = sectionProps('identidad');

  return (
    <FormProvider {...form}>
      {/* Sin <form>: se guarda con el botón de la tarjeta abierta, y así ningún
          botón de adentro (subir foto, copiar, abrir enlace) dispara un envío. */}
      <Box>
        {/* Portada: la cara de "Identidad", por eso comparte su edición. */}
        <PanelCard
          hero
          sx={{ mb: 1.5 }}
        >
          <ProfileHero
            store={store}
            merchantUrl={merchantUrl}
            {...identity}
          />
        </PanelCard>

        <Box sx={{ mb: 1.5 }}>{kpis}</Box>

        <Grid
          container
          spacing={1.5}
        >
          {/* Columna principal: la ficha de la tienda */}
          <Grid
            item
            xs={12}
            md={7}
          >
            <Stack spacing={1.5}>
              <IdentitySection
                {...identity}
                onEdit={() => setSession((current) => current ?? { id: 'identidad', baseline: store })}
              />
              <LocationSection {...sectionProps('ubicacion')} />
              <PlanSection {...sectionProps('plan')} />
              <MessagingSection
                store={store}
                {...sectionProps('mensajeria')}
              />
            </Stack>
          </Grid>

          {/* Columna lateral: herramientas y contexto */}
          <Grid
            item
            xs={12}
            md={5}
          >
            <Stack spacing={1.5}>
              {merchantAccess}
              <KioskSection {...sectionProps('kiosko')} />
              {health}
              <ContactsSection {...sectionProps('contactos')} />
            </Stack>
          </Grid>
        </Grid>

        {/* Archivo de la relación: historial, no configuración, así que cierra la página. */}
        <Box
          sx={{
            mt: 1.5,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(272px, 1fr))',
            gap: 1.5,
            alignItems: 'start',
          }}
        >
          <ContractsSection {...sectionProps('contratos')} />
          <PausesSection {...sectionProps('pausas')} />
        </Box>
      </Box>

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
