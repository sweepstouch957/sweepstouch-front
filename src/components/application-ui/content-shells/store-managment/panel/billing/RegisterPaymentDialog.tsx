'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { BILLING_CURRENCY, PAYMENT_METHODS } from './constants';
import { useRegisterPayment, type BillingInvoice } from './use-store-billing';
import { formatMoney, roundMoney } from './utils/billingFormatters';

/** `maxAmount` = lo pendiente de la factura; `null` = pago general, sin tope. */
const buildSchema = (maxAmount: number | null) =>
  z.object({
    amount: z
      .string()
      .trim()
      .min(1, 'Escribe el monto')
      .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, 'El monto debe ser mayor que 0')
      .refine(
        (v) => maxAmount == null || roundMoney(Number(v)) <= maxAmount,
        `No puede ser mayor que lo pendiente de la factura (${formatMoney(maxAmount)})`
      ),
    method: z.enum(['cash', 'wire', 'transfer', 'card', 'check', 'other']),
    reference: z.string().trim().max(120, 'Máximo 120 caracteres'),
    notes: z.string().trim().max(500, 'Máximo 500 caracteres'),
    file: z.custom<FileList>().optional(),
  });

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

type Props = {
  storeId: string;
  /** Con factura el pago se aplica a ella; sin factura es un pago general de la tienda. */
  invoice?: BillingInvoice;
  onClose: () => void;
};

/** Se monta sólo mientras está abierto: cada pago arranca con el formulario vacío. */
export function RegisterPaymentDialog({ storeId, invoice, onClose }: Props) {
  const registerPayment = useRegisterPayment(storeId);
  const saving = registerPayment.isPending;

  const pending = invoice ? invoice.pending : null;
  // Abierto desde una factura cuyo pendiente no se pudo calcular: no se cobra a ciegas.
  const pendingUnknown = Boolean(invoice) && pending == null;
  const schema = useMemo(() => buildSchema(pending), [pending]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { amount: '', method: 'other', reference: '', notes: '' },
  });
  const attached = useWatch({ control, name: 'file' })?.[0];

  const submit = ({ amount, method, reference, notes, file }: FormValues) => {
    if (saving || pendingUnknown) return;
    registerPayment.mutate(
      {
        payload: {
          amount: roundMoney(Number(amount)),
          method,
          reference: reference || undefined,
          notes: notes || undefined,
          invoiceId: invoice?._id,
          currency: BILLING_CURRENCY,
        },
        file: file?.[0],
      },
      { onSuccess: onClose }
    );
  };

  const { ref: amountRef, ...amountField } = register('amount');
  const { ref: referenceRef, ...referenceField } = register('reference');
  const { ref: notesRef, ...notesField } = register('notes');

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ component: 'form', onSubmit: handleSubmit(submit) }}
    >
      <DialogTitle>{invoice ? 'Registrar pago de una factura' : 'Registrar pago general'}</DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}
mt={0.5}>
          {invoice ? (
            <Alert severity={pendingUnknown ? 'error' : 'info'}>
              {pendingUnknown ? (
                'No se pudo calcular lo pendiente de esta factura. Cierra, refresca la pantalla e inténtalo de nuevo.'
              ) : (
                <>
                  Este pago se aplica a la factura{' '}
                  <strong>#{invoice.invoiceNumber ?? invoice._id.slice(-6)}</strong>. Pendiente:{' '}
                  <strong>{formatMoney(pending, invoice.currency)}</strong>. Si la factura ya está
                  en QuickBooks, el pago también se registra allá.
                </>
              )}
            </Alert>
          ) : (
            <Alert severity="info">
              Pago general de la tienda: no se aplica a ninguna factura. Se resta del pendiente
              de esta pantalla, pero no se envía a QuickBooks. Para aplicarlo a una factura, usa
              el botón de pago en la fila de esa factura.
            </Alert>
          )}

          <TextField
            label={`Monto (${BILLING_CURRENCY})`}
            type="number"
            fullWidth
            autoFocus
            inputRef={amountRef}
            {...amountField}
            inputProps={{ step: 'any', min: 0, inputMode: 'decimal' }}
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
            error={Boolean(errors.amount)}
            helperText={errors.amount?.message}
          />

          <Controller
            name="method"
            control={control}
            render={({ field }) => (
              <TextField select
label="Método de pago"
fullWidth
{...field}>
                {PAYMENT_METHODS.map((m) => (
                  <MenuItem key={m.value}
value={m.value}>
                    {m.label}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <TextField
            label="Referencia"
            fullWidth
            placeholder="Nº de depósito, de transacción, etc."
            inputRef={referenceRef}
            {...referenceField}
            error={Boolean(errors.reference)}
            helperText={errors.reference?.message}
          />

          <TextField
            label="Notas"
            fullWidth
            multiline
            minRows={2}
            placeholder="Opcional: notas internas sobre este pago"
            inputRef={notesRef}
            {...notesField}
            error={Boolean(errors.notes)}
            helperText={errors.notes?.message}
          />

          <Divider />

          <Stack direction="row"
alignItems="center"
spacing={2}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<UploadFileIcon fontSize="small" />}
              component="label"
            >
              Adjuntar comprobante
              <input type="file"
hidden
accept="image/*,application/pdf"
{...register('file')} />
            </Button>
            <Typography variant="body2"
color="text.secondary"
noWrap>
              {attached ? attached.name : 'Opcional: foto del recibo o PDF del pago'}
            </Typography>
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}
disabled={saving}
color="inherit">
          Cancelar
        </Button>
        <Button type="submit"
variant="contained"
disabled={saving || pendingUnknown}>
          {saving ? 'Registrando…' : 'Registrar pago'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
