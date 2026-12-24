'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import {
  PanelCard,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { updateStorePatch } from '@/services/store.service';
import PriceChangeRoundedIcon from '@mui/icons-material/PriceChangeRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';

/** Lo que cobra el código cuando la tienda no tiene trato propio. */
export const STANDARD_RATES = { SMS: 0.019, MMS: 0.0585 };

export type StorePricing = {
  smsPrice?: number | null;
  mmsPrice?: number | null;
  flatRateThreshold?: number | null;
  flatRateAmount?: number | null;
  flatRateMode?: 'tiered' | 'replace';
  notes?: string;
};

type Props = { storeId: string; pricing?: StorePricing | null };

type FormValues = {
  sms: string;
  mms: string;
  threshold: string;
  flat: string;
  mode: 'tiered' | 'replace';
  notes: string;
};

const STANDARD_FORM: FormValues = {
  sms: '',
  mms: '',
  threshold: '',
  flat: '',
  mode: 'tiered',
  notes: '',
};

/**
 * '' → null, para que el backend vuelva a la tarifa estándar. Lo que no es un
 * número devuelve NaN y bloquea el guardado: antes "0,05" se guardaba como vacío
 * y la tienda volvía a la tarifa estándar sin avisar.
 * `decimalComma` sólo en precios ("0,05"); en audiencia/monto una coma es de miles.
 */
const toNum = (v: string, decimalComma = false) => {
  const t = decimalComma ? v.trim().replace(',', '.') : v.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};
const bad = (v: string, decimalComma = false) => Number.isNaN(toNum(v, decimalComma));

const toText = (v: number | null | undefined) =>
  v == null || !Number.isFinite(Number(v)) ? '' : String(v);

const toForm = (pricing?: StorePricing | null): FormValues => ({
  sms: toText(pricing?.smsPrice),
  mms: toText(pricing?.mmsPrice),
  threshold: toText(pricing?.flatRateThreshold),
  flat: toText(pricing?.flatRateAmount),
  mode: pricing?.flatRateMode === 'replace' ? 'replace' : 'tiered',
  notes: pricing?.notes ?? '',
});

function useSaveStorePricing(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: FormValues) =>
      updateStorePatch(storeId, {
        pricing: {
          smsPrice: toNum(v.sms, true),
          mmsPrice: toNum(v.mms, true),
          flatRateThreshold: toNum(v.threshold),
          flatRateAmount: toNum(v.flat),
          flatRateMode: v.mode,
          notes: v.notes.trim(),
        },
      } as any),
    onSuccess: () => {
      toast.success('Tarifas guardadas');
      return qc.invalidateQueries({ queryKey: ['store'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudieron guardar las tarifas.'),
  });
}

/**
 * Tarifas negociadas de la tienda.
 *
 * Existe porque el precio no es uno solo: en QuickBooks ya hay tiendas
 * facturadas a $0.05 el MMS en vez de $0.0585, y una que se cobra a tarifa
 * plana cuando la campaña pasa cierto tamaño. Hasta ahora el sistema calculaba
 * todo con la tarifa estándar y esa diferencia salía como descuadre.
 */
export function StorePricingCard({ storeId, pricing }: Props) {
  const save = useSaveStorePricing(storeId);
  // `values`: el formulario sigue a lo guardado; al refrescar la tienda deja de estar "sucio".
  const saved = useMemo(() => toForm(pricing), [pricing]);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ values: saved, mode: 'onChange' });
  useUnsavedChanges(isDirty);

  const [sms, mms, threshold, flat, mode] = useWatch({
    control,
    name: ['sms', 'mms', 'threshold', 'flat', 'mode'],
  });

  // Un umbral sin importe (o al revés) no aplica nunca: mejor decirlo que
  // dejar a alguien esperando una tarifa plana que no va a pasar.
  const halfFlat = Boolean(toNum(threshold)) !== Boolean(toNum(flat));
  const hasCustom = [sms, mms, threshold, flat].some((v) => v.trim() !== '');
  const invalid = Object.keys(errors).length > 0;

  const price = (name: 'sms' | 'mms', example: string) => {
    const { ref, ...field } = register(name, { validate: (v) => !bad(v, true) || `Sólo números, ej. ${example}` });
    return { inputRef: ref, ...field };
  };
  const whole = (name: 'threshold' | 'flat', example: string) => {
    const { ref, ...field } = register(name, {
      validate: (v) => !bad(v) || `Sólo números, sin comas: ${example}`,
    });
    return { inputRef: ref, ...field };
  };
  const { ref: notesRef, ...notesField } = register('notes');

  return (
    <PanelCard sx={{ mb: 2 }}>
      <SectionHeader
        icon={<PriceChangeRoundedIcon />}
        title="Tarifas de esta tienda"
        hint="Vacío = se cobra la tarifa estándar"
        action={
          hasCustom ? (
            <Chip size="small"
color="warning"
variant="outlined"
label="Tarifa negociada" />
          ) : (
            <Chip size="small"
variant="outlined"
label="Estándar" />
          )
        }
      />

      <Box
        component="form"
        // Lo guardado pasa a ser la base: el aviso de "cambios sin guardar" se apaga.
        onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: () => reset(v) }))}
        noValidate
        sx={{ px: 2.25, pb: 2.25 }}
      >
        <Typography variant="body2"
