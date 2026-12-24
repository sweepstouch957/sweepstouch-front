'use client';

import { SHORT_CODE } from '@/services/store.service';
import { providerMeta, SECTION_TITLE } from './constants';
import {
  CardActions,
  DataRow,
  SwitchCell,
  TextCell,
  type StoreSectionProps,
} from './form-fields';
import { InfoRow, ProfileCard, Rows } from './profile-card';

/** Mensajería: por dónde salen las campañas. */
export default function MessagingSection({ store, saved, editing, actions }: StoreSectionProps) {
  const provider = providerMeta(store.provider);

  return (
    <ProfileCard
      title={SECTION_TITLE.mensajeria}
      hint="Por dónde salen las campañas de la tienda."
      action={<CardActions {...actions} />}
      // Un proveedor que no es Infobip ya no existe: las campañas de esa tienda se saltan.
      noteTone="warning"
      note={
        provider.retired
          ? `${provider.label} ya no está en uso: las campañas de esta tienda no salen hasta pasarla a Infobip.`
          : undefined
      }
    >
      <Rows>
        {/* El proveedor no se edita acá. */}
        <InfoRow
          label="Proveedor"
          value={provider.label}
        />
        <DataRow
          editing={editing}
          label="Número que envía"
          help={editing ? 'Vacío = el número global del sistema.' : undefined}
          value={saved.infobipSenderId}
          empty="Número global del sistema"
          mono
          input={
            <TextCell
              name="infobipSenderId"
              mono
              placeholder="Número global"
            />
          }
        />
        <DataRow
          editing={editing}
          label="Código corto para verificación"
          help={editing ? 'Vacío = el del sistema.' : undefined}
          value={saved.infobipShortcode}
          empty="El del sistema"
          mono
          input={
            <TextCell
              name="infobipShortcode"
              mono
              placeholder={SHORT_CODE}
            />
          }
        />
        {/* Prendido: TODAS las campañas de la tienda salen por el short code (scheduler-service). */}
        <DataRow
          editing={editing}
          label={`Campañas por el ${SHORT_CODE}`}
          value={saved.campaignShortCode ? 'Sí' : 'No'}
          input={<SwitchCell name="campaignShortCode" />}
        />
      </Rows>
    </ProfileCard>
  );
}
