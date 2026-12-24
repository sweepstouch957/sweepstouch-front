'use client';

import { Box, TextField, Typography } from '@mui/material';
import { useController } from 'react-hook-form';
import { HEX_COLOR, THEME_DEFAULTS, type BrandFormValues, type ColorName } from './brand-form';

/** Mientras se escribe: "", "#1", "12AB"… El guardado exige los seis dígitos. */
const PARTIAL_HEX = /^#?[0-9a-fA-F]{0,6}$/;

/**
 * Un color del tema: la muestra se toca para elegirlo, al lado dice cómo se
 * llama y dónde se usa, y a la derecha queda el código por si lo quieren pegar.
 */
export default function ColorField({
  name,
  label,
  where,
}: {
  name: ColorName;
  label: string;
  where: string;
}) {
  const { field, fieldState } = useController<BrandFormValues, ColorName>({ name });
  const complete = HEX_COLOR.test(field.value);
  const failed = Boolean(fieldState.error);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1.5,
        py: 1.25,
        minWidth: 0,
        borderRadius: '14px',
        border: '1px solid',
        borderColor: failed ? 'error.main' : 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Box
        component="label"
        title="Tocar para elegir el color"
        sx={{
          width: 40,
          height: 40,
          borderRadius: '10px',
          // A medias no se pinta un color inventado: la muestra queda vacía.
          bgcolor: complete ? field.value : 'action.disabledBackground',
          cursor: 'pointer',
          border: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
          position: 'relative',
          overflow: 'hidden',
          '&:focus-within': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
        }}
      >
        <input
          type="color"
          aria-label={`Elegir color: ${label}`}
          value={complete ? field.value : THEME_DEFAULTS[name]}
          onChange={(event) => field.onChange(event.target.value.toUpperCase())}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            cursor: 'pointer',
          }}
        />
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.3 }}>{label}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.35 }}>
          {where}
        </Typography>
        {failed && (
          <Typography sx={{ fontSize: 12, color: 'error.main', lineHeight: 1.35, mt: 0.25 }}>
            {fieldState.error?.message}
          </Typography>
        )}
      </Box>

      <TextField
        size="small"
        name={field.name}
        inputRef={field.ref}
        value={field.value}
        onBlur={field.onBlur}
        onChange={(event) => {
          const typed = event.target.value;
          if (!PARTIAL_HEX.test(typed)) return;
          // Pegar "DC1F26" sin el # también vale.
          field.onChange(typed && !typed.startsWith('#') ? `#${typed}` : typed);
        }}
        error={failed}
        inputProps={{ maxLength: 7, 'aria-label': label }}
        sx={{
          width: 98,
          flexShrink: 0,
          '& .MuiOutlinedInput-root': { borderRadius: '10px' },
          '& .MuiInputBase-input': {
            textTransform: 'uppercase',
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 12.5,
            px: 1.25,
          },
        }}
      />
    </Box>
  );
}
