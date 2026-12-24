'use client';

import {
  Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  InputAdornment, Stack, TextField, Typography, useTheme,
} from '@mui/material';
import { Close, NotificationsActive, PhoneAndroid } from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { tintBorder } from '@/theme/semantic';

interface FormValues {
  phone: string;
}

/**
 * Pide el número al que se manda el WhatsApp de batería baja. Se monta al abrir
 * (`{open && <BatteryNotifyDialog />}`), así el campo arranca vacío sin `reset`.
 */
export function BatteryNotifyDialog({
  alertCount,
  loading,
  onSubmit,
  onClose,
}: {
  alertCount: number;
  loading: boolean;
  onSubmit: (phone: string) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: { phone: '' },
  });
  const { ref, ...phoneField } = register('phone', {
    required: 'Escribe el número de WhatsApp',
    validate: (value) =>
      /^\+?\d{10,15}$/.test(value.replace(/[\s()-]/g, '')) ||
      'Número inválido: usa el código de país, ej. +15551234567',
  });

  return (
    <Dialog
      open
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit((values) => onSubmit(values.phone.replace(/[\s()-]/g, ''))),
        sx: { borderRadius: 3, border: `1px solid ${tintBorder(t, 'error', 0.2)}` },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Stack direction="row"
alignItems="center"
spacing={1}>
          <NotificationsActive sx={{ color: 'error.main', fontSize: 18 }} />
          <Typography fontWeight={700}
fontSize="0.9rem">Avisar batería baja por WhatsApp</Typography>
        </Stack>
        <IconButton size="small"
onClick={onClose}
disabled={loading}
aria-label="Cerrar">
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2"
color="text.secondary"
mb={2}>
          {alertCount > 0
            ? `${alertCount} tablet${alertCount > 1 ? 's' : ''} con batería baja y sin cargar. Se enviará un WhatsApp con la lista a este número.`
            : 'Ahora no hay tablets con batería baja. El WhatsApp sólo se envía si, al momento de pulsar, alguna tablet en línea tiene batería baja y no está cargando; si no, no se manda nada.'}
        </Typography>
        <TextField
          fullWidth
          size="small"
          autoFocus
          label="Número de WhatsApp"
          placeholder="+15551234567"
          inputRef={ref}
          {...phoneField}
          error={Boolean(errors.phone)}
          helperText={errors.phone?.message}
          InputProps={{
            startAdornment: <InputAdornment position="start"><PhoneAndroid sx={{ fontSize: 16, color: 'text.disabled' }} /></InputAdornment>,
          }}
          sx={{
            '& .MuiOutlinedInput-root': { borderRadius: 2 },
            '& .MuiInputLabel-root': { fontSize: '0.82rem' },
          }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}
disabled={loading}
size="small"
variant="outlined"
sx={{ borderRadius: 2 }}>Cancelar</Button>
        <Button
          type="submit"
          variant="contained"
color="error"
size="small"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={12}
color="inherit" /> : <NotificationsActive sx={{ fontSize: 14 }} />}
          sx={{ borderRadius: 2 }}
        >
          {loading ? 'Enviando…' : 'Enviar aviso'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
