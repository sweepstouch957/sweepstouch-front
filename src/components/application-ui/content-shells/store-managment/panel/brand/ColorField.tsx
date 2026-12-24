'use client';

import { Box, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { useController } from 'react-hook-form';
import { HEX_COLOR, THEME_DEFAULTS, type BrandFormValues, type ColorName } from './brand-form';

/** Mientras se escribe: "", "#1", "12AB"… El guardado exige los seis dígitos. */
const PARTIAL_HEX = /^#?[0-9a-fA-F]{0,6}$/;

/** Un color del tema: muestra para elegirlo y hex para escribirlo. */
export default function ColorField({
  name,
  label,
  description,
}: {
  name: ColorName;
  label: string;
  description: string;
}) {
  const { field, fieldState } = useController<BrandFormValues, ColorName>({ name });
  const complete = HEX_COLOR.test(field.value);

  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 0.5 }}>{label}</Typography>
      <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 1, lineHeight: 1.45 }}>
        {description}
      </Typography>
      <Stack
        direction="row"
        spacing={1}
        alignItems="flex-start"
      >
        <Tooltip
          title="Elegir color"
          placement="top"
        >
          <Box
            component="label"
            sx={{
              width: 40,
              height: 40,
              borderRadius: '10px',
              // A medias no se pinta un color inventado: la muestra queda vacía.
              bgcolor: complete ? field.value : 'action.disabledBackground',
              cursor: 'pointer',
              border: '2px solid',
              borderColor: fieldState.error ? 'error.main' : 'divider',
              flexShrink: 0,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <input
              type="color"
              aria-label={`Elegir ${label.toLowerCase()}`}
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
        </Tooltip>
        <TextField
          size="small"
          fullWidth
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
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          inputProps={{ maxLength: 7, 'aria-label': label }}
          sx={{
            '& .MuiInputBase-input': {
              textTransform: 'uppercase',
              fontFamily: 'monospace',
              fontSize: 13,
              letterSpacing: '0.05em',
            },
          }}
        />
      </Stack>
    </Box>
  );
}
