'use client';

/**
 * Una fila de ajustes del diseño: la pregunta, una línea que dice qué cambia y las opciones
 * a la derecha, a la vista (sin tener que abrir nada para saber cuál está elegida).
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactNode } from 'react';
import { panelDivider, Segmented } from '../../../panel-kit';

/** Fila con línea abajo: la base de todas las filas de la tarjeta de ajustes. */
export function SettingsRow({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        px: 2.25,
        py: 1.75,
        borderBottom: `1px solid ${panelDivider(theme)}`,
      }}
    >
      {children}
    </Box>
  );
}

export function OptionRow<T extends string>({
  title,
  hint,
  value,
  onChange,
  options,
  extra,
}: {
  title: string;
  hint: string;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: string }>;
  /** Algo más junto a las opciones (un link para ver el resultado, por ejemplo). */
  extra?: ReactNode;
}) {
  return (
    <SettingsRow>
      <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{title}</Typography>
        <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45 }}>
          {hint}
        </Typography>
      </Box>
      {extra}
      <Segmented
        ariaLabel={title}
        value={value}
        onChange={onChange}
        options={options}
      />
    </SettingsRow>
  );
}

/** Campo con el rótulo arriba, como en el diseño. */
export function LabeledField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="label"
        htmlFor={id}
        sx={{ display: 'block', mb: 0.75, fontSize: 13, fontWeight: 700 }}
      >
        {label}
      </Typography>
      {children}
    </Box>
  );
}
