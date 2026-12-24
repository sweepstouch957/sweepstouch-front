'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import AvatarUploadLogo from '@/components/application-ui/upload/avatar/avatar-upload-logo';
import type { WelcomeCouponConfig } from '@/services/sweepstakes.service';
import { zodResolver } from '@hookform/resolvers/zod';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  TextField,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { useEffect, useMemo, type ReactNode } from 'react';
import {
  Controller,
  useForm,
  useFormState,
  type Control,
  type FieldPath,
  type UseFormRegister,
} from 'react-hook-form';
import CouponPreview from './CouponPreview';
import { toFormValues, welcomeCouponSchema, type WelcomeCouponFormValues } from './constants';

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: 2 } };

const Label = ({ children }: { children: ReactNode }) => (
  <Typography
    variant="caption"
    fontWeight={700}
    color="text.secondary"
    sx={{ textTransform: 'uppercase', mb: 0.5, display: 'block' }}
  >
    {children}
  </Typography>
);

type TextFieldName = Exclude<FieldPath<WelcomeCouponFormValues>, 'image' | `image.${string}`>;

/** Campo de texto no controlado: escribir no repinta el formulario. */
function TextInput({
  name,
  register,
  control,
  placeholder,
  helperText,
  multiline,
}: {
  name: TextFieldName;
  register: UseFormRegister<WelcomeCouponFormValues>;
  control: Control<WelcomeCouponFormValues>;
  placeholder?: string;
  helperText?: string;
  multiline?: boolean;
}) {
  const { errors } = useFormState({ control, name });
  const { ref, ...field } = register(name);
  const error = errors[name]?.message;
  return (
    <TextField
      fullWidth
      size="small"
      sx={fieldSx}
      inputRef={ref}
      {...field}
      placeholder={placeholder}
      multiline={multiline}
      rows={multiline ? 2 : undefined}
      error={!!error}
      helperText={error || helperText}
    />
  );
}

function DateInput({ name, control }: { name: 'validFrom' | 'validUntil'; control: Control<WelcomeCouponFormValues> }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <DatePicker
          value={field.value ? dayjs(field.value) : null}
          // Una fecha a medio escribir no es válida todavía: no se guarda hasta que lo sea.
          onChange={(next) => field.onChange(next?.isValid() ? next.toISOString() : '')}
          slotProps={{
            textField: {
              fullWidth: true,
              size: 'small',
              sx: fieldSx,
              onBlur: field.onBlur,
              error: !!fieldState.error,
              helperText: fieldState.error?.message,
            },
          }}
        />
      )}
    />
  );
}

