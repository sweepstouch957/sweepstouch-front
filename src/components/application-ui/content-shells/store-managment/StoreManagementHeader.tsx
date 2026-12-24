'use client';

import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import { Box, Breadcrumbs, Button, IconButton, Link, Stack, Typography } from '@mui/material';
import type { FC } from 'react';
import { RouterLink } from 'src/components/base/router-link';

interface Props {
  storeName?: string;
  /** Nombre de la sección tal como se lee en el rail. */
  sectionLabel?: string;
  /** Modo dentro de la sección ("Nueva campaña"), si hay. */
  actionLabel?: string;
  storesHref: string;
  /** La barra de acciones de Campañas sólo va en Campañas. */
  showCampaignActions: boolean;
  /** Dentro de un formulario de creación sólo se ofrece volver a la lista. */
  isCreating: boolean;
  /** Mientras la tienda carga no se sabe si puede crear campañas. */
  actionsDisabled: boolean;
  onBack: () => void;
  onViewCampaigns: () => void;
  onCreateCampaign: () => void;
  onCreateRcs: () => void;
  onQuickOpen: () => void;
  onOpenMmsGenerator: () => void;
  /** Abre la guía de la sección. Sin guía, el botón no aparece. */
  onOpenGuide?: () => void;
}

export const StoreManagementHeader: FC<Props> = ({
  storeName,
  sectionLabel,
  actionLabel,
  storesHref,
  showCampaignActions,
  isCreating,
  actionsDisabled,
  onBack,
  onViewCampaigns,
  onCreateCampaign,
  onCreateRcs,
  onQuickOpen,
  onOpenMmsGenerator,
  onOpenGuide,
}) => (
  <Box
    px={{ xs: 2, md: 4 }}
    py={1.25}
    display="flex"
    alignItems="center"
    justifyContent="space-between"
    flexWrap="wrap"
    gap={2}
    sx={{ borderBottom: (t) => `1px solid ${t.palette.divider}`, mb: 1 }}
  >
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      minWidth={0}
    >
      <IconButton
        onClick={onBack}
        size="small"
        color="primary"
        aria-label="Volver a tiendas"
        sx={{
          border: (t) => `1px solid ${t.palette.divider}`,
          borderRadius: 1.5,
          flexShrink: 0,
        }}
      >
        <ArrowBackIosNewRoundedIcon sx={{ fontSize: 14 }} />
      </IconButton>

      <Breadcrumbs
        aria-label="Ruta"
        sx={{
          '& .MuiBreadcrumbs-ol': { flexWrap: 'nowrap' },
          '& .MuiBreadcrumbs-li': {
            overflow: 'hidden',
            maxWidth: { xs: 100, sm: 180, md: 'none' },
          },
        }}
      >
        <Link
          component={RouterLink}
          href={storesHref}
          // Misma salida que la flecha: pregunta si hay cambios sin guardar.
          onClick={(event) => {
            event.preventDefault();
            onBack();
          }}
          color="text.secondary"
          variant="body2"
          underline="hover"
          noWrap
        >
          Tiendas
        </Link>
        <Typography
          color="text.primary"
          variant="body2"
          fontWeight={500}
          noWrap
          sx={{ maxWidth: { xs: 120, sm: 220, md: 400 } }}
        >
          {storeName}
        </Typography>
        {sectionLabel && (
          <Typography
            color="primary"
            variant="body2"
            fontWeight={600}
            noWrap
          >
            {sectionLabel}
          </Typography>
        )}
        {actionLabel && (
          <Typography
            color="text.primary"
            variant="body2"
            noWrap
          >
            {actionLabel}
          </Typography>
        )}
      </Breadcrumbs>
    </Stack>

    <Stack
      direction="row"
      spacing={1.5}
      flexShrink={0}
      alignItems="center"
    >
      {onOpenGuide && (
        <Button
          size="small"
          color="inherit"
          startIcon={<HelpOutlineRoundedIcon fontSize="small" />}
          onClick={onOpenGuide}
          sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
        >
          ¿Cómo se usa?
        </Button>
      )}
    {showCampaignActions && (
      <Stack
        direction="row"
        spacing={1.5}
        flexShrink={0}
      >
        {isCreating ? (
          <Button
            variant="contained"
            color="secondary"
            onClick={onViewCampaigns}
            size="small"
          >
            Ver campañas
          </Button>
        ) : (
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<FlashOnRoundedIcon fontSize="small" />}
              onClick={onQuickOpen}
              disabled={actionsDisabled}
              aria-label="Crear campaña rápida"
              sx={{ borderStyle: 'dashed', px: 2 }}
            >
              Rápida
            </Button>

            <Button
              variant="contained"
              color="primary"
              size="small"
              startIcon={<ForumRoundedIcon fontSize="small" />}
              onClick={onCreateRcs}
              disabled={actionsDisabled}
              aria-label="Crear campaña RCS"
              sx={{ px: 2 }}
            >
              RCS
            </Button>

            <Button
              variant="outlined"
              color="secondary"
              size="small"
              startIcon={<MailOutlineRoundedIcon fontSize="small" />}
              onClick={onOpenMmsGenerator}
              disabled={actionsDisabled}
              sx={{ px: 2 }}
            >
              Generador MMS
            </Button>

            <Button
              variant="contained"
              size="small"
              startIcon={<AddCircleOutlineRoundedIcon fontSize="small" />}
              onClick={onCreateCampaign}
              disabled={actionsDisabled}
              sx={{ px: 2 }}
            >
              Crear campaña
            </Button>
          </>
        )}
      </Stack>
    )}
    </Stack>
  </Box>
);
