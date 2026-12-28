'use client';

import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { Alert, alpha, Box, Button, Collapse, Skeleton, Stack, Typography } from '@mui/material';
import { useId, useState, type ReactNode } from 'react';
import { kitButton, PanelCard, panelDivider } from '../../panel-kit';

/** Caja de texto de los dos formularios: radio 12 y letra de 13.5, como el diseño. */
export const inputSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5, bgcolor: 'background.paper' },
  '& .MuiFormHelperText-root': { mx: 0, mt: 0.5, fontSize: 12, lineHeight: 1.4 },
} as const;

/** Tabla del diseño: cabecera en versalitas chicas y filas separadas por una línea. */
export const tableSx = {
  minWidth: 640,
  '& th, & td': { px: 2.25, py: 1.4, fontSize: 13.5, borderBottomColor: 'divider' },
  '& thead th': {
    py: 1.1,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'text.secondary',
    whiteSpace: 'nowrap',
    bgcolor: (t: any) => alpha(t.palette.text.primary, 0.025),
  },
  '& tbody tr:last-of-type th, & tbody tr:last-of-type td': { borderBottom: 0 },
} as const;

export const CardTitle = ({ children }: { children: ReactNode }) => (
  <Typography
    component="h2"
    sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
  >
    {children}
  </Typography>
);

/** Rejilla de campos que se reacomoda sola: en teléfono queda en una columna. */
export const FieldsGrid = ({ min, children }: { min: number; children: ReactNode }) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`,
      gap: 1.75,
      alignItems: 'start',
    }}
  >
    {children}
  </Box>
);

/** Etiqueta arriba y el campo debajo. La etiqueta queda ligada al campo. */
export const FormField = ({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      component="label"
      htmlFor={htmlFor}
      sx={{ display: 'block', mb: 0.75, fontSize: 12, fontWeight: 700 }}
    >
      {label}
    </Typography>
    {children}
  </Box>
);

/** El estado del programa y sus números, lado a lado; en pantallas chicas, uno bajo el otro. */
export const ProgramSummary = ({ children }: { children: ReactNode }) => (
  <Box
    sx={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'stretch',
      gap: 1.5,
      '& > *': { minWidth: 0 },
    }}
  >
    {children}
  </Box>
);

/** Envuelve la `StatRow` para que sus números tengan el alto de la tarjeta de estado. */
export const ProgramStats = ({ children }: { children: ReactNode }) => (
  <Box sx={{ flex: '2 1 560px', display: 'flex', '& > *': { flex: 1 } }}>{children}</Box>
);

/** Aviso de que algo no cargó, siempre con la salida al lado: reintentar. */
export const RetryAlert = ({
  severity = 'error',
  children,
  onRetry,
}: {
  severity?: 'error' | 'warning';
  children: ReactNode;
  onRetry: () => void;
}) => (
  <Alert
    severity={severity}
    sx={{ borderRadius: '12px', fontSize: 13, alignItems: 'center' }}
    action={
      <Button
        color="inherit"
        size="small"
        onClick={onRetry}
        sx={{ textTransform: 'none', fontWeight: 700 }}
      >
        Reintentar
      </Button>
    }
  >
    {children}
  </Alert>
);

/** Mientras carga el programa: la misma silueta que tendrá la pestaña. */
export const RewardsSkeleton = () => (
  <Stack
    gap={2}
    aria-busy="true"
    aria-label="Cargando"
  >
    <Skeleton
      variant="rounded"
      height={88}
      sx={{ borderRadius: '18px' }}
    />
    <Skeleton
      variant="rounded"
      height={320}
      sx={{ borderRadius: '18px' }}
    />
  </Stack>
);

/**
 * Barra de guardar del diseño. Se queda pegada abajo mientras se recorre la
 * pestaña, así el botón está a la mano aunque el formulario quede lejos.
 */
export function SaveBar({
  formId,
  isDirty,
  saving,
  disabled,
}: {
  /** `id` del `<form>` que envía: la barra vive fuera de él. */
  formId: string;
  isDirty: boolean;
  saving: boolean;
  disabled?: boolean;
}) {
  return (
    <Box
      sx={{
        position: 'sticky',
        bottom: 12,
        zIndex: 2,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        px: 2.25,
        py: 1.5,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '14px',
        boxShadow: (t) => `0 6px 18px ${alpha(t.palette.text.primary, 0.06)}`,
      }}
    >
      <Typography sx={{ flex: '1 1 220px', minWidth: 0, fontSize: 13, color: 'text.secondary' }}>
        Activar o pausar guarda al instante. Lo demás se guarda con el botón.
      </Typography>
      {isDirty && !saving && (
        <Typography
          role="status"
          sx={{ fontSize: 12.5, fontWeight: 600, color: 'warning.dark' }}
        >
          Tienes cambios sin guardar.
        </Typography>
      )}
      <Button
        type="submit"
        form={formId}
        disabled={saving || disabled}
        sx={kitButton.primary}
      >
        {saving ? 'Guardando…' : 'Guardar cambios'}
      </Button>
    </Box>
  );
}

/**
 * Bloque plegado: lo que la tienda usa poco no ocupa pantalla hasta que se abre.
 * `card` lo pinta como tarjeta propia; sin él va dentro de otra tarjeta.
 */
export function Fold({
  title,
  hint,
  card = false,
  keepMounted = false,
  children,
}: {
  title: string;
  hint?: string;
  card?: boolean;
  /** Para campos de formulario: siguen en la página aunque el bloque esté cerrado. */
  keepMounted?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  const body = (
    <>
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((o) => !o)}
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: card ? 2.25 : 0,
          py: card ? 1.6 : 1.25,
          border: 0,
          bgcolor: 'transparent',
          color: 'inherit',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="span"
            sx={{ display: 'block', fontSize: card ? 14.5 : 13.5, fontWeight: 700 }}
          >
            {title}
          </Typography>
          {hint && (
            <Typography
              component="span"
              sx={{ display: 'block', mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}
            >
              {hint}
            </Typography>
          )}
        </Box>
        <ExpandMoreRounded
          sx={{
            color: 'text.secondary',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform .15s',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        />
      </Box>
      <Collapse
        in={open}
        unmountOnExit={!keepMounted}
        id={contentId}
      >
        {children}
      </Collapse>
    </>
  );

  if (card) return <PanelCard>{body}</PanelCard>;
  return (
    <Box sx={{ borderTop: '1px solid', borderColor: (t) => panelDivider(t) }}>{body}</Box>
  );
}
