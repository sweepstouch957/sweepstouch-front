'use client';

/**
 * Cargar la factura mensual de Infobip: es el costo OFICIAL del mes y reemplaza al estimado.
 * Se puede cargar sólo el total, o el detalle por canal tal como viene en la factura (mensajes,
 * cargo de Infobip y cargo del operador). Con detalle, las líneas tienen que sumar el total.
 */
import { useSaveInfobipInvoice } from '@/hooks/fetching/ceo/useCeo';
import type { CeoChannel, InfobipInvoiceLine } from '@/services/ceo.service';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { usd } from './constants';

const MESSAGE_CHANNELS: { channel: CeoChannel; label: string }[] = [
  { channel: 'SMS', label: 'SMS' },
  { channel: 'MMS', label: 'MMS' },
  { channel: 'RCS_TEXT', label: 'RCS texto (Rich)' },
  { channel: 'RCS_MEDIA', label: 'RCS con imagen (Rich Media)' },
];

type ChannelFields = { messages: string; fee: string; operatorFee: string };
type FormValues = {
  month: string;
  invoiceNumber: string;
  total: string;
  channels: Record<string, ChannelFields>;
  fixed: string;
  oneTime: string;
  other: string;
};

const n = (v: string | undefined) => Number(String(v ?? '').replace(/,/g, '')) || 0;
const emptyChannels = () =>
  Object.fromEntries(
    MESSAGE_CHANNELS.map((c) => [c.channel, { messages: '', fee: '', operatorFee: '' }])
  );

/** Arma las líneas de la factura con lo que se llenó (lo vacío no genera línea). */
function buildLines(v: FormValues): InfobipInvoiceLine[] {
  const lines: InfobipInvoiceLine[] = [];
  for (const { channel, label } of MESSAGE_CHANNELS) {
    const c = v.channels[channel];
    if (n(c.fee))
      lines.push({
        label: `${label} MT Messaging`,
        channel,
        kind: 'message',
        direction: 'MT',
        quantity: n(c.messages),
        total: n(c.fee),
      });
    if (n(c.operatorFee))
      lines.push({
        label: `${label} MT Messaging - Operator Fee`,
        channel,
        kind: 'operator_fee',
        direction: 'MT',
        quantity: n(c.messages),
        total: n(c.operatorFee),
      });
  }
  if (n(v.fixed))
    lines.push({
      label: 'Cargos fijos mensuales (números, short code, senders)',
      channel: 'FIXED',
      kind: 'fixed',
      direction: '',
      quantity: 1,
      total: n(v.fixed),
    });
  if (n(v.oneTime))
    lines.push({
      label: 'Cargos de una sola vez (altas, verificaciones)',
      channel: 'FIXED',
      kind: 'one_time',
      direction: '',
      quantity: 1,
      total: n(v.oneTime),
    });
  if (n(v.other))
    lines.push({
      label: 'Otros (mensajes entrantes, WhatsApp)',
      channel: 'OTHER',
      kind: 'message',
      direction: 'MO',
      quantity: 0,
      total: n(v.other),
    });
  return lines;
}

