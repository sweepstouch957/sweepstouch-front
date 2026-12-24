'use client';

import { SHORT_CODE } from '@/services/store.service';
import SensorsRounded from '@mui/icons-material/SensorsRounded';
import { Switch } from '@mui/material';
import { useController } from 'react-hook-form';
import { FieldGrid, PanelCard, SectionHeader } from '../../panel-kit';
import { providerMeta } from './constants';
import { DataField, TextCell, type StoreSectionProps } from './form-fields';
import type { ProfileFormValues } from './profile-form';

function ShortCodeSwitch() {
  const { field } = useController<ProfileFormValues, 'campaignShortCode'>({
    name: 'campaignShortCode',
  });
  return (
    <Switch
      size="small"
      checked={Boolean(field.value)}
      onChange={(_, checked) => field.onChange(checked)}
      onBlur={field.onBlur}
      inputRef={field.ref}
      inputProps={{ 'aria-label': `Campañas por short code ${SHORT_CODE}` }}
    />
  );
}

/** Mensajería: por dónde salen las campañas. */
export default function MessagingSection({ store, saved, editing, action }: StoreSectionProps) {
  const provider = providerMeta(store.provider);

  return (
    <PanelCard>
      <SectionHeader
        icon={<SensorsRounded sx={{ fontSize: 18, color: 'info.main' }} />}
        title="Mensajería"
        hint="Por dónde salen las campañas"
        action={action}
      />
      <FieldGrid min={150}>
        {/* El proveedor no se edita acá. Uno que no es Infobip ya no existe: el
            scheduler salta las campañas de esa tienda, y eso se dice. */}
        <DataField
          editing={false}
          label="Proveedor"
          value={
            provider.retired
              ? `${provider.label} · retirado: las campañas de esta tienda no salen`
              : provider.label
          }
          input={null}
        />
        <DataField
          editing={editing}
          label="Remitente"
          value={saved.infobipSenderId}
          empty="Número global del sistema"
          mono
          input={
            <TextCell
              name="infobipSenderId"
              mono
              placeholder="Vacío = número global"
            />
          }
        />
        <DataField
          editing={editing}
          label="Shortcode OTP"
          value={saved.infobipShortcode}
          empty="Default del sistema"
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
        <DataField
          editing={editing}
          label="Campañas por short code"
          value={
            saved.campaignShortCode
              ? `Sí · salen por ${SHORT_CODE}`
              : 'No · salen por el remitente'
          }
          input={<ShortCodeSwitch />}
        />
      </FieldGrid>
    </PanelCard>
  );
}
