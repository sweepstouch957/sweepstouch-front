'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { updateStorePatch } from '@/services/store.service';
import {
  Alert,
  Box,
  Button,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
  type Theme,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { kitButton, PanelCard, panelDivider, StatusPill } from '../../panel-kit';
import { alertSx, CardHead, Fold, noteSx } from './billing-ui';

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

type Props = {
  storeId: string;
  pricing?: StorePricing | null;
  /** Avisa si hay cambios sin guardar: la pestaña lo dice aunque el formulario no se vea. */
  onDirtyChange?: (dirty: boolean) => void;
};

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

const fieldRowSx = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
  gap: 2,
} as const;

const dividerTop = { borderTop: (t: Theme) => `1px solid ${panelDivider(t)}` };

const dollar = { startAdornment: <InputAdornment position="start">$</InputAdornment> };

/**
 * Tarifas negociadas de la tienda.
 *
 * Existe porque el precio no es uno solo: en QuickBooks ya hay tiendas
 * facturadas a $0.05 el MMS en vez de $0.0585, y una que se cobra a tarifa
 * plana cuando la campaña pasa cierto tamaño. Hasta ahora el sistema calculaba
 * todo con la tarifa estándar y esa diferencia salía como descuadre.
 */
export function StorePricingCard({ storeId, pricing, onDirtyChange }: Props) {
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
  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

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
    <PanelCard>
      <CardHead
        title="Lo que se le cobra a esta tienda"
        hint="Si lo dejas vacío se usa el precio estándar."
        action={
          <StatusPill
            label={hasCustom ? 'Tarifa negociada' : 'Estándar'}
            tone={hasCustom ? 'warning' : 'neutral'}
            dot={false}
          />
        }
      />

      <Box
        component="form"
        // Lo guardado pasa a ser la base: el aviso de "cambios sin guardar" se apaga.
        onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: () => reset(v) }))}
        noValidate
      >
        <Box sx={{ p: 2.25, ...fieldRowSx }}>
          <TextField
            label="Precio por SMS"
            {...price('sms', '0.019')}
            placeholder={String(STANDARD_RATES.SMS)}
            error={Boolean(errors.sms)}
            helperText={errors.sms?.message ?? `Estándar: $${STANDARD_RATES.SMS}`}
            size="small"
            fullWidth
            InputProps={dollar}
          />
          <TextField
            label="Precio por MMS"
            {...price('mms', '0.05')}
            placeholder={String(STANDARD_RATES.MMS)}
            error={Boolean(errors.mms)}
            helperText={errors.mms?.message ?? `Estándar: $${STANDARD_RATES.MMS}`}
            size="small"
            fullWidth
            InputProps={dollar}
          />
        </Box>

        <Box sx={dividerTop}>
          <Fold
            title="Tarifa plana por campaña grande"
            hint="Pasando cierta audiencia la campaña deja de cobrarse sólo por mensaje. Los dos campos tienen que estar puestos para que aplique."
            // Abierta si la tienda ya tiene una, o si algo de adentro está mal.
            defaultOpen={Boolean(saved.threshold || saved.flat)}
            forceOpen={Boolean(errors.threshold || errors.flat) || halfFlat}
          >
            <Stack
              gap={2}
              sx={{ px: 2.25, pb: 2.25, pt: 0.5 }}
            >
              <Box sx={fieldRowSx}>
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
                  InputProps={dollar}
                />
              </Box>

              <Controller
                name="mode"
                control={control}
                render={({ field }) => (
                  <TextField
                    label="Cómo se cobra al pasar esa audiencia"
                    select
                    {...field}
                    size="small"
                    fullWidth
                    helperText={
                      mode === 'tiered'
                        ? `Ej.: ${threshold || '15000'} destinatarios cuestan $${flat || '750'}, y de ahí en adelante se suma por mensaje. Así factura QuickBooks hoy.`
                        : 'La campaña entera cuesta el monto fijo, sin importar cuánto más grande sea.'
                    }
                  >
                    <MenuItem value="tiered">Bloque base + el excedente por mensaje</MenuItem>
                    <MenuItem value="replace">Sólo el monto fijo</MenuItem>
                  </TextField>
                )}
              />

              {halfFlat && (
                <Alert
                  severity="warning"
                  sx={alertSx}
                >
                  Falta uno de los dos: sin audiencia mínima y monto, la tarifa plana no se aplica.
                </Alert>
              )}
            </Stack>
          </Fold>
        </Box>

        <Stack
          gap={2}
          sx={{ p: 2.25, ...dividerTop }}
        >
          <TextField
            label="Nota del acuerdo"
            inputRef={notesRef}
            {...notesField}
            placeholder="Ej.: precio especial acordado con el dueño hasta marzo"
            size="small"
            fullWidth
            multiline
            minRows={2}
          />

          {isDirty && (
            <Alert
              severity="warning"
              sx={alertSx}
            >
              Hay cambios sin guardar. No se aplican hasta que pulses «Guardar tarifas».
            </Alert>
          )}

          <Stack
            direction="row"
            flexWrap="wrap"
            justifyContent="flex-end"
            gap={1}
          >
            {isDirty && (
              <Button
                onClick={() => reset(saved)}
                disabled={save.isPending}
                sx={kitButton.outline}
              >
                Descartar cambios
              </Button>
            )}
            {hasCustom && (
              <Button
                // Vacía TODO el trato (precios, tarifa plana, modo y nota). Falta guardar.
                onClick={() => reset(STANDARD_FORM, { keepDefaultValues: true })}
                disabled={save.isPending}
                sx={kitButton.outline}
              >
                Volver a estándar
              </Button>
            )}
            <Button
              type="submit"
              disabled={save.isPending || invalid || !isDirty}
              sx={kitButton.primary}
            >
              {save.isPending ? 'Guardando…' : 'Guardar tarifas'}
            </Button>
          </Stack>

          <Typography sx={noteSx}>
            Estos precios se usan para calcular el costo de cada campaña de esta tienda. Guardar
            no recalcula las campañas que ya existen: para aplicarlo hacia atrás corre el
            recálculo en Utilidades, que primero muestra qué va a cambiar.
          </Typography>
        </Stack>
      </Box>
    </PanelCard>
  );
}

export default StorePricingCard;