export default function InvoiceDialog({
  defaultMonth,
  onClose,
}: {
  defaultMonth: string;
  onClose: () => void;
}) {
  const save = useSaveInfobipInvoice();
  const { register, handleSubmit, control } = useForm<FormValues>({
    defaultValues: {
      month: defaultMonth,
      invoiceNumber: '',
      total: '',
      channels: emptyChannels(),
      fixed: '',
      oneTime: '',
      other: '',
    },
  });
  const values = useWatch({ control }) as FormValues;
  const lines = buildLines(values);
  const total = n(values.total);
  const linesTotal = Math.round(lines.reduce((a, l) => a + l.total, 0) * 100) / 100;
  const detailed = lines.length > 0;
  const balanced = !detailed || Math.round(linesTotal * 100) === Math.round(total * 100);

  const onSubmit = handleSubmit((v) => {
    const messages = MESSAGE_CHANNELS.reduce((a, c) => a + n(v.channels[c.channel].messages), 0);
    save.mutate(
      {
        month: v.month,
        invoiceNumber: v.invoiceNumber.trim(),
        total: n(v.total),
        messages,
        lines: buildLines(v),
      },
      {
        onSuccess: () => {
          toast.success('Factura cargada: el costo del mes ya es el oficial');
          onClose();
        },
        onError: (e: any) =>
          toast.error(e?.response?.data?.error || 'No se pudo cargar la factura'),
      }
    );
  });

  return (
    <Dialog
      open
      onClose={save.isPending ? undefined : onClose}
      fullWidth
      maxWidth="md"
    >
      <form onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 0.5 }}>Cargar factura de Infobip</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2 }}>
            Copia los importes tal como vienen en la factura. Si ya hay una factura de ese mes, se
            reemplaza.
          </Typography>
          <Grid
            container
            spacing={2}
          >
            <Grid
              item
              xs={12}
              sm={4}
            >
              <TextField
                fullWidth
                size="small"
                type="month"
                label="Mes de servicio"
                InputLabelProps={{ shrink: true }}
                {...register('month', { required: true })}
              />
            </Grid>
            <Grid
              item
              xs={12}
              sm={4}
            >
              <TextField
                fullWidth
                size="small"
                label="Número de factura"
                placeholder="I-2689/26"
                {...register('invoiceNumber')}
              />
            </Grid>
            <Grid
              item
              xs={12}
              sm={4}
            >
              <TextField
                fullWidth
                size="small"
                label="Total de la factura (USD)"
                placeholder="45397.96"
                inputMode="decimal"
                {...register('total', { required: true })}
              />
            </Grid>
          </Grid>

          <Typography sx={{ fontSize: 13, fontWeight: 700, mt: 3, mb: 1 }}>
            Detalle por canal (opcional, recomendado)
          </Typography>
          <Stack gap={1.5}>
            {MESSAGE_CHANNELS.map(({ channel, label }) => (
              <Grid
                container
                spacing={1.5}
                key={channel}
                alignItems="center"
              >
                <Grid
                  item
                  xs={12}
                  sm={3}
                >
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{label}</Typography>
                </Grid>
                <Grid
                  item
                  xs={4}
                  sm={3}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label="Mensajes"
                    inputMode="numeric"
                    {...register(`channels.${channel}.messages`)}
                  />
                </Grid>
                <Grid
                  item
                  xs={4}
                  sm={3}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label="Cargo Infobip"
                    inputMode="decimal"
                    {...register(`channels.${channel}.fee`)}
                  />
                </Grid>
                <Grid
                  item
                  xs={4}
                  sm={3}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label="Operator Fee"
                    inputMode="decimal"
                    {...register(`channels.${channel}.operatorFee`)}
                  />
                </Grid>
              </Grid>
            ))}
            <Grid
              container
              spacing={1.5}
            >
              <Grid
                item
                xs={12}
                sm={4}
              >
                <TextField
                  fullWidth
                  size="small"
                  label="Cargos fijos mensuales"
                  helperText="Números, short code, senders"
                  inputMode="decimal"
                  {...register('fixed')}
                />
              </Grid>
              <Grid
                item
                xs={12}
                sm={4}
              >
                <TextField
                  fullWidth
                  size="small"
                  label="Cargos de una sola vez"
                  helperText="Altas, verificaciones"
                  inputMode="decimal"
                  {...register('oneTime')}
                />
              </Grid>
              <Grid
                item
                xs={12}
                sm={4}
              >
                <TextField
                  fullWidth
                  size="small"
                  label="Otros"
                  helperText="Entrantes (MO), WhatsApp"
                  inputMode="decimal"
                  {...register('other')}
                />
              </Grid>
            </Grid>
          </Stack>

          {detailed && (
            <Alert
              severity={balanced ? 'success' : 'warning'}
              sx={{ mt: 2, fontSize: 13 }}
            >
              El detalle suma {usd(linesTotal)}
              {balanced
                ? ' y coincide con el total de la factura.'
                : ` y la factura dice ${usd(total)}: faltan ${usd(
                    total - linesTotal
                  )} por repartir.`}
            </Alert>
          )}
          {!detailed && (
            <Alert
              severity="info"
              sx={{ mt: 2, fontSize: 13 }}
            >
              Sin detalle se guarda sólo el total: el mes sale con su costo oficial, pero sin costo
              por canal ni avance del mínimo.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={onClose}
            disabled={save.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={save.isPending || !balanced || !total || !values.month}
          >
            {save.isPending ? 'Guardando…' : 'Guardar factura'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
