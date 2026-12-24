'use client';

import { DownloadRounded } from '@mui/icons-material';
import { Alert, Box, Button, Paper, Stack } from '@mui/material';
import { CardBanner, LinkField, qrCardSx, QrFrame, RASPA_ROLE } from './qr-parts';

interface Props {
  slug?: string;
  /** PNG ya descargado (object URL). */
  image?: string;
  /** Link que codifica el QR. */
  link?: string;
  loading: boolean;
  /** La tienda no tiene el juego activo. */
  notActive: boolean;
  error: boolean;
}

/**
 * QR impreso del Raspa y gana: fijo por tienda, lo dibuja tracking-service al vuelo
 * (no se genera ni se guarda desde acá).
 */
export function RaspaQrCard({ slug, image, link, loading, notActive, error }: Props) {
  return (
    <Paper variant="outlined"
sx={qrCardSx}>
      <CardBanner label="QR Raspa y gana (impreso)"
role={RASPA_ROLE} />
      <Box p={2.5}
flex={1}
display="flex"
flexDirection="column">
        <Box display="flex"
justifyContent="center"
mb={2.5}>
          <QrFrame src={image}
loading={loading}
role={RASPA_ROLE} />
        </Box>
        {/* Sin juego activo el link no lleva a nada: no se muestra. */}
        {image && <LinkField href={link} />}
        <Box flex={1} />
        {!loading && !slug && (
          <Alert severity="info"
sx={{ mb: 1.5, borderRadius: 2 }}>
            Esta tienda necesita un slug para tener su QR de Raspa y gana.
          </Alert>
        )}
        {notActive && (
          <Alert severity="warning"
sx={{ mb: 1.5, borderRadius: 2 }}>
            Esta tienda no tiene Raspa y gana activo: actívalo en la sección Juegos antes de imprimir.
          </Alert>
        )}
        {error && (
          <Alert severity="error"
sx={{ mb: 1.5, borderRadius: 2 }}>
            No se pudo obtener el QR. Usa «Refrescar todo» para reintentar.
          </Alert>
        )}
        {image && (
          <Stack direction="row"
justifyContent="flex-end">
            <Button
              size="small"
              variant="outlined"
              color={RASPA_ROLE}
              startIcon={<DownloadRounded />}
              component="a"
              href={image}
              download={`raspa-y-gana-${slug}.png`}
              sx={{ borderRadius: 2, textTransform: 'none' }}
            >
              Descargar
            </Button>
          </Stack>
        )}
      </Box>
    </Paper>
  );
}
