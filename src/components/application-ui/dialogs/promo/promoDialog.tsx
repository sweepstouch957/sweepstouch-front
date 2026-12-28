'use client';

import { PROMO_TYPES } from '@/components/application-ui/tables/promos/constants';
import { useAdsT } from '@/components/application-ui/tables/promos/use-ads-t';
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import type { Promo } from '@/services/promo.service';
import type { Store } from '@/services/store.service';
import type { Sweepstakes } from '@/services/sweepstakes.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { endOfDay, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { useMemo, useState } from 'react';
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type UseFormSetValue,
} from 'react-hook-form';
import toast from 'react-hot-toast';
import PromoMediaUpload from '../../upload/promo-media-upload';
import { buildPromoSchema, promoDefaults, type PromoFormValues } from './promo-form';

interface CreateOrEditPromoModalProps {
  onClose: () => void;
  /** Guarda el anuncio. El diálogo no conoce el backend: sólo entrega los valores. */
  onSubmit: (values: PromoFormValues) => Promise<unknown>;
  saving: boolean;
  sweepstakes: Sweepstakes[];
  loadingSweepstakes?: boolean;
  storeId?: string;
  /** Anuncio a editar; sin él, se crea uno nuevo. */
  promo?: Promo;
}

type FormControlProps = { control: Control<PromoFormValues> };

/** Aviso de alcance al editar un anuncio genérico. */
function GenericEditNotice({
  control,
  storeId,
  sweepstakes,
}: FormControlProps & { storeId?: string; sweepstakes: Sweepstakes[] }) {
  const [category, sweepstakeId] = useWatch({ control, name: ['category', 'sweepstakeId'] });
  if (category !== 'generic') return null;
  const name = sweepstakes.find((s) => s.id === sweepstakeId)?.name;
  return (
    <Alert severity={storeId ? 'info' : 'warning'}>
      {storeId
        ? 'Anuncio genérico de un sorteo: aquí sólo cambias el de esta tienda.'
        : `Anuncio genérico: el cambio se aplica a todas las tiendas del sorteo${name ? ` «${name}»` : ''}, en tablet, app y kiosco.`}
    </Alert>
  );
}

/** A quién va un anuncio creado desde el listado general: un sorteo o una tienda. */
function TargetFields({
  control,
  setValue,
  isEdit,
  sweepstakes,
  loadingSweepstakes,
}: FormControlProps & {
  setValue: UseFormSetValue<PromoFormValues>;
  isEdit: boolean;
  sweepstakes: Sweepstakes[];
  loadingSweepstakes?: boolean;
}) {
  const category = useWatch({ control, name: 'category' });
  const [storeTerm, setStoreTerm] = useState('');
  const storeSearch = useStoreSearch(storeTerm, { status: 'active' });

  return (
    <>
      {!isEdit && (
        <Controller
          name="category"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={
                <Switch
                  checked={field.value === 'generic'}
                  onChange={(e) => field.onChange(e.target.checked ? 'generic' : 'custom')}
                  color="primary"
                />
              }
              label={
                <Typography>
                  {field.value === 'generic'
                    ? 'Anuncio genérico (por sorteo)'
                    : 'Anuncio personalizado (por tienda)'}
                </Typography>
              }
            />
          )}
        />
      )}

      {category === 'generic' && (
        <Controller
          name="sweepstakeId"
          control={control}
          render={({ field, fieldState }) => (
            <FormControl fullWidth
disabled={loadingSweepstakes}
error={!!fieldState.error}>
              <InputLabel id="sweepstake-label">Sorteo</InputLabel>
              <Select
                labelId="sweepstake-label"
                label="Sorteo"
                value={field.value}
                onBlur={field.onBlur}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  // El anuncio genérico dura lo que dura el sorteo.
                  const selected = sweepstakes.find((s) => s.id === e.target.value);
                  if (selected) {
                    setValue('startDate', new Date(selected.startDate), { shouldDirty: true });
                    setValue('endDate', new Date(selected.endDate), { shouldDirty: true });
                  }
                }}
              >
                {loadingSweepstakes ? (
                  <MenuItem disabled>Cargando sorteos...</MenuItem>
                ) : (
                  sweepstakes.map((s) => (
                    <MenuItem key={s.id}
value={s.id}>
                      {s.name}
                    </MenuItem>
                  ))
                )}
              </Select>
              {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
            </FormControl>
          )}
        />
      )}

      {!isEdit && category === 'custom' && (
        <Controller
          name="storeId"
          control={control}
          render={({ field, fieldState }) => (
            <Autocomplete<Store>
              options={storeSearch.options}
              loading={storeSearch.loading}
              filterOptions={(x) => x}
              getOptionLabel={(o) => o.name || ''}
              isOptionEqualToValue={(a, b) => (a._id || a.id) === (b._id || b.id)}
              onInputChange={(_, v) => setStoreTerm(v)}
              onChange={(_, v) => field.onChange(v?._id || v?.id || '')}
              onBlur={field.onBlur}
              noOptionsText={storeTerm.trim().length < 2 ? 'Escribe el nombre de la tienda' : 'Sin resultados'}
              loadingText="Buscando…"
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Tienda"
                  placeholder="Escribe el nombre de la tienda"
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          )}
        />
      )}
    </>
  );
}