/** Botón de guardar + aviso de cambios pendientes. Avisa al panel si hay cambios sin guardar. */
function SubmitBar({
  control,
  saving,
  disabled,
  background,
  onDirtyChange,
}: {
  control: Control<WelcomeCouponFormValues>;
  saving: boolean;
  disabled?: boolean;
  background: string;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { isDirty } = useFormState({ control });
  useUnsavedChanges(isDirty);
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  return (
    <Stack spacing={0.75}
mt={1}>
      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={saving || disabled}
        sx={{ textTransform: 'none', borderRadius: 1.5, fontWeight: 700, background, py: 1.5 }}
      >
        {saving ? <CircularProgress size={20}
color="inherit" /> : 'Guardar cupón'}
      </Button>
      {isDirty && !saving && (
        <Typography variant="body2"
color="warning.main"
textAlign="center"
sx={{ fontSize: 12.5, fontWeight: 600 }}>
          Tienes cambios sin guardar.
        </Typography>
      )}
    </Stack>
  );
}

interface Props {
  config?: WelcomeCouponConfig | null;
  /** Guarda y devuelve el cupón ya guardado; el formulario se pone al día con él. */
  onSubmit: (values: WelcomeCouponFormValues) => Promise<WelcomeCouponConfig>;
  saving: boolean;
  disabled?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  cardSx: SxProps<Theme>;
  accentGradient: string;
  /** Lo que va debajo de la vista previa (tendencia). */
  aside?: ReactNode;
}

/**
 * Formulario del cupón de bienvenida. Es dueño de su estado (react-hook-form):
 * cuando el cupón se recarga —p. ej. al activar o pausar— sólo se actualizan los
 * campos que el usuario no tocó, así no se pierde lo escrito sin guardar.
 */
export default function WelcomeCouponForm({
  config,
  onSubmit,
  saving,
  disabled,
  onDirtyChange,
  cardSx,
  accentGradient,
  aside,
}: Props) {
  const values = useMemo(() => toFormValues(config), [config]);
  const { register, control, handleSubmit, reset } = useForm<WelcomeCouponFormValues>({
    resolver: zodResolver(welcomeCouponSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const submit = handleSubmit(async (formValues) => {
    try {
      reset(toFormValues(await onSubmit(formValues)));
    } catch {
      // El aviso del fallo lo da la mutation; el formulario conserva lo escrito.
    }
  });

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}
adapterLocale="es">
      <Grid container
spacing={2.5}>
        <Grid item
xs={12}
lg={8}>
          <Card elevation={0}
sx={cardSx}
component="form"
onSubmit={submit}
noValidate>
            <CardContent sx={{ p: '24px !important' }}>
              <Stack direction="row"
alignItems="center"
spacing={1}
mb={3}>
                <AutoAwesomeIcon color="primary"
sx={{ fontSize: 20 }} />
                <Typography variant="subtitle1"
fontWeight={800}>
                  Configuración del cupón
                </Typography>
              </Stack>

              <Grid container
spacing={2}>
                <Grid item
xs={12}
sm={8}>
                  <Label>Título del cupón</Label>
                  <TextInput name="title"
register={register}
control={control}
placeholder="Ej. DESCUENTO DE BIENVENIDA" />
                </Grid>
                <Grid item
xs={12}
sm={4}>
                  <Label>Descuento</Label>
                  <TextInput
                    name="discountPercentage"
                    register={register}
                    control={control}
                    placeholder="Ej. 10%"
                    helperText="Se muestra tal cual, seguido de OFF."
                  />
                </Grid>

                <Grid item
xs={12}>
                  <Label>Mensaje (texto)</Label>
                  <TextInput
                    name="welcomeMessage"
                    register={register}
                    control={control}
                    placeholder="¡Hola! Gracias por registrarte..."
                    multiline
                  />
                </Grid>

                <Grid item
xs={12}
sm={6}>
                  <Label>Válido desde</Label>
                  <DateInput name="validFrom"
control={control} />
                </Grid>
                <Grid item
xs={12}
sm={6}>
                  <Label>Válido hasta</Label>
                  <DateInput name="validUntil"
control={control} />
                </Grid>

                <Grid item
xs={12}
sm={6}>
                  <Label>Compra mínima</Label>
                  <TextInput name="minPurchaseAmount"
register={register}
control={control}
placeholder="Ej. $80 o más" />
                </Grid>
                <Grid item
xs={12}
sm={6}>
                  <Label>Términos (cortos)</Label>
                  <TextInput name="terms"
register={register}
control={control}
placeholder="Ej. Un solo uso." />
                </Grid>

                <Grid item
xs={12}>
                  <Label>Imagen del cupón</Label>
                  <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2, p: 1 }}>
                    <Controller
                      name="image"
                      control={control}
                      render={({ field }) => (
                        <AvatarUploadLogo
                          label="Subir imagen"
                          initialUrl={field.value.url}
                          // Sin archivo = se quitó la imagen: también se borra la guardada.
                          onSelect={(file) => field.onChange(file ? { url: field.value.url, file } : { url: '', file: null })}
                        />
                      )}
                    />
                  </Box>
                </Grid>

                <Grid item
xs={12}>
                  <SubmitBar
                    control={control}
                    saving={saving}
                    disabled={disabled}
                    background={accentGradient}
                    onDirtyChange={onDirtyChange}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item
xs={12}
lg={4}>
          <Stack spacing={2.5}>
            <Card elevation={0}
sx={cardSx}>
              <CardContent sx={{ p: '20px !important', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <Typography variant="caption"
fontWeight={800}
color="text.secondary"
sx={{ alignSelf: 'flex-start', mb: 2 }}>
                  VISTA PREVIA
                </Typography>
                <CouponPreview control={control} />
              </CardContent>
            </Card>
            {aside}
          </Stack>
        </Grid>
      </Grid>
    </LocalizationProvider>
  );
}
