'use client';

/**
 * Piezas de layout del tab Circular & Listas: todas las secciones se leen igual
 * (número de paso + título + una línea de ayuda + acciones a la derecha).
 * Colores planos del tema, sin degradados. Los textos de ayuda van en body2: el
 * `caption` del tema es MAYÚSCULAS y en párrafos largos no se lee.
 */
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import {
  alpha,
  Box,
  Button,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Typography,
  type PaperProps,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { kitButton, PANEL, panelBorder } from '../../panel-kit';

export type MoreMenuItem = {
  label: string;
  /** Una línea de ayuda debajo del rótulo (lo que antes iba en el tooltip). */
  hint?: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
};

/**
 * "Más acciones": las operaciones secundarias de un bloque en un solo menú, para que a la
 * vista quede UNA acción principal. Antes cada tarjeta tenía 4–7 botones en fila.
 */
export function MoreMenu({
  items,
  label = 'Más acciones',
}: {
  items: MoreMenuItem[];
  label?: string;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <>
      <Button
        startIcon={<MoreHorizRoundedIcon />}
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        sx={kitButton.outline}
      >
        {label}
      </Button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        slotProps={{ paper: { sx: { maxWidth: 360 } } }}
      >
        {visible.map((it) => (
          <MenuItem
            key={it.label}
            disabled={it.disabled}
            onClick={() => {
              setAnchor(null);
              it.onClick();
            }}
            sx={{ alignItems: 'flex-start', whiteSpace: 'normal', py: 1 }}
          >
            <ListItemText
              primary={it.label}
              secondary={it.hint}
              primaryTypographyProps={{
                fontSize: 13.5,
                fontWeight: 600,
                color: it.danger ? 'error.main' : 'text.primary',
              }}
              secondaryTypographyProps={{
                sx: { fontSize: 12.5, textTransform: 'none', letterSpacing: 0 },
              }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function SectionHeader({
  step,
  title,
  description,
  action,
}: {
  step: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      alignItems={{ sm: 'center' }}
      justifyContent="space-between"
      gap={1.5}
    >
      <Stack
        direction="row"
        alignItems="flex-start"
        gap={1.5}
        sx={{ minWidth: 0 }}
      >
        <Box
          aria-hidden
          sx={{
            width: 28,
            height: 28,
            mt: 0.25,
            flexShrink: 0,
            borderRadius: 1.5,
            display: 'grid',
            placeItems: 'center',
            fontSize: 13,
            fontWeight: 800,
            color: 'primary.main',
            bgcolor: (t) => alpha(t.palette.primary.main, 0.1),
          }}
        >
          {step}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.3 }}
          >
            {title}
          </Typography>
          {description && (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45 }}>
              {description}
            </Typography>
          )}
        </Box>
      </Stack>
      {action && (
        <Stack
          direction="row"
          gap={1}
          flexWrap="wrap"
          sx={{ flexShrink: 0 }}
        >
          {action}
        </Stack>
      )}
    </Stack>
  );
}

/** Tarjeta base: borde fino, radio grande, fondo plano. */
export function Surface({ sx, children, ...rest }: PaperProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, md: 2.25 },
        borderRadius: `${PANEL.radiusCard}px`,
        border: (t) => panelBorder(t),
        ...sx,
      }}
      {...rest}
    >
      {children}
    </Paper>
  );
}

/** Dato corto con ícono: "📅 20 sept → 27 sept", "📦 40 productos". */
export function Meta({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={0.5}
      sx={{
        color: 'text.secondary',
        '& svg': { fontSize: 16 },
        fontSize: 13.5,
        whiteSpace: 'nowrap',
      }}
    >
      {icon}
      <span>{children}</span>
    </Stack>
  );
}

/** Rótulo chico de subsección (sin mayúsculas forzadas). */
export function Label({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="body2"
      fontWeight={700}
      color="text.secondary"
      sx={{ mb: 1 }}
    >
      {children}
    </Typography>
  );
}

/**
 * Bloque plegado del diseño: un botón ancho con título y una línea que dice qué hay dentro.
 * El contenido lo pinta quien lo usa, debajo, cuando `open` es verdadero.
 */
export function FoldButton({
  title,
  hint,
  open,
  onClick,
}: {
  title: string;
  hint?: string;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      aria-expanded={open}
      onClick={onClick}
      sx={{
        minHeight: 56,
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        textAlign: 'left',
        px: 2.25,
        py: 1.25,
        borderRadius: `${PANEL.radiusKpi}px`,
        border: '1px solid',
        borderColor: open ? 'primary.main' : 'divider',
        bgcolor: 'background.paper',
        color: 'text.primary',
        fontFamily: 'inherit',
        cursor: 'pointer',
        transition: 'border-color .15s',
        '&:hover': { borderColor: open ? 'primary.main' : 'text.disabled' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontSize: 14, fontWeight: 700 }}>{title}</Box>
        {hint && <Box sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25 }}>{hint}</Box>}
      </Box>
      <Box
        aria-hidden
        sx={{ fontSize: 12.5, fontWeight: 700, color: open ? 'primary.main' : 'text.secondary' }}
      >
        {open ? 'Cerrar' : 'Abrir'}
      </Box>
    </Box>
  );
}

/** Rejilla de bloques plegados: dos por fila en escritorio, uno en teléfono. */
export function FoldGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
        gap: 1.5,
      }}
    >
      {children}
    </Box>
  );
}
