'use client';

import * as React from 'react';
import { alpha, Box, Chip, CircularProgress, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import { ExpandMore, PhoneAndroid } from '@mui/icons-material';
import type { KioskDevice } from '@/services/kiosk.service';
import { tint, tintBorder } from '@/theme/semantic';
import { BatteryIcon, batteryColor, cajaLabel, formatLastSeen, type ActionDef } from './kiosk-constants';

/* ─── Action Pill ─────────────────────────────────────────────────────────── */
export function ActionPill({ def, loading, disabled, onClick }: {
  def: ActionDef; loading: boolean; disabled: boolean; onClick: () => void;
}) {
  const t = useTheme();
  const accent = t.palette[def.color].main;
  return (
    <Tooltip title={def.label}
placement="top">
      <Box
        component="button"
        onClick={onClick}
        disabled={disabled}
        sx={{
          all: 'unset', display: 'inline-flex', alignItems: 'center', gap: 0.5,
          px: 1.5, py: 0.65, borderRadius: 2, cursor: 'pointer',
          border: `1px solid ${tintBorder(t, def.color, 0.2)}`,
          bgcolor: tint(t, def.color, 0.06),
          color: accent,
          fontSize: '0.7rem', fontWeight: 700, whiteSpace: 'nowrap',
          transition: 'all 0.15s ease',
          '&:hover:not(:disabled)': {
            bgcolor: tint(t, def.color, 0.14),
            borderColor: tintBorder(t, def.color, 0.5),
            transform: 'translateY(-1px)',
          },
          '&:active:not(:disabled)': { transform: 'translateY(0)' },
          '&:focus-visible': { outline: `2px solid ${accent}`, outlineOffset: 2 },
          '&:disabled': { opacity: 0.3, cursor: 'not-allowed' },
        }}
      >
        {loading ? <CircularProgress size={11}
sx={{ color: accent }} /> : def.icon}
        {def.label}
      </Box>
    </Tooltip>
  );
}

/* ─── Section Header button (collapsible) ─────────────────────────────────── */
export function SectionToggle({ label, icon, open, onToggle, badge }: {
  label: string; icon: React.ReactNode;
  open: boolean; onToggle: () => void;
  badge?: number;
}) {
  const t = useTheme();
  return (
    <Box
      component="button"
      onClick={onToggle}
      sx={{
        all: 'unset', width: '100%', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', gap: 1,
        px: 1.75, py: 1.25, cursor: 'pointer',
        background: alpha(t.palette.text.primary, 0.025),
        transition: 'background 0.15s',
        '&:hover': { background: alpha(t.palette.text.primary, 0.045) },
        '&:focus-visible': { outline: `2px solid ${t.palette.primary.main}`, outlineOffset: -2 },
      }}
    >
      <Box sx={{ color: t.palette.text.secondary, display: 'flex', alignItems: 'center' }}>{icon}</Box>
      <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: t.palette.text.secondary, letterSpacing: '0.08em', flex: 1 }}>
        {label}
      </Typography>
      {badge !== undefined && badge > 0 && (
        <Chip label={badge}
size="small"
sx={{
          height: 16, fontSize: '0.58rem', fontWeight: 700,
          bgcolor: tint(t, 'info', 0.12), color: 'info.main',
          '& .MuiChip-label': { px: 0.65 },
        }} />
      )}
      <ExpandMore sx={{
        fontSize: 17, color: t.palette.text.disabled,
        transform: open ? 'rotate(180deg)' : 'none',
        transition: 'transform 0.2s ease',
      }} />
    </Box>
  );
}

/* ─── Device List Item ────────────────────────────────────────────────────── */
export function DeviceListItem({ device, selected, onClick }: {
  device: KioskDevice; selected: boolean; onClick: () => void;
}) {
  const t = useTheme();
  const bColor = batteryColor(t, device.batteryLevel, device.isCharging);
  const accentColor = device.online ? t.palette.success.main : t.palette.text.secondary;

  return (
    <Box
      component="button"
      onClick={onClick}
      sx={{
        all: 'unset', display: 'flex', flexDirection: 'column',
        width: '100%', boxSizing: 'border-box',
        cursor: 'pointer', px: 1.5, py: 1.25, borderRadius: 2,
        border: `1px solid ${selected ? alpha(accentColor, 0.4) : t.palette.divider}`,
        background: selected ? alpha(accentColor, 0.06) : 'transparent',
        transition: 'all 0.15s ease',
        '&:hover': { background: alpha(accentColor, 0.04), borderColor: alpha(accentColor, 0.2) },
        '&:focus-visible': { outline: `2px solid ${accentColor}`, outlineOffset: 1 },
      }}
    >
      <Stack direction="row"
alignItems="center"
spacing={1}>
        <Box sx={{ position: 'relative', flexShrink: 0 }}>
          <PhoneAndroid sx={{ fontSize: 17, color: device.online ? 'success.main' : t.palette.text.disabled }} />
          <Box sx={{
            position: 'absolute', bottom: -1, right: -2,
            width: 7, height: 7, borderRadius: '50%',
            bgcolor: device.online ? 'success.main' : t.palette.text.disabled,
            border: `1.5px solid ${t.palette.background.paper}`,
            ...(device.online && {
              animation: 'pulse-dot 2.5s ease-in-out infinite',
              '@keyframes pulse-dot': {
                '0%, 100%': { boxShadow: `0 0 0 0 ${tintBorder(t, 'success', 0.45)}` },
                '60%':      { boxShadow: `0 0 0 4px ${tintBorder(t, 'success', 0)}` },
              },
            }),
          }} />
        </Box>

        <Box flex={1}
minWidth={0}>
          <Typography noWrap
sx={{
            fontSize: '0.73rem', fontWeight: 700,
            color: selected ? accentColor : t.palette.text.secondary,
          }}>
            {cajaLabel(device.name)}
          </Typography>
          <Typography noWrap
title={device.name}
sx={{ fontSize: '0.6rem', color: t.palette.text.disabled }}>
            {[device.model, device.serial].filter(Boolean).join(' · ') || device.identifier.slice(0, 10)}
          </Typography>
        </Box>
      </Stack>

      {device.online && (
        <Stack direction="row"
alignItems="center"
spacing={1}
mt={0.5}>
          <Stack direction="row"
alignItems="center"
spacing={0.3}>
            <Box sx={{ color: bColor, display: 'flex', alignItems: 'center' }}>
              <BatteryIcon level={device.batteryLevel}
charging={device.isCharging}
size={11} />
            </Box>
            <Typography sx={{ fontSize: '0.58rem', color: bColor, fontWeight: 700 }}>
              {device.batteryLevel}%
            </Typography>
          </Stack>
          <Typography sx={{
            fontSize: '0.58rem', fontWeight: 700,
            color: device.screenOn ? t.palette.info.main : t.palette.text.disabled,
          }}>
            {device.screenOn ? 'Pantalla encendida' : 'Pantalla apagada'}
          </Typography>
        </Stack>
      )}

      {!device.online && device.lastSeen && (
        <Typography sx={{ fontSize: '0.56rem', color: t.palette.text.disabled, mt: 0.35 }}>
          {formatLastSeen(device.lastSeen)}
        </Typography>
      )}
    </Box>
  );
}