color="text.secondary"
sx={{ mb: 2 }}>
          Estos valores mandan sobre los del código al calcular el costo de cada campaña. Deja un
          campo vacío para volver a la tarifa estándar.
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }}
gap={1.5}
sx={{ mb: 2 }}>
          <TextField
            label="Precio por SMS"
            {...price('sms', '0.019')}
            placeholder={String(STANDARD_RATES.SMS)}
            error={Boolean(errors.sms)}
            helperText={errors.sms?.message ?? `Estándar $${STANDARD_RATES.SMS}`}
            size="small"
            fullWidth
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
          />
          <TextField
            label="Precio por MMS"
            {...price('mms', '0.05')}
            placeholder={String(STANDARD_RATES.MMS)}
            error={Boolean(errors.mms)}
            helperText={errors.mms?.message ?? `Estándar $${STANDARD_RATES.MMS}`}
            size="small"
            fullWidth
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
          />
        </Stack>

        <Divider sx={{ mb: 2 }} />

        <Typography variant="subtitle2"
fontWeight={700}
sx={{ mb: 0.5 }}>
          Tarifa plana por campaña grande
        </Typography>
        <Typography variant="body2"
color="text.secondary"
sx={{ mb: 1.5 }}>
          Pasando esa audiencia la campaña deja de cobrarse solo por mensaje. Los dos campos
          tienen que estar puestos para que aplique.
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }}
gap={1.5}>
          <TextField
            label="Desde audiencia"
            {...whole('threshold', '15000')}
            placeholder="15000"
            error={Boolean(errors.threshold)}
            helperText={errors.threshold?.message}
            size="small"
            fullWidth
          />
          <TextField
            label="Se cobra"
            {...whole('flat', '750')}
            placeholder="750"
            error={Boolean(errors.flat)}
            helperText={errors.flat?.message}
            size="small"
            fullWidth
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
          />
        </Stack>

        <Controller
          name="mode"
          control={control}
          render={({ field }) => (
            <TextField
              label="Cómo se cobra al pasar el umbral"
              select
              {...field}
              size="small"
              fullWidth
              sx={{ mt: 1.5 }}
              helperText={
                mode === 'tiered'
                  ? `Ej: ${threshold || '15000'} destinatarios cuestan $${flat || '750'}, y de ahí en adelante se suma por mensaje. Así factura QuickBooks hoy.`
                  : 'La campaña entera cuesta el monto fijo, sin importar cuánto más grande sea.'
              }
            >
              <MenuItem value="tiered">Bloque base + el excedente por mensaje</MenuItem>
              <MenuItem value="replace">Solo el monto fijo</MenuItem>
            </TextField>
          )}
        />

        {halfFlat && (
          <Alert severity="warning"
sx={{ mt: 1.5 }}>
            Falta uno de los dos: sin audiencia mínima y monto, la tarifa plana no se aplica.
          </Alert>
        )}

        <TextField
          label="Nota del acuerdo"
          inputRef={notesRef}
          {...notesField}
          placeholder="Quién lo negoció y desde cuándo"
          size="small"
          fullWidth
          sx={{ mt: 2 }}
        />

        {isDirty && (
          <Alert severity="warning"
sx={{ mt: 2 }}>
            Hay cambios sin guardar. No se aplican hasta que pulses «Guardar tarifas».
          </Alert>
        )}

        <Stack direction="row"
gap={1}
sx={{ mt: 2 }}
justifyContent="flex-end">
          {isDirty && (
            <Button size="small"
color="inherit"
onClick={() => reset(saved)}
disabled={save.isPending}>
              Descartar cambios
            </Button>
          )}
          {hasCustom && (
            <Button
              size="small"
              startIcon={<RestartAltRoundedIcon />}
              // Vacía TODO el trato (precios, tarifa plana, modo y nota). Falta guardar.
              onClick={() => reset(STANDARD_FORM, { keepDefaultValues: true })}
              disabled={save.isPending}
            >
              Volver a estándar
            </Button>
          )}
          <Button
            type="submit"
            variant="contained"
            size="small"
            disabled={save.isPending || invalid || !isDirty}
          >
            {save.isPending ? 'Guardando…' : 'Guardar tarifas'}
          </Button>
        </Stack>

        <Alert severity="info"
sx={{ mt: 2 }}>
          Guardar no recalcula las campañas que ya existen. Para aplicarlo hacia atrás corre el
          recálculo en Utilidades, que primero muestra qué va a cambiar.
        </Alert>
      </Box>
    </PanelCard>
  );
}

export default StorePricingCard;
