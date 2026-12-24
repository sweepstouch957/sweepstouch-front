'use client';

import * as React from 'react';
import { alpha, Box, Chip, Divider, Paper, Stack, Typography } from '@mui/material';
import { AddCircleOutlineRounded, EditRounded } from '@mui/icons-material';

export interface EquipmentCardItem {
  label: string;
  qty: number;
  detail?: string;
}

/* ─── Section category card ─────────────────────────────────────────────── */
export function EquipmentCard({
  icon,
  label,
  accent,
  gradient,
  items,
  total,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  accent: string;
  gradient: string;
  items: EquipmentCardItem[];
  total: number;
  onClick: () => void;
}) {
  const isEmpty = items.length === 0;

  return (
    <Paper
      component="button"
      onClick={onClick}
      variant="outlined"
      sx={{
        all: 'unset',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: 3,
        overflow: 'hidden',
        cursor: 'pointer',
        border: `1px solid ${isEmpty ? alpha(accent, 0.2) : alpha(accent, 0.38)}`,
        transition: 'all 0.2s ease',
        bgcolor: 'background.paper',
        '&:hover': {
          borderColor: accent,
          bgcolor: alpha(accent, 0.04),
          transform: 'translateY(-3px)',
        },
        '&:focus-visible': {
          outline: `2px solid ${accent}`,
          outlineOffset: 2,
        },
      }}
    >
      {/* Top gradient bar */}
      <Box sx={{ height: 4, background: gradient, flexShrink: 0 }} />

      {/* Header */}
      <Box px={2.25}
pt={2}
pb={1.25}>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          {/* Icon box */}
          <Box
            sx={{
              width: 46, height: 46, borderRadius: 2, flexShrink: 0,
              bgcolor: isEmpty ? alpha(accent, 0.07) : alpha(accent, 0.12),
              border: isEmpty ? `1.5px dashed ${alpha(accent, 0.3)}` : `1.5px solid ${alpha(accent, 0.28)}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: accent,
            }}
          >
            {icon}
          </Box>

          <Box flex={1}
minWidth={0}>
            <Typography variant="subtitle1"
fontWeight={800}
lineHeight={1.2}>
              {label}
            </Typography>
            <Typography variant="caption"
color={isEmpty ? 'text.disabled' : 'text.secondary'}
sx={{ lineHeight: 1.3, display: 'block' }}>
              {isEmpty
                ? 'Sin asignar'
                : `${items.reduce((s, i) => s + i.qty, 0)} unidades`}
            </Typography>
          </Box>

          {!isEmpty && (
            <Chip
              label={`$${total.toLocaleString('es')}`}
              size="small"
              sx={{
                height: 22, fontSize: 11, fontWeight: 700,
                bgcolor: alpha(accent, 0.1),
                color: accent,
                border: `1px solid ${alpha(accent, 0.25)}`,
                '& .MuiChip-label': { px: 1 },
                flexShrink: 0,
              }}
            />
          )}
        </Stack>
      </Box>

      <Divider sx={{ mx: 2.25, borderColor: alpha(accent, 0.12) }} />

      {/* Body */}
      <Box px={2.25}
py={1.75}
flex={1}>
        {isEmpty ? (
          <Stack alignItems="center"
justifyContent="center"
py={1.5}
spacing={1}>
            <Typography variant="body2"
color="text.disabled"
textAlign="center"
fontSize={13}>
              Ningún elemento asignado
            </Typography>
            <Box
              sx={{
                display: 'inline-flex', alignItems: 'center', gap: 0.5,
                color: accent, fontWeight: 700, fontSize: '0.8rem',
                px: 1.5, py: 0.4, borderRadius: 99,
                border: `1px solid ${alpha(accent, 0.3)}`,
                bgcolor: alpha(accent, 0.06),
              }}
            >
              <AddCircleOutlineRounded sx={{ fontSize: 14 }} />
              Agregar
            </Box>
          </Stack>
        ) : (
          <Stack spacing={0.6}>
            {items.map((item) => (
              <Box key={item.label}>
                <Stack direction="row"
justifyContent="space-between"
alignItems="center">
                  <Typography variant="body2"
color="text.secondary"
noWrap
sx={{ maxWidth: '65%', fontSize: 13 }}>
                    {item.label}
                  </Typography>
                  <Stack direction="row"
spacing={0.75}
alignItems="center">
                    {item.detail && (
                      <Typography variant="caption"
color="text.disabled">{item.detail}</Typography>
                    )}
                    <Chip
                      label={`×${item.qty}`}
                      size="small"
                      sx={{
                        height: 18, fontSize: 10, fontWeight: 700,
                        bgcolor: alpha(accent, 0.1), color: accent,
                        '& .MuiChip-label': { px: 0.75 },
                      }}
                    />
                  </Stack>
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </Box>

      {/* Footer */}
      {!isEmpty && (
        <Box
          sx={{
            px: 2.25, py: 1.1, flexShrink: 0,
            borderTop: `1px solid ${alpha(accent, 0.1)}`,
            bgcolor: alpha(accent, 0.03),
            display: 'flex', justifyContent: 'flex-end', alignItems: 'center',
          }}
        >
          <Box
            sx={{
              display: 'inline-flex', alignItems: 'center', gap: 0.5,
              color: accent, fontWeight: 600, fontSize: '0.78rem',
            }}
          >
            <EditRounded sx={{ fontSize: 13 }} />
            Editar
          </Box>
        </Box>
      )}
    </Paper>
  );
}
