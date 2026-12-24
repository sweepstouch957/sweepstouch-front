'use client';

import { alpha, Box, Button, Paper, Skeleton, Stack, Typography, useTheme } from '@mui/material';
import { LabelOutlined, PhoneAndroid, Refresh, SettingsRemote } from '@mui/icons-material';

/** Estados de carga, error y vacío del panel de tablets. Presentacionales. */

export function KioskPanelSkeleton() {
  return (
    <Box>
      <Stack direction="row"
spacing={1.5}
mb={3}
alignItems="center">
        <Skeleton variant="circular"
width={40}
height={40} />
        <Box><Skeleton variant="text"
width={180}
height={22} /><Skeleton variant="text"
width={120}
height={16} /></Box>
      </Stack>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Box sx={{ width: 240, flexShrink: 0 }}>
          {[1, 2, 3].map((i) => <Skeleton key={i}
variant="rectangular"
height={70}
sx={{ borderRadius: 2, mb: 1 }} />)}
        </Box>
        <Skeleton variant="rectangular"
sx={{ flex: 1, borderRadius: 3 }}
height={480} />
      </Box>
    </Box>
  );
}

export function KioskPanelError({
  message,
  onRetry,
  onEditAlias,
}: {
  message: string;
  onRetry: () => void;
  onEditAlias: () => void;
}) {
  const theme = useTheme();
  return (
    <Paper variant="outlined"
sx={{ p: 4, borderRadius: 3, textAlign: 'center', borderColor: alpha(theme.palette.error.main, 0.25) }}>
      <SettingsRemote sx={{ fontSize: 40, color: 'error.main', mb: 1.5 }} />
      <Typography variant="h6"
color="error"
fontWeight={700}
gutterBottom>No se pudo consultar Kiosk Manager</Typography>
      <Typography variant="body2"
color="text.secondary"
mb={2.5}>{message}</Typography>
      <Stack direction="row"
justifyContent="center"
spacing={1.5}
flexWrap="wrap">
        <Button variant="outlined"
color="error"
size="small"
onClick={onRetry}
startIcon={<Refresh />}
sx={{ borderRadius: 2 }}>
          Reintentar
        </Button>
        <Button variant="outlined"
color="inherit"
size="small"
onClick={onEditAlias}
startIcon={<LabelOutlined />}
sx={{ borderRadius: 2 }}>
          Alias de las tablets
        </Button>
      </Stack>
    </Paper>
  );
}

export function KioskPanelEmpty({
  slug,
  alias,
  onEditAlias,
}: {
  slug?: string;
  alias?: string;
  onEditAlias: () => void;
}) {
  const theme = useTheme();
  const mono = { fontFamily: 'monospace', wordBreak: 'break-all' } as const;
  return (
    <Paper variant="outlined"
sx={{ p: 5, borderRadius: 3, textAlign: 'center', border: `1px dashed ${alpha(theme.palette.primary.main, 0.2)}` }}>
      <PhoneAndroid sx={{ fontSize: 48, color: alpha(theme.palette.primary.main, 0.25), mb: 1.5 }} />
      <Typography variant="h6"
fontWeight={700}
gutterBottom>Sin tablets ligadas a esta tienda</Typography>
      <Typography variant="body2"
color="text.secondary"
sx={{ maxWidth: 520, mx: 'auto', mb: 1 }}>
        Una tablet aparece aquí cuando su nombre en Kiosk Manager es el slug de la tienda más la caja
        {slug ? (
          <>
            , por ejemplo <Box component="span"
sx={mono}>{slug}_caja01</Box>
          </>
        ) : null}
        .
      </Typography>
      <Typography variant="body2"
color="text.secondary"
sx={{ maxWidth: 520, mx: 'auto', mb: 2.5 }}>
        {alias ? (
          <>
            También se buscan con el alias <Box component="span"
sx={mono}>{alias}</Box>, y ninguna coincide.
          </>
        ) : (
          'Si las tablets de esta tienda se nombraron de otra forma, configura ese nombre como alias.'
        )}
      </Typography>
      <Button variant="outlined"
size="small"
onClick={onEditAlias}
startIcon={<LabelOutlined />}
sx={{ borderRadius: 2 }}>
        {alias ? 'Cambiar alias' : 'Configurar alias'}
      </Button>
    </Paper>
  );
}
