'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  Stack,
  TextField,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateInvoice } from './use-store-billing';
import { roundMoney } from './utils/billingFormatters';

const schema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Escribe qué se está cobrando')
    .max(200, 'Máximo 200 caracteres'),
  amount: z
    .string()
    .trim()
    .min(1, 'Escribe el monto')
    .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, 'El monto debe ser mayor que 0'),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  storeId: string;
  onClose: () => void;
};

/**
 * Factura a mano. Se monta sólo mientras está abierto: cada vez arranca vacío, así una
 * factura ya creada no se puede repetir con un clic.
 */
export function NewInvoiceDialog({ storeId, onClose }: Props) {
  const createInvoice = useCreateInvoice(storeId);
  const saving = createInvoice.isPending;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { description: '', amount: '' },
  });

  const submit = ({ description, amount }: FormValues) => {
    if (saving) return;
    const value = roundMoney(Number(amount));
    createInvoice.mutate(
      {
        subtotal: value,
        total: value,
        tax: 0,
        items: [{ kind: 'manual', description, amount: value }],
      },
      { onSuccess: onClose }
    );
  };

  const { ref: descriptionRef, ...descriptionField } = register('description');
  const { ref: amountRef, ...amountField } = register('amount');

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ component: 'form', onSubmit: handleSubmit(submit) }}
    >
      <DialogTitle>Nueva factura</DialogTitle>
      <DialogContent>
        <Stack spacing={2}
mt={1}>
          <Alert severity="warning">
            Esta factura también se crea en QuickBooks como una factura real. Si la tienda no
            está vinculada, QuickBooks le crea un cliente nuevo.
          </Alert>
          <TextField
            label="Descripción"
            placeholder="Qué se está cobrando"
            autoFocus
            fullWidth
            inputRef={descriptionRef}
            {...descriptionField}
            error={Boolean(errors.description)}
            helperText={errors.description?.message}
          />
          <TextField
            label="Monto"
            type="number"
            fullWidth
            inputRef={amountRef}
            {...amountField}
            inputProps={{ step: 'any', min: 0, inputMode: 'decimal' }}
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
            error={Boolean(errors.amount)}
            helperText={errors.amount?.message}
          />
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
disabled={saving}>
          {saving ? 'Creando…' : 'Crear factura'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
