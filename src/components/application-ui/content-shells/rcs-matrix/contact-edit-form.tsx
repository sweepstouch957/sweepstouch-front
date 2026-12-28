'use client';

/**
 * Completar los datos de la persona desde la ficha (nombre y correo). El formulario
 * es dueño de su estado; la ficha sólo recibe el resultado.
 */

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { customerClient } from '@/services/customerService';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Stack, TextField } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

const schema = z.object({
  fullName: z.string().min(1, 'Escribe el nombre').min(2, 'Escribe al menos 2 letras'),
  // El correo es opcional: sólo se revisa cuando se escribió algo.
  email: z
    .string()
    .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Ese correo no parece válido'),
});

type Values = z.infer<typeof schema>;

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } } as const;

export function ContactEditForm({
  customerId,
  name,
  onSaved,
  onCancel,
}: {
  customerId: string;
  /** Nombre actual ("" si no tiene). */
  name: string;
  onSaved: (fullName: string) => void;
  onCancel: () => void;
}) {
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: name, email: '' },
  });
  const save = useMutation({
    mutationFn: (v: Values) =>
      customerClient.updateCustomerInfo(customerId, {
        fullName: v.fullName.trim(),
        ...(v.email.trim() ? { email: v.email.trim() } : {}),
      }),
    onSuccess: (_r, v) => {
      toast.success('Datos guardados');
      onSaved(v.fullName.trim());
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || 'No se pudo guardar. Inténtalo de nuevo.'),
  });

  const { ref: nameRef, ...nameField } = register('fullName');
  const { ref: mailRef, ...mailField } = register('email');

  return (
    <Stack
      component="form"
      gap={1.25}
      onSubmit={handleSubmit((v) => save.mutate(v))}
    >
      <TextField
        {...nameField}
        inputRef={nameRef}
        size="small"
        autoFocus
        label="Nombre y apellido"
        error={!!formState.errors.fullName}
        helperText={formState.errors.fullName?.message}
        sx={fieldSx}
      />
      <TextField
        {...mailField}
        inputRef={mailRef}
        size="small"
        type="email"
        label="Correo (opcional)"
        error={!!formState.errors.email}
        helperText={formState.errors.email?.message}
        sx={fieldSx}
      />
      <Stack
        direction="row"
        gap={1}
        justifyContent="flex-end"
      >
        <Button
          onClick={onCancel}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={save.isPending}
          sx={{ ...kitButton.outline, borderColor: 'primary.main', color: 'primary.main' }}
        >
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </Stack>
    </Stack>
  );
}
