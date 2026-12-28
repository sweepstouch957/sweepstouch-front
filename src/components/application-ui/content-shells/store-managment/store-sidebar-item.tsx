import { alpha, Box, ListItemButton, Tooltip, Typography } from '@mui/material';
import type { FC } from 'react';
import { RouterLink } from 'src/components/base/router-link';

interface StoreSidebarItemProps {
  section: {
    id: string;
    label: string;
    icon?: React.ReactNode;
    /** Dato al final de la fila: "6", "57k". Sólo si aporta. */
    meta?: string;
  };
  active?: boolean;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Rail angosto: sólo el icono, centrado, y el nombre en el tooltip. */
  collapsed?: boolean;
}

/**
 * Fila del menú de secciones (Store Info 3.0): 44px de alto para acertarle sin
 * apuntar, nombre completo en letra legible y el color sólo en la que está activa.
 */
export const StoreSidebarItem: FC<StoreSidebarItemProps> = ({
  section,
  active,
  onClick,
  collapsed,
}) => (
  <Tooltip
    title={collapsed ? section.label : ''}
    placement="right"
  >
    <ListItemButton
      selected={active}
      component={RouterLink}
      href={`?tag=${section.id}`}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      sx={(theme) => ({
        borderRadius: '12px',
        minHeight: 38,
        px: collapsed ? 0 : 1.5,
        py: 0.5,
        gap: collapsed ? 0 : 1.25,
        justifyContent: collapsed ? 'center' : 'flex-start',
        mb: '2px',
        color: active ? theme.palette.primary.dark : theme.palette.text.primary,
        '&.Mui-selected, &.Mui-selected:hover': {
          bgcolor: alpha(theme.palette.primary.main, 0.1),
        },
        '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.05) },
        '& .MuiSvgIcon-root': {
          fontSize: 18,
          flexShrink: 0,
          color: active ? theme.palette.primary.main : theme.palette.text.secondary,
        },
      })}
    >
      {section.icon}
      {!collapsed && (
        <Typography
          sx={{ fontSize: 13.5, fontWeight: active ? 700 : 500, minWidth: 0, flex: 1, lineHeight: 1.25 }}
        >
          {section.label}
        </Typography>
      )}
      {!collapsed && section.meta && (
        <Box
          component="span"
          sx={(theme) => ({
            px: 1,
            py: '2px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 700,
            flexShrink: 0,
            color: active ? theme.palette.primary.dark : theme.palette.text.secondary,
            bgcolor: alpha(
              active ? theme.palette.primary.main : theme.palette.text.primary,
              active ? 0.14 : 0.07
            ),
          })}
        >
          {section.meta}
        </Box>
      )}
    </ListItemButton>
  </Tooltip>
);
