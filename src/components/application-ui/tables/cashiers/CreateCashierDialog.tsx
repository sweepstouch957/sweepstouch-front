'use client';

import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { useCreateCashier } from '@/hooks/fetching/cashiers/useCashiers';

interface Props {
  storeId: string;
  onCreated: () => void;
  onClose: () => void;
}

type FormValues = { name: string; phoneNumber: string; email: string };

const wordCount = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;

/** Alta de cajera. Se monta sólo mientras está abierto: cancelar descarta lo escrito. */
export function CreateCashierDialog({ storeId, onCreated, onClose }: Props) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: { name: '', phoneNumber: '', email: '' },
  });
  const create = useCreateCashier();
  const credentials = create.data?.credentials;

  const submit = handleSubmit((values) => {
    const [firstName, ...rest] = values.name.trim().split(/\s+/);
    create.mutate(
      {
        firstName,
        lastName: rest.join(' '),
        storeId,
        email: values.email.trim() || undefined,
        phoneNumber: values.phoneNumber.trim(),
        active: true,
      },
      { onSuccess: onCreated }
    );
  });

  // MUI espera el ref del input en `inputRef`, no en `ref`.
  const field = (name: keyof FormValues, rules: Parameters<typeof register>[1]) => {
    const { ref, ...rest } = register(name, rules);
    return { inputRef: ref, error: Boolean(errors[name]), helperText: errors[name]?.message, ...rest };
  };

  if (credentials) {
    return (
      <Dialog open
onClose={onClose}>
        <DialogTitle>Cajera creada</DialogTitle>
        <DialogContent>
          <Stack gap={1.5}
sx={{ minWidth: 320 }}>
            <Alert severity="success">Entrégale estos datos: son con los que entra a la tablet.</Alert>
            <Typography variant="body2">
              Código de acceso: <b>{credentials.accessCode}</b>
            </Typography>
            {credentials.password && (
              <Typography variant="body2">
                Contraseña: <b>{credentials.password}</b> (sólo se muestra esta vez)
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="contained"
onClick={onClose}>Listo</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open
onClose={onClose}
PaperProps={{ component: 'form', onSubmit: submit }}>
      <DialogTitle>Nueva cajera</DialogTitle>
      <DialogContent>
        <Stack gap={2}
mt={1}
sx={{ minWidth: 320 }}>
          <TextField
            label="Nombre completo"
            autoFocus
            {...field('name', {
              validate: (v) => wordCount(v) >= 2 || 'Escribe nombre y apellido',
            })}
          />
          <TextField
            label="Teléfono"
            type="tel"
            {...field('phoneNumber', {
              required: 'Escribe el teléfono',
              validate: (v) => v.replace(/\D/g, '').length >= 10 || 'Teléfono de 10 dígitos',
            })}
          />
          <TextField
            label="Email (opcional)"
            {...field('email', {
              validate: (v) => !v.trim() || /^\S+@\S+\.\S+$/.test(v.trim()) || 'Correo no válido',
            })}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button type="submit"
variant="contained"
disabled={create.isPending}>
          {create.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
