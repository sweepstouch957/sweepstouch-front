'use client';

import { Box, Button, CircularProgress, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { kitButton, PanelCard } from '../../panel-kit';

interface FormValues {
  alias: string;
}

/**
 * «¿No aparece una tablet?»: el nombre alternativo de las tablets (Store.kioskTag),
 * para cuando en la tablet no se llaman como la tienda. El padre la monta con
 * `key={alias}`: así el campo arranca siempre con lo guardado, sin `reset`.
 */
export function KioskAliasCard({
  slug,
  alias,
  saving,
  onSave,
  onRemove,
}: {
  slug?: string;
  alias?: string;
  saving: boolean;
  onSave: (alias: string) => void;
  /** Quitarlo se confirma aparte: el shell explica qué deja de verse. */
  onRemove: () => void;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: { alias: alias ?? '' },
  });
  const { ref, ...aliasField } = register('alias', {
    validate: (value) => {
      const clean = value.trim();
      if (clean.length < 3) return 'Escribe el nombre que tienen las tablets, de 3 letras o más';
      if (/[-_\s]caja[-_]?[a-z0-9]*$/i.test(clean)) return 'Escríbelo sin la caja (sin «_caja01»)';
      return true;
    },
  });

  return (
    <PanelCard
      component="form"
      noValidate
      onSubmit={handleSubmit((values) => onSave(values.alias.trim()))}
      sx={{
        px: 2.25,
        py: 2,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: 1.5,
      }}
    >
      <Box sx={{ flex: '1 1 280px', minWidth: 0 }}>
        <Typography
          component="h2"
          sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
        >
          ¿No aparece una tablet?
        </Typography>
        <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
          Una tablet se liga a la tienda por su nombre
          {slug ? (
            <>
              :{' '}
              <Box
                component="span"
                sx={{ fontWeight: 700, color: 'text.primary', wordBreak: 'break-all' }}
              >
                {slug}_caja01
              </Box>
            </>
          ) : null}
          . Si en la tablet se llama distinto, escribe aquí ese otro nombre.
        </Typography>
      </Box>

      <TextField
        size="small"
        label="Nombre alternativo"
        placeholder="Ej. mysuper"
        inputRef={ref}
        {...aliasField}
        error={Boolean(errors.alias)}
        helperText={errors.alias?.message ?? 'Sin la caja. No distingue mayúsculas ni signos.'}
        sx={{
          flex: '1 1 220px',
          minWidth: 0,
          '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 },
        }}
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Button
          type="submit"
          disabled={saving}
          startIcon={
            saving ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : undefined
          }
          sx={kitButton.outline}
        >
          {saving ? 'Guardando…' : 'Guardar nombre'}
        </Button>
        {alias && (
          <Button
            onClick={onRemove}
            disabled={saving}
            sx={{
              minHeight: 40,
              px: 1.25,
              borderRadius: '12px',
              fontSize: 13.5,
              fontWeight: 600,
              textTransform: 'none',
              color: 'error.main',
            }}
          >
            Quitar nombre
          </Button>
        )}
      </Box>
    </PanelCard>
  );
}
