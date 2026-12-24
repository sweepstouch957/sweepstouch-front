'use client';

import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import type { FC } from 'react';
import { kitButton } from './panel-kit';

interface Props {
  /** Sólo cuando el menú lateral no lo muestra (teléfono o menú angosto): ahí ya está completo. */
  storeName?: string;
  /** Dentro de un formulario de creación la flecha vuelve a la lista de campañas. */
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

const NEW_TAB = <OpenInNewRoundedIcon sx={{ fontSize: '15px !important', color: 'text.disabled' }} />;

/** Texto que se toca, sin caja: en esta barra nada compite con el botón de la sección. */
const quietSx = {
  ...kitButton.outline,
  minHeight: 34,
  px: 1.25,
  border: 'none',
  borderRadius: '10px',
  bgcolor: 'transparent',
  color: 'text.secondary',
  fontSize: 13,
  '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
} as const;

/** Las dos salidas van juntas en una sola caja: se leen como un grupo, no como dos botones más. */
const exitSx = { ...quietSx, borderRadius: 0, color: 'text.primary' } as const;

/**
 * Barra superior del panel de tienda (Store Info 3.0): a la izquierda, volver; a la
 * derecha, la ayuda y las salidas a Kiosko y Merchant. El nombre de la tienda vive en
 * el menú lateral y el título y el botón principal (el único rosado), en la sección.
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
      gap: 1,
      minHeight: 52,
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
        sx={{ ...kitButton.outline, minHeight: 36, px: 0, width: 36 }}
      >
        <MenuRoundedIcon sx={{ fontSize: 20 }} />
      </IconButton>
    )}

    <Button
      onClick={isCreating ? onViewCampaigns : onBack}
      aria-label={isCreating ? 'Volver a campañas' : 'Volver a tiendas'}
      startIcon={<ChevronLeftRoundedIcon />}
      sx={{ ...quietSx, ml: -1, '& .MuiButton-startIcon': { mr: 0.25 } }}
    >
      {isCreating ? 'Campañas' : 'Tiendas'}
    </Button>

    {storeName && (
      <Typography
        noWrap
        title={storeName}
        sx={{
          flex: '1 1 120px',
          minWidth: 0,
          pl: 1.5,
          borderLeft: '1px solid',
          borderColor: 'divider',
          fontSize: 13.5,
          fontWeight: 700,
        }}
      >
        {storeName}
      </Typography>
    )}

    <Box sx={{ flex: '1 1 0' }} />

    {onOpenGuide && (
      <Button
        onClick={onOpenGuide}
        startIcon={<HelpOutlineRoundedIcon sx={{ fontSize: '17px !important' }} />}
        sx={quietSx}
      >
        ¿Cómo se usa?
      </Button>
    )}

    <Box
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Button
        onClick={onOpenKiosk}
        endIcon={NEW_TAB}
        sx={exitSx}
      >
        Abrir Kiosko
      </Button>
      <Box
        aria-hidden
        sx={{ width: '1px', bgcolor: 'divider' }}
      />
      <Tooltip title={merchantBlocked || ''}>
        <Box
          component="span"
          sx={{ display: 'flex' }}
        >
          <Button
            onClick={onOpenMerchant}
            disabled={!!merchantBlocked}
            endIcon={NEW_TAB}
            sx={exitSx}
          >
            Abrir Merchant
          </Button>
        </Box>
      </Tooltip>
    </Box>
  </Box>
);
