'use client';

import { copyToClipboard } from '@/utils/ui/store.page';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import { IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { StatusPill } from '../../panel-kit';
import {
  SECTION_TITLE,
  STATUS_META,
  STATUS_REASON_KEY,
  statusMeta,
  type StoreStatus,
} from './constants';
import { CardActions, DataRow, SelectCell, TextCell, type SectionProps } from './form-fields';
import { InfoRow, ProfileCard, Rows } from './profile-card';
import type { ProfileFormValues } from './profile-form';

const STATUS_OPTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_META).map(([value, meta]) => [value, meta.label])
);

/** El motivo vive pegado al estado que lo explica, y escribe en la clave de ese estado. */
function StatusReasonInput() {
  const { control } = useFormContext<ProfileFormValues>();
  const status = useWatch({ control, name: 'status' });
  const reasonKey = STATUS_REASON_KEY[status];
  if (!reasonKey) return null;

  return (
    <InfoRow
      label="Motivo"
      help={`Por qué quedó ${statusMeta(status).label.toLowerCase()}.`}
      wide
    >
      <TextCell
        // Cada estado tiene su propio campo: al cambiar de estado se monta el suyo.
        key={reasonKey}
        name={reasonKey}
        placeholder="Remodelación, deuda pendiente, cierre…"
      />
    </InfoRow>
  );
}

/** El identificador guardado, con su botón de copiar (soporte lo pide a diario). */
function SlugValue({ slug }: { slug: string }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="flex-end"
      gap={0.5}
    >
      <Typography
        sx={{
          fontSize: 13,
          fontWeight: 600,
          fontFamily: 'ui-monospace, Menlo, monospace',
          overflowWrap: 'anywhere',
        }}
      >
        {slug}
      </Typography>
      <Tooltip title="Copiar identificador">
        <IconButton
          size="small"
          aria-label="Copiar identificador"
          onClick={async () => {
            await copyToClipboard(slug);
            toast.success('Identificador copiado');
          }}
          sx={{ color: 'primary.main' }}
        >
          <ContentCopyRounded sx={{ fontSize: 15 }} />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

/**
 * Zona sensible: el estado de la tienda y su identificador en los links. Son los
 * dos datos que, mal cambiados, apagan campañas o rompen enlaces ya impresos.
 */
export default function SensitiveSection({ saved, editing, actions }: SectionProps) {
  const status = statusMeta(saved.status);
  const reasonKey = STATUS_REASON_KEY[saved.status as StoreStatus];
  const savedReason = reasonKey ? saved[reasonKey] : '';

  return (
    <ProfileCard
      title={SECTION_TITLE.zona}
      hint="Cambios que afectan a toda la tienda. El identificador y la cancelación piden confirmación."
      danger
      noteTone="error"
      note="Cambiar el identificador rompe los QR impresos, el kiosko, el linktree y el enlace con las tablets. Pausar o cancelar la tienda detiene sus campañas."
      action={
        <CardActions
          {...actions}
          editLabel="Cambiar"
        />
      }
    >
      <Rows>
        <DataRow
          editing={editing}
          label="Estado"
          input={
            <SelectCell
              name="status"
              options={STATUS_OPTIONS}
            />
          }
        >
          <StatusPill
            label={status.label}
            tone={status.tone}
          />
        </DataRow>
        {editing ? (
          <StatusReasonInput />
        ) : (
          savedReason && (
            <InfoRow
              label="Motivo"
              value={savedReason}
            />
          )
        )}
        <DataRow
          editing={editing}
          label="Identificador en links"
          empty="Sin identificador"
          input={
            <TextCell
              name="slug"
              mono
              placeholder="mi-tienda"
            />
          }
        >
          {saved.slug ? <SlugValue slug={saved.slug} /> : undefined}
        </DataRow>
      </Rows>
    </ProfileCard>
  );
}
