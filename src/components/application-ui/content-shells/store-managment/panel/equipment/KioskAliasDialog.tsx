'use client';

import {
  Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  Stack, TextField, Typography,
} from '@mui/material';
import { Close, LabelOutlined } from '@mui/icons-material';
import { useForm } from 'react-hook-form';

interface FormValues {
  alias: string;
}

/**
 * Alias de las tablets (Store.kioskTag): el nombre que usan en Kiosk Manager
 * cuando no coincide con el slug de la tienda. Se monta al abrir, así el campo
 * arranca con el alias actual sin `reset`.
 */
export function KioskAliasDialog({
  slug,
  alias,
  saving,
  onSave,
  onRemove,
  onClose,
}: {
  slug?: string;
  alias?: string;
  saving: boolean;
  onSave: (alias: string) => void;
  /** Quitar el alias se confirma aparte: el shell explica qué deja de verse. */
  onRemove: () => void;
  onClose: () => void;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: { alias: alias ?? '' },
  });
  const { ref, ...aliasField } = register('alias', {
    validate: (value) => {
      const clean = value.trim();
      if (clean.length < 3) return 'Escribe el nombre que usan las tablets en Kiosk Manager';
      if (/[-_\s]caja[-_]?[a-z0-9]*$/i.test(clean)) return 'Escríbelo sin la caja (sin «_caja01»)';
      return true;
    },
  });

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit((values) => onSave(values.alias.trim())),
        sx: { borderRadius: 3 },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Stack direction="row"
alignItems="center"
spacing={1}>
          <LabelOutlined sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography fontWeight={700}>Alias de las tablets</Typography>
        </Stack>
        <IconButton size="small"
onClick={onClose}
disabled={saving}
aria-label="Cerrar">
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack gap={2}>
          <Typography variant="body2"
color="text.secondary">
            Las tablets se ligan a la tienda por su nombre en Kiosk Manager: el slug de la tienda
            más la caja
            {slug ? (
              <>
                {' '}(por ejemplo{' '}
                <Box component="span"
sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{slug}_caja01</Box>)
              </>
            ) : null}
            . Si las tablets de esta tienda se nombraron de otra forma, escribe aquí ese nombre sin
            la caja: la tienda mostrará las tablets que coincidan con su slug o con el alias.
          </Typography>
          <TextField
            fullWidth
            size="small"
            autoFocus
            label="Alias (nombre en Kiosk Manager, sin la caja)"
            placeholder="super-supermarket-30-memorial-dr-paterson-nj"
            inputRef={ref}
            {...aliasField}
            error={Boolean(errors.alias)}
            helperText={errors.alias?.message ?? 'No distingue mayúsculas, espacios ni signos.'}
            inputProps={{ style: { fontFamily: 'monospace' } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
        <Button onClick={onRemove}
disabled={saving || !alias}
color="error"
size="small">
          Quitar alias
        </Button>
        <Stack direction="row"
gap={1}>
          <Button onClick={onClose}
disabled={saving}
size="small"
variant="outlined">Cancelar</Button>
          <Button
            type="submit"
            variant="contained"
            size="small"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={12}
color="inherit" /> : undefined}
          >
            {saving ? 'Guardando…' : 'Guardar alias'}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
