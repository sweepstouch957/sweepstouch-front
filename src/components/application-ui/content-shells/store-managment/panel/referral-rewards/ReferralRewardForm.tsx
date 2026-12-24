'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import AvatarUploadLogo from '@/components/application-ui/upload/avatar/avatar-upload-logo';
import type { ReferralRewardConfig } from '@/services/sweepstakes.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControlLabel,
  Grid,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, type ReactNode } from 'react';
import {
  Controller,
  useForm,
  useFormState,
  type Control,
  type UseFormRegister,
} from 'react-hook-form';
import {
  MAX_INVITES,
  referralRewardSchema,
  toFormValues,
  type ReferralRewardFormValues,
} from './constants';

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

type TextName = 'title' | 'message' | 'shareMessage' | 'terms';
type NumberName = 'amount' | 'minPurchase' | 'invitesRequired' | 'validDays';
type SwitchName = 'referredBonusCoupon' | 'allowRepeatPhones';
type ImageName = 'image' | 'bannerDesktop' | 'bannerMobile';

interface FieldProps<N> {
  name: N;
  register: UseFormRegister<ReferralRewardFormValues>;
  control: Control<ReferralRewardFormValues>;
  placeholder?: string;
  helperText?: string;
}

/** Texto no controlado: escribir no repinta el formulario. */
function TextInput({ name, register, control, placeholder, helperText, minRows }: FieldProps<TextName> & { minRows?: number }) {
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
      multiline={!!minRows}
      minRows={minRows}
      error={!!error}
      helperText={error || helperText}
    />
  );
}

/**
 * Número no controlado. Se puede borrar y volver a escribir: el valor se valida
 * al guardar en vez de "corregirse" en cada tecla (antes saltaba de vuelta a 5 o 30).
 */
function NumberInput({ name, register, control, helperText, min, max }: FieldProps<NumberName> & { min: number; max?: number }) {
  const { errors } = useFormState({ control, name });
  const { ref, ...field } = register(name, { valueAsNumber: true });
  const error = errors[name]?.message;
  return (
    <TextField
      fullWidth
      size="small"
      type="number"
      sx={fieldSx}
      inputRef={ref}
      {...field}
      inputProps={{ min, max, step: 'any' }}
      error={!!error}
      helperText={error || helperText}
    />
  );
}

function SwitchInput({ name, control, label }: { name: SwitchName; control: Control<ReferralRewardFormValues>; label: (on: boolean) => ReactNode }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel
          control={<Switch checked={field.value}
onChange={(e) => field.onChange(e.target.checked)}
onBlur={field.onBlur} />}
          label={label(field.value)}
        />
      )}
    />
  );
}

function ImageInput({ name, control, label }: { name: ImageName; control: Control<ReferralRewardFormValues>; label: string }) {
  return (
    <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2, p: 1 }}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <AvatarUploadLogo
            label={label}
            initialUrl={field.value.url}
            // Sin archivo = se quitó la imagen: también se borra la guardada.
            onSelect={(file) => field.onChange(file ? { url: field.value.url, file } : { url: '', file: null })}
          />
        )}
      />
    </Box>
  );
}

const Hint = ({ children }: { children: ReactNode }) => (
  <Typography variant="body2"
color="text.secondary"
sx={{ display: 'block', mb: 0.75, fontSize: 12 }}>
    {children}
  </Typography>
);

