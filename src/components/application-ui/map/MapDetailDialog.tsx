'use client';

import {
  PANEL,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import CloseIcon from '@mui/icons-material/Close';
import { Avatar, Box, Dialog, IconButton, Stack, Typography, useTheme } from '@mui/material';
import { useId, type ReactNode } from 'react';

type Props = {
  name: string;
  subtitle?: string;
  image?: string;
  status: { label: string; tone: 'success' | 'neutral' };
  /** Filas de datos (`DetailRow`). */
  children: ReactNode;
  /** Botones de abajo: uno principal como mucho. */
  actions: ReactNode;
  onClose: () => void;
};

/**
 * Ficha que se abre al tocar algo en el mapa: quién es, su estado, sus datos y
 * qué se puede hacer. Se monta sólo mientras está abierta.
 */
export function MapDetailDialog({
  name,
  subtitle,
  image,
  status,
  children,
  actions,
  onClose,
}: Props) {
  const titleId = useId();
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
      PaperProps={{ sx: { m: 2, borderRadius: `${PANEL.radiusCard}px` } }}
    >
      <Stack
        direction="row"
        alignItems="flex-start"
        gap={1.5}
        sx={{ px: 2.25, py: 1.75 }}
      >
        <Avatar
          src={image}
          alt=""
          sx={{ width: 48, height: 48 }}
        >
          {name.charAt(0)}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id={titleId}
            component="h2"
            sx={{ m: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.3, wordBreak: 'break-word' }}
          >
            {name}
          </Typography>
          {subtitle && (
            <Typography
              sx={{ fontSize: 12.5, color: 'text.secondary' }}
              noWrap
            >
              {subtitle}
            </Typography>
          )}
          <Box sx={{ mt: 0.5 }}>
            <StatusPill
              label={status.label}
              tone={status.tone}
            />
          </Box>
        </Box>
        <IconButton
          size="small"
          aria-label="Cerrar"
          onClick={onClose}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>

      {children}

      <Stack
        direction="row"
        flexWrap="wrap"
        gap={1}
        sx={{ px: 2.25, py: 1.75, borderTop: (theme) => `1px solid ${panelDivider(theme)}` }}
      >
        {actions}
      </Stack>
    </Dialog>
  );
}

/** Un dato de la ficha: qué es a la izquierda, el valor a la derecha. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="baseline"
      gap={2}
      sx={{ px: 2.25, py: 1.1, borderTop: `1px solid ${panelDivider(theme)}` }}
    >
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography
        sx={{
          minWidth: 0,
          fontSize: 13.5,
          fontWeight: 600,
          textAlign: 'right',
          wordBreak: 'break-word',
        }}
      >
        {children}
      </Typography>
    </Stack>
  );
}
