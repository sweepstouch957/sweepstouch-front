'use client';

import { copyToClipboard } from '@/utils/ui/store.page';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import TabletAndroidRounded from '@mui/icons-material/TabletAndroidRounded';
import { alpha, Box, Button, IconButton, Stack, Tooltip, useTheme } from '@mui/material';
import React from 'react';
import toast from 'react-hot-toast';

const openTab = (url: string) => window.open(url, '_blank', 'noopener');

const linkButtonSx = {
  height: 36,
  px: 1.75,
  borderRadius: '10px',
  textTransform: 'none' as const,
  fontWeight: 700,
  fontSize: 12.5,
};

/**
 * Botonera de la portada: los tres destinos de la tienda —panel del comerciante,
 * kiosko de piso y linktree público— en el orden en que se usan. El Linktree va
 * como combo con su URL a la vista: es un link que se manda a la tienda, y verlo
 * antes de copiarlo evita mandar el que no era.
 */
export default function HeroLinks({
  merchantUrl,
  kioskUrl,
  linktreeUrl,
}: {
  /** Portal del comerciante (con `?ac=` si la tienda tiene código; si no, el login). */
  merchantUrl: string;
  /** '' si la tienda no tiene slug. */
  kioskUrl: string;
  linktreeUrl: string;
}) {
  const theme = useTheme();

  return (
    <Stack
      direction="row"
      gap={1}
      useFlexGap
      flexWrap="wrap"
      alignItems="center"
      sx={{ mt: 1.5 }}
    >
      <Button
        variant="contained"
        disableElevation
        startIcon={<OpenInNewRounded sx={{ fontSize: 17 }} />}
        onClick={() => openTab(merchantUrl)}
        sx={linkButtonSx}
      >
        Abrir Merchant
      </Button>

      {/* Sin slug no hay URL de kiosko: abrirla dejaba una pestaña en blanco. */}
      <Tooltip title={kioskUrl ? '' : 'La tienda no tiene slug: todavía no hay kiosko'}>
        <span>
          <Button
            variant="outlined"
            disabled={!kioskUrl}
            startIcon={<TabletAndroidRounded sx={{ fontSize: 17, color: 'text.disabled' }} />}
            onClick={() => openTab(kioskUrl)}
            sx={{
              ...linkButtonSx,
              color: 'text.secondary',
              borderColor: 'divider',
              '&:hover': { borderColor: 'text.disabled', bgcolor: 'action.hover' },
            }}
          >
            Abrir Kiosko
          </Button>
        </span>
      </Tooltip>

      {linktreeUrl && (
        <Stack
          direction="row"
          alignItems="center"
          sx={{
            height: 36,
            borderRadius: '10px',
            border: `1px solid ${theme.palette.divider}`,
            overflow: 'hidden',
            maxWidth: 340,
            minWidth: 0,
          }}
        >
          <Box
            role="button"
            tabIndex={0}
            onClick={() => openTab(linktreeUrl)}
            onKeyDown={(event: React.KeyboardEvent) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openTab(linktreeUrl);
              }
            }}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.85,
              px: 1.4,
              height: '100%',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              flexShrink: 0,
              '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.04) },
            }}
          >
            <LinkRounded sx={{ fontSize: 17, color: 'success.main' }} />
            Linktree
          </Box>
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              px: 1.25,
              borderLeft: `1px solid ${theme.palette.divider}`,
              fontFamily: 'ui-monospace, Menlo, monospace',
              fontSize: 11.5,
              color: 'text.secondary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              display: { xs: 'none', sm: 'block' },
              lineHeight: '34px',
            }}
            title={linktreeUrl}
          >
            {linktreeUrl.replace(/^https?:\/\//, '')}
          </Box>
          <Tooltip
            title="Copiar link"
            arrow
          >
            <IconButton
              size="small"
              aria-label="Copiar link de Linktree"
              onClick={async () => {
                await copyToClipboard(linktreeUrl);
                toast.success('Link copiado');
              }}
              sx={{
                width: 34,
                height: '100%',
                borderRadius: 0,
                borderLeft: `1px solid ${theme.palette.divider}`,
                flexShrink: 0,
              }}
            >
              <ContentCopyRounded sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      )}
    </Stack>
  );
}
