// src/components/application-ui/content-shells/store-managment/store-sidebar.tsx
'use client';

import { kioskUrl, kioskUrlByAccessCode, merchantSwitchUrl } from 'src/utils/sweepstouch-urls';

import { useAuth } from '@/hooks/use-auth';
import { selectHasUnsaved, useStoreManagementStore } from '@/slices/store_managment';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import KioskIcon from '@mui/icons-material/OpenInNewRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import WebIcon from '@mui/icons-material/Web';
import {
  alpha,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  Stack,
  SwipeableDrawer,
  Theme,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { FC } from 'react';
import { useEffect, useMemo } from 'react';
import { Scrollbar } from 'src/components/base/scrollbar';
import { groupsForRole } from './sections';
import { StoreSidebarItem } from './store-sidebar-item';

const NO_ACCESS_CODE = 'La tienda no tiene código de acceso';

interface StoreSidebarProps {
  parentContainer?: HTMLDivElement | null;
  /** Sección de la URL (`?tag=`): la que se marca como activa. */
  activeSection: string;
  /** Clic en otra sección con cambios sin guardar: el panel pregunta antes de salir. */
  onLeaveSection?: (id: string) => void;
  storeName?: string;
  image?: string;
  storeId: string;
  storeSlug?: string;
  /** Sin código de acceso no hay a qué Merchant entrar: el botón queda apagado. */
  accessCode?: string;
  /**
   * Conteos por sección. Los pasa el panel desde el `store` que ya tiene
   * cargado: el rail se monta en cada sección, y pedirlos acá serían tres
   * queries por render para un número al lado de una etiqueta.
   */
  counts?: Partial<Record<string, number>>;
}

/** 51 498 → "51.5k". Un número largo en una fila de 12px la parte. */
function shortCount(n?: number): string | undefined {
  if (n === undefined || n === null) return undefined;
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}

export const StoreSidebar: FC<StoreSidebarProps> = ({
  parentContainer,
  activeSection,
  onLeaveSection,
  storeName,
  image,
  storeId,
  storeSlug,
  accessCode,
  counts,
}) => {
  const theme = useTheme();
  const lgUp = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'));
  const { user } = useAuth();

  const sidebarOpen = useStoreManagementStore((s) => s.sidebarOpen);
  const openSidebar = useStoreManagementStore((s) => s.openSidebar);
  const closeSidebar = useStoreManagementStore((s) => s.closeSidebar);
  /**
   * Colapsar en desktop, como en el teléfono se cierra el cajón: hay pantallas (el catálogo
   * de productos, el formulario de campaña con su preview) donde esos 232px son la diferencia
   * entre leer una tabla y pelearse con ella. Se recuerda entre visitas.
   */
  // En el cajón del teléfono no hay rail angosto: siempre se ve completo.
  const collapsed = useStoreManagementStore((s) => s.collapsed) && lgUp;
  const toggleCollapsed = useStoreManagementStore((s) => s.toggleCollapsed);
  useEffect(() => {
    void useStoreManagementStore.persist.rehydrate();
  }, []);

  const visibleGroups = useMemo(() => groupsForRole(user?.role), [user?.role]);

  const openPortal = () => {
    if (accessCode) window.open(merchantSwitchUrl(accessCode), '_blank');
  };

  const openKiosk = () => {
    // Normalizar: quitar comas y "_" final (formato ConfigurationName de tablets)
    const cleanSlug = storeSlug ? storeSlug.replace(/,/g, '').replace(/_+$/, '') : null;
    window.open(cleanSlug ? kioskUrl(cleanSlug) : kioskUrlByAccessCode(storeId), '_blank');
  };

  const exitButtonSx = {
    textTransform: 'none',
    fontWeight: 700,
    borderRadius: 2.5,
    fontSize: 12,
    py: 0.85,
  } as const;

  const sidebarContent = (
    <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Identidad: mini-ficha, no un retrato. El nombre ya está en la cabecera. */}
      <Stack
        // Colapsada la barra mide 64px: en fila, logo + toggle no entran y el boton de
        // expandir quedaba recortado fuera del drawer (se cerraba y no se podia abrir).
        direction={collapsed ? 'column' : 'row'}
        alignItems="center"
        gap={1.25}
        sx={{
          px: collapsed ? 0 : 1,
          pb: 1.5,
          borderBottom: `1px solid ${alpha(theme.palette.text.primary, 0.06)}`,
        }}
      >
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: '10px',
            flexShrink: 0,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: alpha(theme.palette.primary.main, 0.1),
          }}
        >
          {image ? (
            <Box
              component="img"
              src={image}
              alt=""
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <StorefrontRoundedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
          )}
        </Box>
        {!collapsed && (
          <Box sx={{ minWidth: 0, lineHeight: 1.3, flex: 1 }}>
            <Typography
              sx={{ fontSize: 11.5, fontWeight: 750 }}
              noWrap
              title={storeName}
            >
              {storeName || 'Tienda'}
            </Typography>
            <Typography sx={{ fontSize: 10, color: 'text.secondary' }}>Secciones</Typography>
          </Box>
        )}
        {lgUp && (
          <Tooltip title={collapsed ? 'Expandir' : 'Colapsar'}>
            <IconButton
              size="small"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
              sx={{
                width: 28,
                height: 28,
                flexShrink: 0,
                bgcolor: 'background.paper',
                boxShadow: theme.shadows[1],
                '&:hover': { color: 'primary.main' },
              }}
            >
              <ChevronLeftRoundedIcon
                sx={{
                  fontSize: 18,
                  transition: 'transform .25s',
                  transform: collapsed ? 'rotate(180deg)' : 'none',
                }}
              />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {visibleGroups.map((group) => (
        <Box key={group.title}>
          {collapsed ? (
            // Sin rótulo no hay grupos a la vista: una línea los separa igual.
            <Box
              sx={{ height: '1px', bgcolor: alpha(theme.palette.text.primary, 0.08), mx: 1, my: 1 }}
            />
          ) : (
            <Typography
              sx={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: 1.2,
                color: 'text.disabled',
                px: 1.25,
                pb: 0.75,
                display: 'block',
              }}
            >
              {group.title.toUpperCase()}
            </Typography>
          )}
          <List disablePadding>
            {group.items.map((section) => (
              <StoreSidebarItem
                key={section.id}
                section={{ ...section, meta: shortCount(counts?.[section.id]) }}
                active={activeSection === section.id}
                collapsed={collapsed}
                onClick={(event) => {
                  closeSidebar();
                  // Con cambios sin guardar el enlace no navega: decide el panel, que pregunta.
                  const dirty = selectHasUnsaved(useStoreManagementStore.getState());
                  if (!dirty || section.id === activeSection || !onLeaveSection) return;
                  event.preventDefault();
                  onLeaveSection(section.id);
                }}
              />
            ))}
          </List>
        </Box>
      ))}

      {/* Salidas al exterior: abajo y discretas, no compiten con las secciones */}
      <Stack
        gap={0.75}
        alignItems={collapsed ? 'center' : 'stretch'}
        sx={{ pt: 1.5, borderTop: `1px solid ${alpha(theme.palette.text.primary, 0.06)}` }}
      >
        {collapsed ? (
          <>
            <Tooltip
              title={accessCode ? 'Abrir Merchant' : NO_ACCESS_CODE}
              placement="right"
            >
              <span>
                <IconButton
                  size="small"
                  color="primary"
                  aria-label="Abrir Merchant"
                  disabled={!accessCode}
                  onClick={openPortal}
                >
                  <WebIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip
              title="Abrir Kiosko"
              placement="right"
            >
              <IconButton
                size="small"
                aria-label="Abrir Kiosko"
                onClick={openKiosk}
              >
                <KioskIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <>
            <Tooltip title={accessCode ? '' : NO_ACCESS_CODE}>
              <span>
                <Button
                  fullWidth
                  variant="contained"
                  size="small"
                  disableElevation
                  disabled={!accessCode}
                  startIcon={<WebIcon sx={{ fontSize: '1rem !important' }} />}
                  onClick={openPortal}
                  sx={exitButtonSx}
                >
                  Abrir Merchant
                </Button>
              </span>
            </Tooltip>
            <Button
              fullWidth
              variant="outlined"
              size="small"
              startIcon={<KioskIcon sx={{ fontSize: '1rem !important' }} />}
              onClick={openKiosk}
              sx={exitButtonSx}
            >
              Abrir Kiosko
            </Button>
          </>
        )}
      </Stack>
    </Box>
  );

  if (lgUp) {
    return (
      <Drawer
        variant="permanent"
        anchor="left"
        open
        SlideProps={{ container: parentContainer }}
        PaperProps={{
          sx: {
            backgroundColor: 'background.paper',
            borderRight: `1px solid ${alpha(theme.palette.text.primary, 0.07)}`,
            width: collapsed ? 64 : 232,
            transition: 'width .25s cubic-bezier(.2,.8,.2,1)',
            overflowX: 'hidden',
            position: 'relative',
          },
        }}
      >
        <Scrollbar>{sidebarContent}</Scrollbar>
      </Drawer>
    );
  }

  return (
    <SwipeableDrawer
      variant="temporary"
      anchor="left"
      open={sidebarOpen}
      onClose={closeSidebar}
      onOpen={openSidebar}
      SlideProps={{ container: parentContainer }}
      PaperProps={{
        sx: {
          width: 280,
          pointerEvents: 'auto',
          position: 'absolute',
          boxShadow: theme.shadows[24],
        },
      }}
      ModalProps={{
        BackdropProps: {
          sx: {
            backdropFilter: 'blur(3px) !important',
            background: `linear-gradient(90deg, ${alpha(
              theme.palette.neutral[200],
              0.7
            )} 10%, ${alpha(theme.palette.neutral[900], 0.6)} 100%) !important`,
          },
        },
      }}
    >
      <Scrollbar>{sidebarContent}</Scrollbar>
    </SwipeableDrawer>
  );
};
