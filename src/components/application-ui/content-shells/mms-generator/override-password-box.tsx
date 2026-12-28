'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { alpha, Box, Button, TextField, Typography } from '@mui/material';

type Props = {
  value: string;
  busy: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

/**
 * Ya hay un circular en esas fechas: el servidor sólo deja reemplazarlo con la clave
 * maestra. Se vuelve a subir el mismo flyer, ahora con la clave.
 */
export default function OverridePasswordBox({ value, busy, onChange, onSubmit }: Props) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: '12px',
        border: '1px solid',
        borderColor: (t) => alpha(t.palette.warning.main, 0.4),
        bgcolor: (t) => alpha(t.palette.warning.main, 0.06),
      }}
    >
      <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
        Esta tienda ya tiene un circular en esas fechas
      </Typography>
      <Typography sx={{ mt: 0.25, mb: 1.5, fontSize: 13, color: 'text.secondary' }}>
        Para reemplazarlo por este flyer, escribe la clave maestra.
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <TextField
          type="password"
          label="Clave maestra"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          size="small"
          autoComplete="off"
          sx={{ flex: '1 1 200px' }}
        />
        <Button
          onClick={onSubmit}
          disabled={!value || busy}
          sx={kitButton.outline}
        >
          Reemplazar el circular
        </Button>
      </Box>
    </Box>
  );
}
