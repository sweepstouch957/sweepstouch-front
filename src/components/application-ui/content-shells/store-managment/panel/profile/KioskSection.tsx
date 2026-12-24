'use client';

import { copyToClipboard } from '@/utils/ui/store.page';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import { IconButton, MenuItem, Stack, TextField, Tooltip } from '@mui/material';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { kioskUrl as buildKioskUrl } from 'src/utils/sweepstouch-urls';
import { StatusPill } from '../../panel-kit';
import { KIOSK_STATUS, SECTION_TITLE } from './constants';
import { calendarDateLabel } from './dates';
import { CardActions, TextCell, type SectionProps } from './form-fields';
import { InfoRow, ProfileCard, RowLink, Rows } from './profile-card';
import type { ProfileFormValues } from './profile-form';

const isInstalledLike = (status?: string | null) =>
  status === 'instalada' || status === 'desinstalada';

function KioskInputs() {
  const { control, setValue } = useFormContext<ProfileFormValues>();
  const status = useWatch({ control, name: 'kioskTabletStatus' });

  return (
    <>
      <InfoRow
        label="Estado de la tablet"
        wide
      >
        <Controller
          name="kioskTabletStatus"
          control={control}
          render={({ field: { ref, onChange, ...field } }) => (
            <TextField
              select
              fullWidth
              size="small"
              inputRef={ref}
              {...field}
              onChange={(event) => {
                onChange(event.target.value);
                // Sin instalar no lleva fecha ni cantidad.
                if (event.target.value === 'sin_instalar') {
                  setValue('kioskTabletDate', '', { shouldDirty: true });
                  setValue('kioskTabletQuantity', '', { shouldDirty: true });
                }
              }}
              inputProps={{ 'aria-label': 'Estado de la tablet' }}
              InputProps={{ sx: { fontSize: 13.5 } }}
            >
              {Object.entries(KIOSK_STATUS).map(([value, meta]) => (
                <MenuItem
                  key={value}
                  value={value}
                >
                  {meta.label}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
      </InfoRow>

      {isInstalledLike(status) && (
        <>
          <InfoRow
            label="Fecha de instalación"
            wide
          >
            <TextCell
              name="kioskTabletDate"
              type="date"
              showCalendarIcon
            />
          </InfoRow>
          <InfoRow
            label="Cantidad de tablets"
            help="Se anota a mano: no cambia el conteo real."
            wide
          >
            <TextCell
              name="kioskTabletQuantity"
              type="number"
              min={0}
            />
          </InfoRow>
        </>
      )}
    </>
  );
}

/** El link que carga la tablet: se abre y se copia en los dos modos. */
function KioskLink({ url }: { url: string }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="flex-end"
      gap={0.5}
    >
      <RowLink href={url} />
      <Tooltip title="Copiar link del kiosko">
        <IconButton
          size="small"
          aria-label="Copiar link del kiosko"
          onClick={async () => {
            await copyToClipboard(url);
            toast.success('Link del kiosko copiado');
          }}
          sx={{ color: 'primary.main', flexShrink: 0 }}
        >
          <ContentCopyRounded sx={{ fontSize: 15 }} />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

/** Tablet del kiosko: el estado declarado de la instalación y el link que carga la tablet. */
export default function KioskSection({ saved, editing, actions }: SectionProps) {
  const status = KIOSK_STATUS[saved.kioskTabletStatus] ?? KIOSK_STATUS.sin_instalar;
  const url = buildKioskUrl(saved.slug);

  return (
    <ProfileCard
      title={SECTION_TITLE.kiosko}
      hint="La tablet de piso donde se registran los clientes."
      action={<CardActions {...actions} />}
    >
      <Rows>
        {editing ? (
          <KioskInputs />
        ) : (
          <>
            <InfoRow label="Estado de la tablet">
              <StatusPill
                label={status.label}
                tone={status.tone}
              />
            </InfoRow>
            {isInstalledLike(saved.kioskTabletStatus) && (
              <>
                <InfoRow
                  label="Instalada el"
                  value={saved.kioskTabletDate ? calendarDateLabel(saved.kioskTabletDate) : ''}
                  empty="Sin fecha"
                />
                {/* Dato que se escribe a mano. El conteo real de tablets (Kiosk Manager)
                    es el del resumen y el de "Tablets y equipos". */}
                <InfoRow
                  label="Tablets declaradas"
                  value={saved.kioskTabletQuantity}
                  empty="Sin contar"
                />
              </>
            )}
          </>
        )}
        <InfoRow
          label="Link del kiosko"
          help="Se abre en la tablet de piso."
          empty="La tienda no tiene identificador: todavía no hay link"
        >
          {url ? <KioskLink url={url} /> : undefined}
        </InfoRow>
      </Rows>
    </ProfileCard>
  );
}
