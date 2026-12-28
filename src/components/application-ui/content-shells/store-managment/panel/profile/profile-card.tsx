'use client';

import { alpha, Box, Typography, type Theme } from '@mui/material';
import { createContext, useContext, type ReactNode } from 'react';
import { kitButton, PanelCard, panelDivider } from '../../panel-kit';

/** Botones de la cabecera de una tarjeta: los del kit, un punto más bajos. */
export const cardButton = {
  outline: { ...kitButton.outline, minHeight: 34, px: 1.5, borderRadius: '10px', fontSize: 13 },
  primary: { ...kitButton.primary, minHeight: 34, px: 1.75, borderRadius: '10px', fontSize: 13 },
} as const;

const line = (theme: Theme) => `1px solid ${panelDivider(theme)}`;

const NOTE_TINT = { neutral: 0.03, warning: 0.1, error: 0.07 } as const;

/**
 * Tarjeta del perfil (diseño "Perfil"): título, una línea que dice qué es y la
 * acción a la derecha; adentro, filas clave → valor; al pie, una nota si hace falta.
 */
export function ProfileCard({
  title,
  hint,
  action,
  note,
  noteTone = 'neutral',
  danger = false,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  /** Aviso al pie: lo que hay que saber antes de tocar la tarjeta. */
  note?: ReactNode;
  noteTone?: keyof typeof NOTE_TINT;
  /** Zona sensible: el borde avisa antes de leer. */
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <PanelCard
      sx={danger ? { borderColor: (t: Theme) => alpha(t.palette.error.main, 0.45) } : undefined}
    >
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          px: 2.25,
          py: 1.5,
          borderBottom: line,
        }}
      >
        <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.3 }}
          >
            {title}
          </Typography>
          {hint && (
            <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.4 }}>
              {hint}
            </Typography>
          )}
        </Box>
        {action}
      </Box>

      {children}

      {note && (
        <Box
          sx={{
            px: 2.25,
            py: 1.25,
            borderTop: line,
            fontSize: 12.5,
            lineHeight: 1.5,
            color: 'text.secondary',
            bgcolor: (t: Theme) =>
              alpha(
                noteTone === 'neutral' ? t.palette.text.primary : t.palette[noteTone].main,
                NOTE_TINT[noteTone]
              ),
          }}
        >
          {note}
        </Box>
      )}
    </PanelCard>
  );
}

/** Las filas de una tarjeta, separadas por una línea fina. */
export function Rows({ children }: { children: ReactNode }) {
  return <Box sx={{ '& > * + *': { borderTop: line } }}>{children}</Box>;
}

/** La etiqueta de la fila, para que el campo de adentro se llame igual (lectores de pantalla). */
const RowLabel = createContext('');
export const useRowLabel = () => useContext(RowLabel);

/**
 * Una fila clave → valor: la etiqueta a la izquierda en texto normal y el dato a
 * la derecha. Sin dato se dice ("Sin registrar"), nunca queda un hueco.
 */
export function InfoRow({
  label,
  help,
  value,
  empty = 'Sin registrar',
  mono = false,
  wide = false,
  children,
}: {
  label: string;
  /** Aclaración corta bajo la etiqueta. */
  help?: string;
  value?: ReactNode;
  empty?: string;
  mono?: boolean;
  /** La derecha lleva un campo para escribir: ocupa el ancho que haya. */
  wide?: boolean;
  /** Contenido propio a la derecha (un campo, un estado, un enlace con copiar). */
  children?: ReactNode;
}) {
  const missing = value === undefined || value === null || value === '';
  return (
    <Box
      sx={{
        display: 'flex',
        // Con un campo adentro, en pantallas angostas el campo baja de renglón;
        // un dato para leer se queda siempre a la derecha de su etiqueta.
        flexWrap: wide ? 'wrap' : 'nowrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: 2,
        rowGap: 0.5,
        px: 2.25,
        py: 1,
        minHeight: 44,
      }}
    >
      <Box sx={{ minWidth: 0, maxWidth: wide ? '100%' : '60%' }}>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.4 }}>
          {label}
        </Typography>
        {help && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary', opacity: 0.85, lineHeight: 1.4 }}>
            {help}
          </Typography>
        )}
      </Box>
      <Box
        sx={{
          minWidth: 0,
          ml: 'auto',
          ...(wide
            ? { flex: '1 1 220px', maxWidth: 340, textAlign: 'left' }
            : { textAlign: 'right' }),
        }}
      >
        <RowLabel.Provider value={label}>
          {children ?? (
            <Typography
              sx={{
                fontSize: mono && !missing ? 13 : 13.5,
                fontWeight: missing ? 500 : 600,
                color: missing ? 'text.secondary' : 'text.primary',
                lineHeight: 1.4,
                overflowWrap: 'anywhere',
                ...(mono && !missing ? { fontFamily: 'ui-monospace, Menlo, monospace' } : {}),
              }}
            >
              {missing ? empty : value}
            </Typography>
          )}
        </RowLabel.Provider>
      </Box>
    </Box>
  );
}

/** Enlace que se lee como dato: sin el `https://` y abre en otra pestaña. */
export function RowLink({ href }: { href: string }) {
  const full = /^https?:\/\//i.test(href) ? href : `https://${href}`;
  return (
    <Typography
      component="a"
      href={full}
      target="_blank"
      rel="noopener noreferrer"
      sx={{
        minWidth: 0,
        fontSize: 13.5,
        fontWeight: 600,
        color: 'primary.main',
        textDecoration: 'none',
        overflowWrap: 'anywhere',
        '&:hover': { textDecoration: 'underline' },
      }}
    >
      {href.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
    </Typography>
  );
}

/** Rejilla de tarjetas de una pestaña: dos columnas en escritorio, una en teléfono. */
export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(460px, 100%), 1fr))',
        gap: 2,
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
  );
}
