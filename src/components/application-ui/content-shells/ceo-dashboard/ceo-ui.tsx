'use client';

/**
 * Piezas compartidas del Tablero del CEO. Dos reglas del documento viven acá:
 *  1. Cada cifra muestra su fuente y la fecha de la última actualización  → <SourceNote>.
 *  2. Lo estimado se rotula como tal y nunca se mezcla con lo real        → <EstimatedChip>.
 */
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { memo, type ReactNode } from 'react';
import { dateTime } from './constants';

export const SourceNote = memo(function SourceNote({
  source,
  asOf,
}: {
  source: string;
  asOf?: string;
}) {
  return (
    <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.4 }}>
      Fuente: {source}
      {asOf ? ` · actualizado ${dateTime(asOf)}` : ''}
    </Typography>
  );
});

export const EstimatedChip = memo(function EstimatedChip({ title }: { title?: string }) {
  return (
    <Tooltip
      title={
        title ||
        'No hay factura de este mes: se calcula con el volumen enviado y las tarifas de la última factura detallada.'
      }
    >
      <Chip
        size="small"
        color="warning"
        variant="outlined"
        label="Estimado"
        sx={{ height: 20, fontSize: 11, fontWeight: 700 }}
      />
    </Tooltip>
  );
});

/** Tarjeta con una cifra principal. Con `onClick` abre la pantalla de detalle. */
export const StatCard = memo(function StatCard({
  label,
  value,
  hint,
  change,
  avgChange,
  estimated,
  source,
  asOf,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  /** Texto del cambio frente al mes anterior, ya con signo. */
  change?: string | null;
  /** Cambio contra el promedio de los 3 meses anteriores, ya con signo: renglón chico. */
  avgChange?: string | null;
  estimated?: boolean;
  source?: string;
  asOf?: string;
  onClick?: () => void;
}) {
  const body = (
    <CardContent sx={{ height: '100%' }}>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ minHeight: 22 }}
      >
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ letterSpacing: 1, lineHeight: 1.6 }}
        >
          {label}
        </Typography>
        {estimated && <EstimatedChip />}
      </Stack>
      <Typography
        variant="h4"
        fontWeight={800}
        sx={{ lineHeight: 1.2, wordBreak: 'break-word' }}
      >
        {value}
      </Typography>
      <Stack
        direction="row"
        alignItems="baseline"
        gap={1}
        flexWrap="wrap"
        sx={{ mb: 0.5 }}
      >
        {change && (
          <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
            {change}{' '}
            <Box
              component="span"
              sx={{ fontWeight: 400, color: 'text.secondary' }}
            >
              vs mes anterior
            </Box>
          </Typography>
        )}
        {hint && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{hint}</Typography>}
      </Stack>
      {avgChange && (
        <Typography sx={{ fontSize: 11.5, mb: 0.5 }}>
          <Box
            component="span"
            sx={{
              fontWeight: 700,
              color: avgChange.startsWith('-') ? 'error.main' : 'success.main',
            }}
          >
            {avgChange}
          </Box>{' '}
          <Box
            component="span"
            sx={{ color: 'text.secondary' }}
          >
            vs prom. 3 meses
          </Box>
        </Typography>
      )}
      {source && (
        <SourceNote
          source={source}
          asOf={asOf}
        />
      )}
    </CardContent>
  );
  return (
    <Card
      variant="outlined"
      sx={{ borderRadius: 3, height: '100%' }}
    >
      {onClick ? (
        <CardActionArea
          onClick={onClick}
          sx={{ height: '100%' }}
        >
          {body}
        </CardActionArea>
      ) : (
        body
      )}
    </Card>
  );
});

/** Marco de una gráfica o tabla: título, bajada, acción a la derecha y fuente al pie. */
export function Panel({
  title,
  subtitle,
  action,
  source,
  asOf,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  source?: string;
  asOf?: string;
  children: ReactNode;
}) {
  return (
    <Card
      variant="outlined"
      sx={{ borderRadius: 3, height: '100%' }}
    >
      <CardContent>
        <Stack
          direction="row"
          alignItems="flex-start"
          gap={2}
          flexWrap="wrap"
          sx={{ mb: 1 }}
        >
          <Box sx={{ flex: 1, minWidth: 180 }}>
            <Typography
              variant="subtitle1"
              fontWeight={700}
            >
              {title}
            </Typography>
            {subtitle && (
              <Typography
                variant="caption"
                color="text.secondary"
              >
                {subtitle}
              </Typography>
            )}
          </Box>
          {action}
        </Stack>
        {children}
        {source && (
          <Box sx={{ mt: 1.5 }}>
            <SourceNote
              source={source}
              asOf={asOf}
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

/** Dato que la plataforma todavía no tiene: se dice, no se inventa. */
export function PendingNote({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        border: '1px dashed',
        borderColor: 'divider',
        fontSize: 12.5,
        color: 'text.secondary',
      }}
    >
      <b>Pendiente:</b> {children}
    </Box>
  );
}

export const ScreenSkeleton = () => (
  <Skeleton
    variant="rounded"
    height={460}
    sx={{ borderRadius: 3 }}
  />
);
