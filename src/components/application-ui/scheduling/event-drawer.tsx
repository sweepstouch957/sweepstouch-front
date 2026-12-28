'use client';

import {
  Eyebrow,
  Field,
  kitButton,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { BUSINESS_TYPE_META, businessTypeMeta } from '@/components/audience/business-types';
import type { RescheduleAppointmentPayload } from '@/services/scheduling.service';
import { Box, Button, Drawer, MenuItem, TextField, Typography, type Theme } from '@mui/material';
import { useState } from 'react';
import { formatTime, formatWeekday, hasPassed } from './agenda-dates';
import { KIND_LABEL, statusMeta, type AgendaItem } from './agenda-model';
import RescheduleForm from './reschedule-form';

const line = (theme: Theme) => `1px solid ${panelDivider(theme)}`;

/** Los mismos rubros que usa el dashboard de audiencia. */
const BUSINESS_TYPE_OPTIONS = Object.entries(BUSINESS_TYPE_META).map(([value, meta]) => ({
  value,
  label: meta.label,
}));

type DetailProps = {
  item: AgendaItem;
  onClose: () => void;
  onReschedule: (data: RescheduleAppointmentPayload) => Promise<unknown>;
  /** Sólo aplica a las solicitudes: en una cita el dato vive en la tienda. */
  onBusinessTypeChange: (businessType: string) => void;
  savingBusinessType: boolean;
};

function BusinessTypeField({
  item,
  onChange,
  saving,
}: {
  item: AgendaItem;
  onChange: (businessType: string) => void;
  saving: boolean;
}) {
  const known = Boolean(item.businessType) && item.businessType !== 'unknown';

  if (item.source !== 'store-request') {
    return (
      <Field
        label="Tipo de negocio"
        span={2}
        value={known ? businessTypeMeta(item.businessType).label : undefined}
      />
    );
  }

  return (
    <Field
      label="Tipo de negocio"
      span={2}
    >
      <TextField
        select
        size="small"
        fullWidth
        value={item.businessType || 'unknown'}
        disabled={saving}
        onChange={(e) => onChange(e.target.value)}
        inputProps={{ 'aria-label': 'Tipo de negocio' }}
        helperText={
          known
            ? 'Se guarda solo al elegirlo.'
            : 'Elige uno y se guarda solo. Si lo dejas así, se adivina por el nombre.'
        }
      >
        {BUSINESS_TYPE_OPTIONS.map((option) => (
          <MenuItem
            key={option.value}
            value={option.value}
          >
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    </Field>
  );
}

function EventDetail({
  item,
  onClose,
  onReschedule,
  onBusinessTypeChange,
  savingBusinessType,
}: DetailProps) {
  const [rescheduling, setRescheduling] = useState(false);
  const status = statusMeta(item.status);
  const canJoin = Boolean(item.link) && !hasPassed(item.date, item.time);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="header"
        sx={{
          px: 2.25,
          py: 1.75,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 1.5,
          borderBottom: line,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <Eyebrow>{KIND_LABEL[item.source]}</Eyebrow>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 17, fontWeight: 700, lineHeight: 1.25, wordBreak: 'break-word' }}
          >
            {item.name || 'Tienda sin nombre'}
          </Typography>
          <Box>
            <StatusPill
              label={status.label}
              tone={status.tone}
            />
          </Box>
        </Box>
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cerrar
        </Button>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {/* Dos columnas fijas: con `FieldGrid` (auto-fit) un panel ancho armaría tres y
            dejaría una celda vacía pintada de gris. */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '1px',
            bgcolor: (theme) => panelDivider(theme),
            borderBottom: line,
          }}
        >
          <Field
            label="Fecha"
            value={formatWeekday(item.date)}
          />
          <Field
            label="Hora"
            value={formatTime(item.time)}
          />
          <Field
            label="Contacto"
            value={item.contact}
          />
          <Field
            label="Teléfono"
            value={item.phone}
          />
          <Field
            label="Correo"
            span={2}
            value={item.email}
          />
          <Field
            label="Ciudad"
            value={[item.city, item.zipCode].filter(Boolean).join(', ')}
          />
          <Field
            label="Mensajes al mes"
            value={item.estimatedVolume}
            empty="Sin calcular"
          />
          <BusinessTypeField
            item={item}
            onChange={onBusinessTypeChange}
            saving={savingBusinessType}
          />
        </Box>

        {rescheduling && (
          <RescheduleForm
            item={item}
            onSubmit={onReschedule}
            onDone={() => setRescheduling(false)}
          />
        )}
      </Box>

      {/* Con el formulario abierto el pie se va: el único botón rosa es el de guardar. */}
      {!rescheduling && (
        <Box
          component="footer"
          sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 1, borderTop: line }}
        >
          {!canJoin && (
            <Typography sx={{ flex: '1 1 100%', fontSize: 12.5, color: 'text.secondary' }}>
              {item.link
                ? 'La cita ya pasó: el enlace de la videollamada ya no se puede usar.'
                : 'Esta cita todavía no tiene enlace de videollamada.'}
            </Typography>
          )}
          <Button
            onClick={() => setRescheduling(true)}
            sx={{ ...kitButton.outline, flex: '1 1 180px' }}
          >
            Cambiar fecha y hora
          </Button>
          {canJoin && (
            <Button
              component="a"
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ ...kitButton.primary, flex: '1 1 180px' }}
            >
              Entrar a la videollamada
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
}

type Props = Omit<DetailProps, 'item'> & {
  open: boolean;
  /** La última cita elegida: se conserva al cerrar para que el panel no salga vacío. */
  item: AgendaItem | null;
};

/** Panel lateral con los detalles de una cita o solicitud. En teléfono ocupa toda la pantalla. */
export default function EventDrawer({ open, item, ...detail }: Props) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={detail.onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 460 } } }}
    >
      {item && (
        <EventDetail
          item={item}
          {...detail}
        />
      )}
    </Drawer>
  );
}
