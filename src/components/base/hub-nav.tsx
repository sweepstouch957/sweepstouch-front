'use client';

/**
 * Pestañas entre las pantallas de un mismo módulo. Sale sola arriba de cada página
 * que pertenece a un módulo del menú (Tiendas: Listado · Mapa · Marcas…), así se
 * salta entre pantallas hermanas sin volver a la barra lateral. Se alimenta del
 * mismo menú: no hay que registrar nada por página.
 *
 * Las pantallas que comparten fila en el menú ("RCS": Monitoreo · Matriz) son una sola
 * pestaña; entre ellas se cambia con el botón doble de la derecha.
 */
import { RouterLink } from '@/components/base/router-link';
import { usePathname } from '@/hooks/use-pathname';
import type { MenuItem } from '@/router/menuItem';
import { currentModule, menuModules, type NavPage } from '@/router/nav';
import { Box, ButtonBase, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useMemo } from 'react';

function GroupSwitch({ pages, route }: { pages: NavPage[]; route: string }) {
  return (
    <Stack
      direction="row"
      role="group"
      aria-label={pages[0].group}
      sx={{
        flexShrink: 0,
        ml: { md: 'auto' },
        my: { xs: 0.75, md: 0 },
        p: '3px',
        borderRadius: 2.5,
        bgcolor: 'action.hover',
      }}
    >
      {pages.map((p) => {
        const active = p.route === route;
        return (
          <ButtonBase
            key={p.route}
            component={RouterLink}
            href={p.route}
            aria-current={active ? 'page' : undefined}
            sx={{
              flex: { xs: 1, md: 'none' },
              px: 1.5,
              minHeight: { xs: 40, md: 30 },
              borderRadius: 2,
              fontSize: 12.5,
              fontWeight: active ? 700 : 600,
              color: active ? 'primary.main' : 'text.secondary',
              bgcolor: active ? 'background.paper' : 'transparent',
              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.12)' : 'none',
              '&:hover': { color: 'primary.main' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
          >
            {p.title}
          </ButtonBase>
        );
      })}
    </Stack>
  );
}

export default function HubNav({ menuItems }: { menuItems: MenuItem[] }) {
  const pathname = usePathname();
  const modules = useMemo(() => menuModules(menuItems), [menuItems]);
  const here = currentModule(pathname, modules);

  // Un módulo de una sola página no tiene hermanas a las que saltar.
  if (!here || here.module.pages.length < 2) return null;
  const { module, route } = here;

  const group = module.pages.find((p) => p.route === route)?.group;
  const siblings = group ? module.pages.filter((p) => p.group === group) : [];
  // Una pestaña por fila del menú: del grupo sale la primera, con el nombre del grupo.
  const tabs = module.pages.filter((p, i, all) => !p.group || all[i - 1]?.group !== p.group);

  return (
    <Box
      component="nav"
      aria-label={`Secciones de ${module.title}`}
      sx={{
        flexShrink: 0,
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        px: { xs: 1, md: 2.5 },
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        alignItems={{ xs: 'stretch', md: 'center' }}
        gap={{ xs: 0, md: 1.5 }}
        sx={{ minWidth: 0 }}
      >
        <Stack
          direction="row"
          alignItems="center"
          gap={0.75}
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexShrink: 0,
            pr: 1.5,
            borderRight: '1px solid',
            borderColor: 'divider',
            color: 'text.secondary',
            '& .MuiSvgIcon-root': { fontSize: 18 },
          }}
        >
          {module.icon}
          <Typography
            sx={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase' }}
          >
            {module.title}
          </Typography>
        </Stack>

        <Tabs
          value={siblings[0]?.route ?? route}
          variant="scrollable"
          // En el teléfono se desliza con el dedo: las flechas se comían dos pestañas.
          scrollButtons="auto"
          sx={{
            minHeight: 44,
            minWidth: 0,
            '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' },
          }}
        >
          {tabs.map((p) => (
            <Tab
              key={p.route}
              value={p.route}
              label={p.group ?? p.title}
              component={RouterLink}
              href={p.route}
              sx={{
                minHeight: 44,
                minWidth: 0,
                // El tema separa las pestañas con margen: aquí tienen que caber todas.
                '&&': { mx: 0, px: { xs: 1.25, lg: 1.1, xl: 1.5 } },
                fontSize: 13.5,
                fontWeight: 600,
                textTransform: 'none',
                '&.Mui-selected': { fontWeight: 800 },
              }}
            />
          ))}
        </Tabs>

        {siblings.length > 1 && (
          <GroupSwitch
            pages={siblings}
            route={route}
          />
        )}
      </Stack>
    </Box>
  );
}