/** Botón de guardar + aviso de cambios pendientes. Avisa al panel si hay cambios sin guardar. */
function SubmitBar({
  control,
  saving,
  disabled,
  onDirtyChange,
}: {
  control: Control<ReferralRewardFormValues>;
  saving: boolean;
  disabled?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { isDirty } = useFormState({ control });
  useUnsavedChanges(isDirty);
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  return (
    <Stack spacing={0.75}>
      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={saving || disabled}
        sx={{ textTransform: 'none', borderRadius: 1.5, fontWeight: 700, py: 1.5 }}
      >
        {saving ? <CircularProgress size={20}
color="inherit" /> : 'Guardar recompensa'}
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
  config?: ReferralRewardConfig | null;
  /** Guarda y devuelve la recompensa ya guardada; el formulario se pone al día con ella. */
  onSubmit: (values: ReferralRewardFormValues) => Promise<ReferralRewardConfig>;
  saving: boolean;
  disabled?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * Formulario de la recompensa por referidos. Es dueño de su estado
 * (react-hook-form): cuando la configuración se recarga —p. ej. al activar o
 * pausar— sólo se actualizan los campos que el usuario no tocó.
 */
export default function ReferralRewardForm({ config, onSubmit, saving, disabled, onDirtyChange }: Props) {
  const values = useMemo(() => toFormValues(config), [config]);
  const { register, control, handleSubmit, reset } = useForm<ReferralRewardFormValues>({
    resolver: zodResolver(referralRewardSchema),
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
    <Card
      elevation={0}
      component="form"
      onSubmit={submit}
      noValidate
      sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}
    >
      <CardContent sx={{ p: '24px !important' }}>
        <Grid container
spacing={2}>
          <Grid item
xs={12}
sm={6}>
            <Label>Nombre del cupón</Label>
            <TextInput name="title"
register={register}
control={control}
placeholder="$10 OFF" />
          </Grid>
          <Grid item
xs={6}
sm={3}>
            <Label>Descuento ($)</Label>
            <NumberInput name="amount"
register={register}
control={control}
min={0} />
          </Grid>
          <Grid item
xs={6}
sm={3}>
            <Label>Compra mínima ($)</Label>
            <NumberInput name="minPurchase"
register={register}
control={control}
min={0}
helperText="0 = sin mínimo" />
          </Grid>

          <Grid item
xs={12}>
            <Label>Mensaje del MMS al ganar</Label>
            <TextInput
              name="message"
              register={register}
              control={control}
              minRows={3}
              placeholder="¡{name}, lo lograste! Tu primer referido ya se registró en {store} y ganaste {title}. Muestra este código en caja: {code}. Válido en compras de ${minPurchase} o más."
              helperText="Vacío = mensaje por defecto. Admite {name} {store} {title} {code} {amount} {minPurchase} {terms}."
            />
          </Grid>

          <Grid item
xs={12}>
            <Label>Mensaje para compartir (WhatsApp / SMS)</Label>
            <TextInput
              name="shareMessage"
              register={register}
              control={control}
              minRows={2}
              placeholder="Ej.: Te invito a {store}. Regístrate gratis y gana {title}: {link}"
              helperText="Lo que manda el cliente al compartir su link. Vacío = texto por defecto. Admite {name} {store} {title} {minPurchase} {link}."
            />
          </Grid>

          <Grid item
xs={12}
sm={6}>
            <Label>Letra chica</Label>
            <TextInput
              name="terms"
              register={register}
              control={control}
              minRows={2}
              placeholder="Un solo uso. No acumulable con otras promociones."
            />
          </Grid>
          <Grid item
xs={12}
sm={6}>
            <Label>Referido</Label>
            <SwitchInput
              name="referredBonusCoupon"
              control={control}
              label={() => 'El referido también entra con una participación extra'}
            />
          </Grid>

          <Grid item
xs={4}>
            <Label>Amigos por cupón</Label>
            <NumberInput
              name="invitesRequired"
              register={register}
              control={control}
              min={1}
              max={MAX_INVITES}
              helperText={`De 1 a ${MAX_INVITES}`}
            />
          </Grid>
          <Grid item
xs={4}>
            <Label>Vigencia (días)</Label>
            <NumberInput name="validDays"
register={register}
control={control}
min={1} />
          </Grid>
          <Grid item
xs={4}>
            <Label>Números repetidos</Label>
            <SwitchInput
              name="allowRepeatPhones"
              control={control}
              label={(on) => (
                <Typography variant="body2"
sx={{ fontSize: 13 }}>
                  {on ? 'Puede repetir' : 'Nuevos cada ronda'}
                </Typography>
              )}
            />
          </Grid>

          <Grid item
xs={12}>
            <Label>Imagen del cupón (va en el MMS)</Label>
            <ImageInput name="image"
control={control}
label="Subir imagen" />
          </Grid>

          <Grid item
xs={12}>
            <Label>Banner desktop (horizontal)</Label>
            <Hint>Va arriba en registro, gracias y mis referidos (pantalla ancha). Opcional.</Hint>
            <ImageInput name="bannerDesktop"
control={control}
label="Subir banner desktop" />
          </Grid>
          <Grid item
xs={12}>
            <Label>Banner mobile (vertical o cuadrado)</Label>
            <Hint>Para celular. Si falta, se usa el de desktop.</Hint>
            <ImageInput name="bannerMobile"
control={control}
label="Subir banner mobile" />
          </Grid>

          <Grid item
xs={12}>
            <SubmitBar control={control}
saving={saving}
disabled={disabled}
onDirtyChange={onDirtyChange} />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}
