'use client';

import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import type { FC } from 'react';
import { kitButton } from './panel-kit';

interface Props {
  storeName?: string;
  /** Dentro de un formulario de creación se ofrece volver a la lista. */
  isCreating: boolean;
  /** En pantallas chicas el menú de secciones es un cajón: este botón lo abre. */
  onOpenMenu?: () => void;
  onBack: () => void;
  onViewCampaigns: () => void;
  /** Abre la guía de la sección. Sin guía, el botón no aparece. */
  onOpenGuide?: () => void;
  onOpenKiosk: () => void;
  onOpenMerchant: () => void;
  /** Por qué no se puede abrir Merchant; vacío si se puede. */
  merchantBlocked?: string;
}

const NEW_TAB = <OpenInNewRoundedIcon sx={{ fontSize: '16px !important' }} />;

/** Texto que se toca, sin caja: en esta barra nada compite con el botón de la sección. */
const quietSx = {
  ...kitButton.outline,
  minHeight: 36,
  px: 1,
  border: 'none',
  bgcolor: 'transparent',
  color: 'text.secondary',
} as const;

const exitSx = { ...kitButton.outline, minHeight: 36 } as const;

/**
 * Barra superior del panel de tienda (Store Info 3.0): volver al listado, qué tienda
 * es y las salidas a Kiosko y Merchant. Una sola fila tranquila: el título de la
 * sección y su botón principal (el único rosado) viven en la cabecera de la sección.
 */
export const StoreManagementHeader: FC<Props> = ({
  storeName,
  isCreating,
  onOpenMenu,
  onBack,
  onViewCampaigns,
  onOpenGuide,
  onOpenKiosk,
  onOpenMerchant,
  merchantBlocked,
}) => (
  <Box
    component="header"
    sx={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 1.25,
      px: { xs: 2, md: 4 },
      py: 0.75,
      bgcolor: 'background.paper',
      borderBottom: '1px solid',
      borderColor: 'divider',
    }}
  >
    {onOpenMenu && (
      <IconButton
        onClick={onOpenMenu}
        aria-label="Abrir menú de secciones"
        sx={{ ...kitButton.outline, px: 0, width: 40 }}
      >
        <MenuRoundedIcon />
      </IconButton>
    )}

    <Button
      onClick={onBack}
      aria-label="Volver a tiendas"
      startIcon={<ChevronLeftRoundedIcon />}
      sx={quietSx}
    >
      Tiendas
    </Button>

    <Typography
      noWrap
      title={storeName}
      sx={{
        flex: '1 1 160px',
        minWidth: 0,
        pl: 1.5,
        borderLeft: '1px solid',
        borderColor: 'divider',
        fontSize: 14,
        fontWeight: 700,
      }}
    >
      {storeName}
    </Typography>

    {isCreating && (
      <Button
        onClick={onViewCampaigns}
        sx={exitSx}
      >
        Ver campañas
      </Button>
    )}

    {onOpenGuide && (
      <Button
        onClick={onOpenGuide}
        startIcon={<HelpOutlineRoundedIcon />}
        sx={quietSx}
      >
        ¿Cómo se usa?
      </Button>
    )}

    <Button
      onClick={onOpenKiosk}
      endIcon={NEW_TAB}
      sx={exitSx}
    >
      Abrir Kiosko
    </Button>

    <Tooltip title={merchantBlocked || ''}>
      <span>
        <Button
          onClick={onOpenMerchant}
          disabled={!!merchantBlocked}
          endIcon={NEW_TAB}
          sx={exitSx}
        >
          Abrir Merchant
        </Button>
      </span>
    </Tooltip>
  </Box>
);
