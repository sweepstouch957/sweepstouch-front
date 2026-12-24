// src/components/application-ui/content-shells/store-managment/store-sidebar.tsx
'use client';

import { useAuth } from '@/hooks/use-auth';
import { selectHasUnsaved, useStoreManagementStore } from '@/slices/store_managment';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import {
  alpha,
  Box,
  Drawer,
  IconButton,
  InputBase,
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
import { useEffect, useMemo, useState } from 'react';
import { Scrollbar } from 'src/components/base/scrollbar';
import { groupsForRole } from './sections';
import { StoreSidebarItem } from './store-sidebar-item';

interface StoreSidebarProps {
  parentContainer?: HTMLDivElement | null;
  /** Sección de la URL (`?tag=`): la que se marca como activa. */
  activeSection: string;
  /** Clic en otra sección con cambios sin guardar: el panel pregunta antes de salir. */
  onLeaveSection?: (id: string) => void;
  storeName?: string;
  image?: string;
  /** `undefined` mientras la tienda carga: no se afirma ni activa ni inactiva. */
  active?: boolean;
  /** Clientes suscritos de la tienda. */
  customers?: number;
  /** Número o código corto por el que salen sus mensajes. */
  sender?: string;
  /**
   * Conteos por sección. Los pasa el panel desde el `store` que ya tiene
   * cargado: el menú se monta en cada sección, y pedirlos acá serían tres
   * consultas por render para un número al lado de una etiqueta.
   */
  counts?: Partial<Record<string, number>>;
}

/** 51 498 → "51.5k". Un número largo junto a la etiqueta la parte en dos renglones. */
function shortCount(n?: number): string | undefined {
  if (n === undefined || n === null) return undefined;
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}

/** Sin tildes ni mayúsculas, para que "facturacion" encuentre "Facturación". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const StoreSidebar: FC<StoreSidebarProps> = ({
  parentContainer,
  activeSection,
  onLeaveSection,
  storeName,
  image,
  active,
  customers,
  sender,
  counts,
}) => {
  const theme = useTheme();
  const lgUp = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'));
  const { user } = useAuth();
  const [query, setQuery] = useState('');

  const sidebarOpen = useStoreManagementStore((s) => s.sidebarOpen);
  const openSidebar = useStoreManagementStore((s) => s.openSidebar);
  const closeSidebar = useStoreManagementStore((s) => s.closeSidebar);
  // Menú angosto en escritorio: en el catálogo o el formulario de campaña ese ancho
  // hace falta. Se recuerda entre visitas. En el cajón del teléfono no aplica.
  const collapsed = useStoreManagementStore((s) => s.collapsed) && lgUp;
  const toggleCollapsed = useStoreManagementStore((s) => s.toggleCollapsed);
  useEffect(() => {
    void useStoreManagementStore.persist.rehydrate();
  }, []);

  const groups = useMemo(() => {
    const all = groupsForRole(user?.role);
    const q = plain(query.trim());
    if (!q || collapsed) return all;
    return all
      .map((g) => ({ ...g, items: g.items.filter((s) => plain(s.label).includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [user?.role, query, collapsed]);


  const logo = (
    <Box
      sx={{
        width: 40,
        height: 40,
        borderRadius: '12px',
        flexShrink: 0,
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        color: 'primary.main',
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
        <StorefrontRoundedIcon sx={{ fontSize: 22 }} />
      )}
    </Box>
  );

  const collapseButton = lgUp && (
    <Tooltip title={collapsed ? 'Expandir menú' : 'Colapsar menú'}>
      <IconButton
        size="small"
        onClick={toggleCollapsed}
        aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        sx={{
          width: 32,
          height: 32,
          flexShrink: 0,
          color: 'text.secondary',
          '&:hover': { color: 'primary.main' },
        }}
      >
        <ChevronLeftRoundedIcon
          sx={{ fontSize: 20, transform: collapsed ? 'rotate(180deg)' : 'none' }}
        />
      </IconButton>
    </Tooltip>
  );

  const stat = (label: string, value: string) => (
    <Stack
      direction="row"
      justifyContent="space-between"
      gap={1}
      sx={{ fontSize: 12.5 }}
    >
      <Box
        component="span"
        sx={{ color: 'text.secondary' }}
      >
        {label}
      </Box>
      <Box
        component="span"
        sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </Box>
    </Stack>
  );

  const sidebarContent = (
    <Box sx={{ p: collapsed ? 1 : 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {collapsed ? (
        <Stack
          alignItems="center"
          gap={1}
        >
          {logo}
          {collapseButton}
        </Stack>
      ) : (
        // La tienda en la que se está parado: nombre completo, estado y sus dos números.
        <Box
          sx={{
            borderRadius: '16px',
            p: 1.5,
            bgcolor: 'background.default',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            gap={1.25}
          >
            {logo}
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                title={storeName}
                sx={{
                  fontSize: 13.5,
                  fontWeight: 700,
                  lineHeight: 1.3,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  overflowWrap: 'anywhere',
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {storeName || 'Tienda'}
              </Typography>
              {active !== undefined && (
                <Stack
                  direction="row"
                  alignItems="center"
                  gap={0.75}
                  sx={{
                    mt: 0.25,
                    fontSize: 12,
                    fontWeight: 600,
                    color: active ? 'success.main' : 'warning.dark',
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'currentColor' }}
                  />
                  {active ? 'Activa' : 'Inactiva'}
                </Stack>
              )}
            </Box>
            {collapseButton}
          </Stack>
          <Box
            sx={{
              display: 'grid',
              gap: 0.5,
              mt: 1.25,
              pt: 1.25,
              borderTop: '1px solid',
              borderColor: 'divider',
            }}
          >
            {stat('Clientes', customers === undefined ? '—' : customers.toLocaleString('en-US'))}
            {stat('Envía por', sender || '—')}
          </Box>
        </Box>
      )}

      {!collapsed && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            height: 38,
            px: 1.5,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.default',
            '&:focus-within': { borderColor: 'primary.main' },
          }}
        >
          <SearchRoundedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
          <InputBase
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar sección…"
            inputProps={{ 'aria-label': 'Buscar sección', type: 'search' }}
            sx={{ flex: 1, fontSize: 13.5 }}
          />
        </Box>
      )}

      {groups.map((group) => (
        <Box key={group.title}>
          {collapsed ? (
            // Sin rótulo no hay grupos a la vista: una línea los separa igual.
            <Box sx={{ height: '1px', bgcolor: 'divider', mx: 1, mb: 1 }} />
          ) : (
            <Typography
              sx={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'text.secondary',
                px: 1.25,
                pb: 0.75,
              }}
            >
              {group.title}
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

      {groups.length === 0 && (
        <Typography
          sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'background.default', fontSize: 13, color: 'text.secondary' }}
        >
          Ninguna sección coincide. Prueba con otra palabra.
        </Typography>
      )}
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
            borderRight: '1px solid',
            borderColor: 'divider',
            width: collapsed ? 64 : 256,
            transition: 'width .2s ease-out',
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
        sx: { width: 288, pointerEvents: 'auto', position: 'absolute', boxShadow: theme.shadows[24] },
      }}
      ModalProps={{
        BackdropProps: { sx: { bgcolor: alpha(theme.palette.neutral[900], 0.5) } },
      }}
    >
      <Scrollbar>{sidebarContent}</Scrollbar>
    </SwipeableDrawer>
  );
};