function DateField({
  control,
  name,
  label,
  normalize,
}: FormControlProps & {
  name: 'startDate' | 'endDate';
  label: string;
  /** Lleva la fecha elegida al borde del día: inicio a las 00:00, fin a las 23:59. */
  normalize: (date: Date) => Date;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <DatePicker
          label={label}
          value={field.value}
          onChange={(date) =>
            field.onChange(date && !Number.isNaN(date.getTime()) ? normalize(date) : date)
          }
          slotProps={{
            textField: {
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

/**
 * Crear o editar un anuncio. Se monta al abrir (`{open && <… />}`): los valores
 * iniciales se calculan una vez y el formulario (react-hook-form) vive aquí.
 */
export function CreateOrEditPromoModal({
  onClose,
  onSubmit,
  saving,
  sweepstakes,
  loadingSweepstakes,
  storeId,
  promo,
}: CreateOrEditPromoModalProps) {
  const theme = useTheme();
  const t = useAdsT();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const isEdit = Boolean(promo);
  const [uploading, setUploading] = useState(false);
  const busy = saving || uploading;

  const schema = useMemo(() => buildPromoSchema({ pickTarget: !storeId && !isEdit }), [storeId, isEdit]);
  const { register, control, handleSubmit, setValue, formState } = useForm<PromoFormValues>({
    resolver: zodResolver(schema),
    defaultValues: promoDefaults(promo, storeId),
  });
  const { ref: titleRef, ...titleField } = register('title');
  const { ref: linkRef, ...linkField } = register('link');

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // El aviso del fallo lo da la mutation; el diálogo queda abierto para reintentar.
    }
  });

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}
adapterLocale={es}>
      <Dialog
        open
        onClose={busy ? undefined : onClose}
        fullScreen={fullScreen}
        maxWidth="sm"
        fullWidth
        PaperProps={{ component: 'form', onSubmit: submit, sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle>
          <Typography component="span"
display="block"
fontWeight={700}
fontSize={22}
mb={1}>
            {isEdit ? 'Editar anuncio' : 'Nuevo anuncio'}
          </Typography>
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2}
mt={1}>
            {isEdit && <GenericEditNotice control={control}
storeId={storeId}
sweepstakes={sweepstakes} />}

            <TextField label="Título"
fullWidth
variant="outlined"
inputRef={titleRef}
{...titleField} />

            {!storeId && (
              <TargetFields
                control={control}
                setValue={setValue}
                isEdit={isEdit}
                sweepstakes={sweepstakes}
                loadingSweepstakes={loadingSweepstakes}
              />
            )}

            <TextField label="Enlace (opcional)"
fullWidth
variant="outlined"
inputRef={linkRef}
{...linkField} />

            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel id="type-label">Tipo</InputLabel>
                  <Select labelId="type-label"
label="Tipo"
{...field}>
                    {PROMO_TYPES.map((o) => (
                      <MenuItem key={o.value}
value={o.value}>
                        {t(o.label)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            {/* Imagen o video (hasta 200 MB): el video sube directo a Cloudinary. */}
            <Controller
              name="imageMobile"
              control={control}
              render={({ field, fieldState }) => (
                <div>
                  <PromoMediaUpload
                    value={field.value}
                    onChange={field.onChange}
                    onBusy={setUploading}
                    onError={(message) => toast.error(message)}
                  />
                  {fieldState.error && <FormHelperText error>{fieldState.error.message}</FormHelperText>}
                </div>
              )}
            />

            <DateField control={control}
name="startDate"
label="Fecha de inicio"
normalize={startOfDay} />
            <DateField control={control}
name="endDate"
label="Fecha de fin"
normalize={endOfDay} />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}
color="inherit"
disabled={busy}>
            Cancelar
          </Button>
          <Button type="submit"
variant="contained"
disabled={busy || formState.isSubmitting}>
            {busy ? (isEdit ? 'Actualizando...' : 'Guardando...') : isEdit ? 'Actualizar' : 'Crear'}
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
}
