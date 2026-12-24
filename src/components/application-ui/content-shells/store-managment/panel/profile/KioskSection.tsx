'use client';

import { copyToClipboard } from '@/utils/ui/store.page';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import DevicesRounded from '@mui/icons-material/DevicesRounded';
import EventNoteRounded from '@mui/icons-material/EventNoteRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import TabletAndroidRounded from '@mui/icons-material/TabletAndroidRounded';
import {
  alpha,
  Button,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format } from 'date-fns';
import esLocale from 'date-fns/locale/es';
import { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { kioskUrl as buildKioskUrl } from 'src/utils/sweepstouch-urls';
import { Field, FieldGrid, PanelCard, panelDivider, SectionHeader, StatusPill } from '../../panel-kit';
import { KIOSK_STATUS } from './constants';
import { calendarDateLabel, toCalendarDate } from './dates';
import type { SectionProps } from './form-fields';
import type { ProfileFormValues } from './profile-form';

const isInstalledLike = (status?: string | null) =>
  status === 'instalada' || status === 'desinstalada';

function KioskInputs() {
  const { control, register, setValue } = useFormContext<ProfileFormValues>();
  const status = useWatch({ control, name: 'kioskTabletStatus' });
  const { ref: quantityRef, ...quantityField } = register('kioskTabletQuantity');

  return (
    <Stack
      spacing={1.75}
      sx={{ px: 2.25, py: 2 }}
    >
      <Controller
        name="kioskTabletStatus"
        control={control}
        render={({ field: { ref, onChange, ...field } }) => (
          <TextField
            select
            fullWidth
            size="small"
            label="Estado de la tablet"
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
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <DevicesRounded
                    fontSize="small"
                    color="disabled"
                  />
                </InputAdornment>
              ),
            }}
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

      {isInstalledLike(status) && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
        >
          <LocalizationProvider
            dateAdapter={AdapterDateFns}
            adapterLocale={esLocale}
          >
            <Controller
              name="kioskTabletDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  label="Fecha de instalación"
                  value={toCalendarDate(field.value)}
                  onChange={(date: Date | null) =>
                    field.onChange(
                      date && !Number.isNaN(date.getTime()) ? format(date, 'yyyy-MM-dd') : ''
                    )
                  }
                  slotProps={{
                    textField: {
                      size: 'small',
                      fullWidth: true,
                      InputProps: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <EventNoteRounded
                              fontSize="small"
                              color="disabled"
                            />
                          </InputAdornment>
                        ),
                      },
                    },
                  }}
                />
              )}
            />
          </LocalizationProvider>

          <TextField
            size="small"
            fullWidth
            label="Cantidad de tablets"
            type="number"
            inputProps={{ min: 0 }}
            inputRef={quantityRef}
            {...quantityField}
            // No controlado: la etiqueta no se entera del valor, así que va siempre arriba.
            InputLabelProps={{ shrink: true }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <TabletAndroidRounded
                    fontSize="small"
                    color="disabled"
                  />
                </InputAdornment>
              ),
            }}
          />
        </Stack>
      )}
    </Stack>
  );
}

/** URL del kiosko: se copia y se abre en los dos modos, es la razón de ser de la tarjeta. */
function KioskUrlBlock({ url }: { url: string }) {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyToClipboard(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Stack
      spacing={1.25}
      sx={{ px: 2.25, py: 1.75, borderTop: `1px solid ${panelDivider(theme)}` }}
    >
      <Typography sx={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, color: 'text.disabled' }}>
        URL DEL KIOSKO
      </Typography>

      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{
          height: 35,
          px: 1.4,
          borderRadius: '10px',
          bgcolor: alpha(theme.palette.text.primary, 0.05),
        }}
      >
        <Typography
          sx={{
            flex: 1,
            minWidth: 0,
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 12,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: url ? 'text.primary' : 'text.disabled',
          }}
          title={url}
        >
          {url || 'La tienda no tiene slug: todavía no hay URL'}
        </Typography>
        <Tooltip title={copied ? '¡Copiado!' : 'Copiar URL'}>
          <span>
            <IconButton
              size="small"
              aria-label="Copiar URL del kiosko"
              onClick={handleCopy}
              disabled={!url}
              sx={{ color: copied ? 'success.main' : 'primary.main', flexShrink: 0 }}
            >
              {copied ? (
                <CheckCircleOutlineRounded sx={{ fontSize: 16 }} />
              ) : (
                <ContentCopyRounded sx={{ fontSize: 16 }} />
              )}
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      <Typography sx={{ fontSize: 11.5, color: 'text.secondary', lineHeight: 1.5 }}>
        Abre esta URL en la tablet de piso para registrar clientes.
      </Typography>

      <Button
        variant="contained"
        disableElevation
        // Sin slug no hay URL: abrirla dejaba una pestaña en blanco.
        disabled={!url}
        startIcon={<OpenInNewRounded sx={{ fontSize: 17 }} />}
        onClick={() => window.open(url, '_blank', 'noopener')}
        sx={{
          height: 35,
          borderRadius: '10px',
          textTransform: 'none',
          fontWeight: 700,
          fontSize: 12.5,
        }}
      >
        Abrir kiosko
      </Button>
    </Stack>
  );
}

/** Tablet / Kiosko: el estado declarado de la instalación y la URL que carga la tablet. */
export default function KioskSection({ saved, editing, action }: SectionProps) {
  const status = KIOSK_STATUS[saved.kioskTabletStatus] ?? KIOSK_STATUS.sin_instalar;

  return (
    <PanelCard>
      <SectionHeader
        icon={<TabletAndroidRounded sx={{ fontSize: 18, color: 'success.main' }} />}
        title="Tablet / Kiosko"
        hint={
          <StatusPill
            label={status.label}
            tone={status.tone}
          />
        }
        action={action}
      />

      {editing ? (
        <KioskInputs />
      ) : (
        isInstalledLike(saved.kioskTabletStatus) && (
          <FieldGrid min={140}>
            <Field
              label="Instalada el"
              value={saved.kioskTabletDate ? calendarDateLabel(saved.kioskTabletDate) : ''}
              empty="Sin fecha"
            />
            {/* Dato que se escribe a mano. El conteo real de tablets (Kiosk Manager)
                es el del resumen de arriba y el de "Tablets y equipos". */}
            <Field
              label="Tablets declaradas"
              value={saved.kioskTabletQuantity}
              empty="Sin contar"
            />
          </FieldGrid>
        )
      )}

      <KioskUrlBlock url={buildKioskUrl(saved.slug)} />
    </PanelCard>
  );
}
