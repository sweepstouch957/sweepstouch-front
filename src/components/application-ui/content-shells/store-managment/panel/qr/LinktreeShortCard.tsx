'use client';

import { useStoreById } from '@/hooks/fetching/stores/useStoreById';
import { shortLinkService } from '@/services/short-link.service';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import TrendingUpRounded from '@mui/icons-material/TrendingUpRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import toast from 'react-hot-toast';

/**
 * El link corto permanente de esta tienda: `swtrcs.com/s/XXXXXX` → su linktree.
 *
 * Es el mismo que resuelve `#linktreeShort` en una campaña, así que acá se ve
 * exactamente lo que le va a llegar al cliente por SMS — y cuántos clicks lleva.
 * Se crea solo la primera vez que se abre esta pantalla y no cambia nunca más.
 */
export function LinktreeShortCard({ storeId }: { storeId: string }) {
  const theme = useTheme();
  const { data: store } = useStoreById(storeId);
  const slug = store?.slug || undefined;

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['linktree-short-link', slug],
    queryFn: () => shortLinkService.forStore(slug as string),
    enabled: !!slug,
    staleTime: Infinity,
    retry: false,
  });

  const copy = async () => {
    if (!data?.shortUrl) return;
    try {
      await navigator.clipboard.writeText(data.shortUrl);
      toast.success('Link copiado');
    } catch {
      toast.error('No se pudo copiar el link');
    }
  };

  if (store && !slug) {
    return (
      <Alert severity="info"
sx={{ borderRadius: 2, mb: 3 }}>
        Esta tienda no tiene <b>slug</b>, así que todavía no tiene linktree ni link corto.
      </Alert>
    );
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 3,
        p: 2.5,
        mb: 3,
        borderColor: alpha(theme.palette.primary.main, 0.25),
        bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.08 : 0.04),
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
      >
        <Stack direction="row"
spacing={1.5}
alignItems="center"
sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'primary.main',
            }}
          >
            <LinkRounded />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              fontWeight={600}
              color="text.secondary"
              textTransform="uppercase"
              letterSpacing={0.6}
            >
              Link corto del linktree
            </Typography>

            {isPending ? (
              <Skeleton variant="text"
width={220}
height={28} />
            ) : isError ? (
              <Stack direction="row"
alignItems="center"
spacing={1}>
                <Typography variant="body2"
color="error">
                  No se pudo obtener el link
                </Typography>
                <Button size="small"
onClick={() => refetch()}
sx={{ textTransform: 'none' }}>
                  Reintentar
                </Button>
              </Stack>
            ) : (
              <Typography variant="h6"
fontWeight={700}
fontFamily="monospace"
noWrap>
                {data?.shortUrl.replace(/^https?:\/\//, '')}
              </Typography>
            )}

            <Typography variant="caption"
color="text.secondary"
noWrap
component="div"
title={data?.target}>
              {data?.target || `El destino es el linktree de ${store?.name || 'la tienda'}`}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row"
spacing={1}
alignItems="center"
flexShrink={0}>
          {/* Sin dato todavía (cargando o error) no se inventa un «0 clics». */}
          {data && (
            <Chip
              size="small"
              icon={<TrendingUpRounded />}
              label={`${data.hits.toLocaleString('es')} ${data.hits === 1 ? 'clic' : 'clics'}`}
              sx={{ fontWeight: 600 }}
            />
          )}
          <Tooltip title="Copiar link">
            <span>
              <IconButton onClick={copy}
disabled={!data?.shortUrl}>
                <ContentCopyRounded fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Abrir">
            <span>
              <IconButton
                href={data?.shortUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                disabled={!data?.shortUrl}
              >
                <OpenInNewRounded fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      <Typography variant="caption"
color="text.secondary"
sx={{ display: 'block', mt: 1.5 }}>
        Es el mismo link que reciben los clientes en las campañas (<code>#linktreeShort</code>): no
        cambia nunca, así que sirve impreso y en el perfil de redes.
      </Typography>
    </Paper>
  );
}
