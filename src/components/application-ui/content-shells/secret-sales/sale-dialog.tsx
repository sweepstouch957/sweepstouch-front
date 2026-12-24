'use client';

import {
  kitButton,
  PANEL,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { SecretSale } from '@/services/secret-sale.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  type Theme,
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { esES } from '@mui/x-date-pickers/locales';
import { es } from 'date-fns/locale';
import Image from 'next/image';
import { useState } from 'react';
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type UseFormSetValue,
} from 'react-hook-form';
import {
  saleDefaults,
  saleSchema,
  toSalePayload,
  type SaleFormFields,
  type SaleFormValues,
} from './sale-form';

interface Props {
  onClose: () => void;
  /** null = crear */
  editing: SecretSale | null;
  saving: boolean;
  onSubmit: (values: SaleFormValues) => void;
}

type FormControlProps = { control: Control<SaleFormFields> };

// Los textos del calendario (Cancelar, Aceptar, «Elige una fecha») en español.
const pickerTexts = esES.components.MuiLocalizationProvider.defaultProps.localeText;

const labelSx = { fontSize: 13, fontWeight: 700 } as const;
const helpSx = { fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 } as const;

/** El volante: la imagen que ya está puesta y el botón para subir o cambiarla. */
function FlyerField({
  control,
  setValue,
  error,
  onBusy,
}: FormControlProps & {
  setValue: UseFormSetValue<SaleFormFields>;
  error?: string;
  /** Avisa mientras sube, para no dejar guardar a medias. */
  onBusy: (busy: boolean) => void;
}) {
  const flyerImage = useWatch({ control, name: 'flyerImage' });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    onBusy(true);
    try {
      const { url } = await uploadCampaignImage(file, 'secret-sales');
      setValue('flyerImage', url, { shouldValidate: true });
    } catch {
      setUploadError('No se pudo subir el volante. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
      onBusy(false);
    }
  };

  return (
    <Box>
      <Typography sx={labelSx}>Volante de ofertas</Typography>
      <Typography sx={{ ...helpSx, mb: 1 }}>
        Es la imagen que ve la persona después de dejar sus datos.
      </Typography>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        {flyerImage && (
          <Box
            sx={{
              position: 'relative',
              width: 120,
              aspectRatio: '4 / 5',
              flexShrink: 0,
              overflow: 'hidden',
              borderRadius: '12px',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Image
              src={flyerImage}
              alt="Volante que está puesto"
              fill
              sizes="120px"
              style={{ objectFit: 'cover' }}
            />
          </Box>
        )}

        <Button
          component="label"
          startIcon={uploading ? <CircularProgress size={16} /> : undefined}
          disabled={uploading}
          sx={kitButton.outline}
        >
          {uploading ? 'Subiendo…' : flyerImage ? 'Cambiar volante' : 'Subir volante'}
          <input
            hidden
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </Button>
      </Box>

      {error && <Typography sx={{ mt: 1, fontSize: 12.5, color: 'error.main' }}>{error}</Typography>}
      {uploadError && (
        <Alert
          severity="error"
          sx={{ mt: 1, borderRadius: '12px', fontSize: 13 }}
        >
          {uploadError}
        </Alert>
      )}
    </Box>
  );
}

/** Fecha de vencimiento: no deja elegir un día anterior al de inicio. */
function EndDateField({ control }: FormControlProps) {
  const startDate = useWatch({ control, name: 'startDate' });
  return (
    <Controller
      control={control}
      name="endDate"
      render={({ field, fieldState }) => (
        <DatePicker
          label="Vence el"
          value={field.value}
          minDate={startDate}
          onChange={(value) => field.onChange(value)}
          slotProps={{
            textField: {
              fullWidth: true,
              error: !!fieldState.error,
              helperText: fieldState.error?.message ?? 'Después de este día deja de mostrarse sola.',
            },
          }}
        />
      )}
    />
  );
}

/**
 * Crear o editar una venta secreta. Se monta sólo abierto: el formulario
 * (react-hook-form) vive aquí y la pantalla recibe los valores ya armados.
 */
export function SaleDialog({ onClose, editing, saving, onSubmit }: Props) {
  const fullScreen = useMediaQuery((t: Theme) => t.breakpoints.down('sm'));
  const [uploading, setUploading] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SaleFormFields>({
    resolver: zodResolver(saleSchema),
    defaultValues: saleDefaults(editing),
  });
  const { ref: titleRef, ...titleField } = register('title');
  const { ref: descriptionRef, ...descriptionField } = register('description');

  const submit = handleSubmit((values) => onSubmit(toSalePayload(values)));

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={es}
      localeText={pickerTexts}
    >
      <Dialog
        open
        onClose={onClose}
        fullScreen={fullScreen}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          component: 'form',
          onSubmit: submit,
          sx: { borderRadius: fullScreen ? 0 : `${PANEL.radiusCard}px`, backgroundImage: 'none' },
        }}
      >
        <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>
          {editing ? 'Editar venta secreta' : 'Nueva venta secreta'}
        </DialogTitle>

        <DialogContent>
          <Stack
            gap={2.5}
            sx={{ mt: 1 }}
          >
            <TextField
              label="Título"
              fullWidth
              error={!!errors.title}
              helperText={errors.title?.message ?? 'Lo ve la persona antes de abrir el volante.'}
              inputRef={titleRef}
              {...titleField}
            />

            <TextField
              label="Descripción (opcional)"
              fullWidth
              multiline
              minRows={2}
              inputRef={descriptionRef}
              {...descriptionField}
            />

            <FlyerField
              control={control}
              setValue={setValue}
              error={errors.flyerImage?.message}
              onBusy={setUploading}
            />

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              gap={2}
            >
              <Controller
                control={control}
                name="startDate"
                render={({ field, fieldState }) => (
                  <DatePicker
                    label="Empieza el"
                    value={field.value}
                    onChange={(value) => field.onChange(value)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!fieldState.error,
                        helperText: fieldState.error?.message,
                      },
                    }}
                  />
                )}
              />
              <EndDateField control={control} />
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={onClose}
            sx={kitButton.outline}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={saving || uploading}
            sx={kitButton.primary}
          >
            {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear venta secreta'}
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
}
