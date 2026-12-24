'use client';

import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { kitButton } from '../../../panel-kit';
import { useShortenerDomains } from './useCampaignForm';

/**
 * Barra de acciones pegada abajo: el formulario es largo y había que bajar hasta el final
 * para encontrar el botón. Dice por qué no se puede enviar, si no se puede.
 */
export default function SubmitBar({
  isPhoneMissing,
  storeInactive,
  info,
  label,
  busy,
}: {
  isPhoneMissing: boolean;
  /** Tienda dada de baja: no se agendan campañas nuevas. */
  storeInactive: boolean;
  /** Tipo y audiencia, cuando no hay nada que bloquee. */
  info: string;
  label: string;
  /** Se está optimizando la imagen: crear ahora saldría con la subida a medias. */
  busy: boolean;
}) {
  const shorteners = useShortenerDomains();
  const blocker = storeInactive
    ? 'La tienda está inactiva: no se le pueden agendar campañas.'
    : isPhoneMissing
      ? 'La tienda no tiene número asignado: no se puede enviar.'
      : shorteners.length
        ? `Quita el link de ${shorteners.join(', ')} para poder enviar.`
        : '';

  return (
    <Paper
      variant="outlined"
      sx={{
        position: 'sticky',
        // En el teléfono se pega al borde inferior, por encima de la barra de gestos.
        bottom: 0,
        zIndex: (t) => t.zIndex.appBar - 1,
        mt: 2,
        mx: { xs: -2, sm: 0 },
        px: { xs: 2, sm: 2.25 },
        pt: 1.5,
        pb: { xs: 'calc(12px + env(safe-area-inset-bottom))', sm: 1.5 },
        borderRadius: { xs: 0, sm: '18px' },
        borderColor: 'divider',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1.5,
        bgcolor: 'background.paper',
        boxShadow: { xs: 8, sm: 'none' },
      }}
    >
      <Box sx={{ minWidth: 0, flex: { xs: '1 1 100%', sm: '1 1 auto' } }}>
        {blocker ? (
          <Stack
            direction="row"
            alignItems="center"
            gap={0.75}
            sx={{ color: 'error.main' }}
          >
            <ErrorOutlineIcon fontSize="small" />
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{blocker}</Typography>
          </Stack>
        ) : (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{info}</Typography>
        )}
      </Box>
      <Button
        type="submit"
        disabled={busy || !!blocker}
        sx={{ ...kitButton.primary, flex: { xs: '1 1 100%', sm: '0 0 auto' } }}
      >
        {busy ? 'Optimizando imagen…' : label}
      </Button>
    </Paper>
  );
}
