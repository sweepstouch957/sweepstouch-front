'use client';

import { tint, tintBorder } from '@/theme/semantic';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import SmsRoundedIcon from '@mui/icons-material/SmsRounded';
import {
  Alert,
  alpha,
  Box,
  Button,
  Chip,
  CircularProgress,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { es } from 'date-fns/locale';
import type { ReactNode } from 'react';
import { barHeight, OPTIN_PRICE, PRESETS, useStoreOptin, type TrendMonth } from './use-store-optin';

const isValidDate = (d: Date | null): d is Date => !!d && !Number.isNaN(d.getTime());

// ─── StatTile ─────────────────────────────────────────────────────────────────

function StatTile({
  icon, label, sublabel, value, color, badge, isCurrency, loading,
}: {
  icon: ReactNode; label: string; sublabel: string;
  /** `null` = sin dato (falló la carga): se pinta "—", no un cero que parezca real. */
  value: number | null;
  color: string; badge?: number; isCurrency?: boolean; loading?: boolean;
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box sx={{
      borderRadius: 2.5,
      border: `1px solid ${alpha(color, isDark ? 0.25 : 0.2)}`,
      bgcolor: alpha(color, isDark ? 0.06 : 0.04),
      p: 2,
      transition: 'transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        borderColor: alpha(color, isDark ? 0.45 : 0.35),
        bgcolor: alpha(color, isDark ? 0.1 : 0.07),
      },
    }}>
      <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={1.75}>
        <Box sx={{ width: 34, height: 34, borderRadius: 2, bgcolor: alpha(color, isDark ? 0.2 : 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
          {icon}
        </Box>
        {badge !== undefined && value !== null && (
          <Box sx={{ px: 0.875, py: 0.2, borderRadius: 1.25, bgcolor: alpha(color, isDark ? 0.18 : 0.1), border: `1px solid ${alpha(color, 0.2)}` }}>
            <Typography sx={{ fontSize: 11, fontWeight: 800, color, fontVariantNumeric: 'tabular-nums' }}>{badge}%</Typography>
          </Box>
        )}
      </Stack>
      {loading ? (
        <Skeleton height={34}
sx={{ borderRadius: 1, mb: 0.5 }} />
      ) : (
        <Typography sx={{ fontSize: 28, fontWeight: 900, lineHeight: 1.1, color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.5px', mb: 0.5 }}>
          {value === null
            ? '—'
            : isCurrency
              ? `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : value.toLocaleString()}
        </Typography>
      )}
      <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary', mb: 0.2 }}>{label}</Typography>
      <Typography sx={{ fontSize: 10, color: 'text.disabled', lineHeight: 1.4 }}>{sublabel}</Typography>
    </Box>
  );
}

// ─── TrendBar ─────────────────────────────────────────────────────────────────

const BAR_AREA = 80;

function TrendBar({ month, max }: { month: TrendMonth; max: number }) {
  const theme = useTheme();
  const { sent, skipped, label, cost, loading, error } = month;

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }}>
      {loading ? (
        <Skeleton variant="rectangular"
sx={{ width: '100%', height: BAR_AREA, borderRadius: '4px 4px 0 0' }} />
      ) : error ? (
        <Tooltip title="No se pudo cargar este mes"
arrow
placement="top">
          <Box sx={{ width: '100%', height: BAR_AREA, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 1, border: '1px dashed', borderColor: 'divider' }}>
            <Typography sx={{ fontSize: 10, color: 'text.disabled' }}>sin dato</Typography>
          </Box>
        </Tooltip>
      ) : (
        <Box sx={{ width: '100%', height: BAR_AREA, display: 'flex', alignItems: 'flex-end', gap: '2px' }}>
          <Tooltip title={`Enviadas: ${sent.toLocaleString()}`}
arrow
placement="top">
            <Box sx={{ flex: 1, bgcolor: 'success.main', borderRadius: '3px 3px 0 0', height: `${barHeight(sent, max, 6)}%`, minHeight: 0, transition: 'height 0.5s cubic-bezier(0.4,0,0.2,1)' }} />
          </Tooltip>
          <Tooltip title={`Omitidas: ${skipped.toLocaleString()}`}
arrow
placement="top">
            <Box sx={{ flex: 1, bgcolor: alpha(theme.palette.text.disabled, 0.45), borderRadius: '3px 3px 0 0', height: `${barHeight(skipped, max, 4)}%`, minHeight: 0, transition: 'height 0.5s cubic-bezier(0.4,0,0.2,1)' }} />
          </Tooltip>
        </Box>
      )}
      <Typography sx={{ fontSize: 10, fontWeight: 700, color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontSize: 9, color: 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>
        {loading ? '…' : error ? '—' : cost > 0 ? `$${cost.toFixed(2)}` : '$0'}
      </Typography>
    </Box>
  );
}

// ─── StoreOptinPanel ──────────────────────────────────────────────────────────

export default function StoreOptinPanel({ storeId }: { storeId: string }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const primary = theme.palette.primary.main;

  const optin = useStoreOptin(storeId);
  const { startDate, endDate, activePreset, sent, skipped, total, sentRate, skipRate, isLoading } = optin;
  /** Sin dato (falló la carga) los KPIs muestran "—". */
  const shown = (value: number) => (optin.hasData ? value : null);

  // El color de alerta por costo es sólo para la tarjeta de costo: en los registros
  // o en la barra de envío un rojo se leía como un error.
  const costColor =
    optin.cost === 0
      ? primary
      : optin.cost < 200
        ? theme.palette.success.main
        : optin.cost < 800
          ? theme.palette.warning.main
          : theme.palette.error.main;
  const rateColor = theme.palette.success.main;

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}
adapterLocale={es}>
      <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 960 }}>

        {/* ── Header ──────────────────────────────────────────────────── */}
        <Stack direction="row"
alignItems="flex-start"
justifyContent="space-between"
mb={2.5}
flexWrap="wrap"
gap={1}>
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 800, lineHeight: 1.2 }}>Confirmaciones de opt-in</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>
              Mensaje de confirmación por registro de sorteo · ${OPTIN_PRICE} por mensaje
            </Typography>
          </Box>
          <Stack direction="row"
alignItems="center"
spacing={1}>
            <Chip label={optin.periodLabel}
size="small"
sx={{ fontWeight: 700, fontSize: 11, bgcolor: alpha(primary, 0.08), color: primary, border: `1px solid ${alpha(primary, 0.2)}` }} />
            {optin.isFetching && !isLoading && <CircularProgress size={13}
sx={{ color: primary }} />}
          </Stack>
        </Stack>

        {/* ── Control bar ─────────────────────────────────────────────── */}
        <Box sx={{ borderRadius: 2.5, border: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.text.primary, isDark ? 0.02 : 0.01), p: 1.75, mb: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }}
alignItems={{ sm: 'center' }}
gap={1.5}
flexWrap="wrap">
            <Stack direction="row"
spacing={0.75}
flexWrap="wrap"
useFlexGap>
              {PRESETS.map((p) => {
                const isActive = activePreset === p.value;
                return (
                  <Chip key={p.value}
label={p.label}
size="small"
onClick={() => optin.applyPreset(p.value)}
                    sx={{
                      fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s',
                      bgcolor: isActive ? alpha(primary, isDark ? 0.2 : 0.1) : 'transparent',
                      color: isActive ? primary : 'text.secondary',
                      border: `1px solid ${isActive ? alpha(primary, 0.4) : theme.palette.divider}`,
                      '&:hover': { bgcolor: alpha(primary, 0.08), color: primary, borderColor: alpha(primary, 0.3) },
                    }} />
                );
              })}
            </Stack>
            <Box sx={{ flex: 1, display: { xs: 'none', sm: 'block' } }} />
            <Stack direction="row"
alignItems="center"
spacing={1}>
              <DatePicker label="Desde"
value={startDate}
                onChange={(d) => { if (isValidDate(d)) optin.pickStart(d); }}
                maxDate={endDate}
                slotProps={{ textField: { size: 'small', sx: { width: 138, '& .MuiOutlinedInput-root': { borderRadius: 2 } } } }} />
              <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>a</Typography>
              <DatePicker label="Hasta"
value={endDate}
                onChange={(d) => { if (isValidDate(d)) optin.pickEnd(d); }}
                minDate={startDate}
                slotProps={{ textField: { size: 'small', sx: { width: 138, '& .MuiOutlinedInput-root': { borderRadius: 2 } } } }} />
            </Stack>
          </Stack>
        </Box>

        {optin.isError && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={<Button color="inherit"
size="small"
onClick={() => optin.retry()}>Reintentar</Button>}
          >
            No se pudieron cargar las confirmaciones de este periodo.
          </Alert>
        )}

        {/* ── KPI tiles ───────────────────────────────────────────────── */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
          <StatTile icon={<CheckCircleRoundedIcon sx={{ fontSize: 18 }} />}
label="Confirmaciones enviadas"
sublabel={`$${OPTIN_PRICE} por mensaje · se cobran`}
value={shown(sent)}
color={theme.palette.success.main}
badge={sentRate}
loading={isLoading} />
          <StatTile icon={<BlockRoundedIcon sx={{ fontSize: 18 }} />}
label="Omitidas"
sublabel="cliente inactivo · sin cargo"
value={shown(skipped)}
color={theme.palette.text.disabled}
badge={skipRate}
loading={isLoading} />
          <StatTile icon={<PeopleRoundedIcon sx={{ fontSize: 18 }} />}
label="Registros totales"
sublabel="participantes en el periodo"
value={shown(total)}
color={primary}
loading={isLoading} />
          <StatTile icon={<AttachMoneyRoundedIcon sx={{ fontSize: 18 }} />}
label="Costo estimado"
sublabel={`$${OPTIN_PRICE} × ${sent.toLocaleString()} mensajes`}
value={shown(optin.cost)}
color={costColor}
isCurrency
loading={isLoading} />
        </Box>

        {/* ── Parte de los registros a la que se le envió confirmación (no mide entrega) ── */}
        {!isLoading && total > 0 && (
          <Box sx={{ borderRadius: 2.5, border: `1px solid ${alpha(rateColor, isDark ? 0.18 : 0.14)}`, bgcolor: alpha(rateColor, isDark ? 0.04 : 0.025), p: 2, mb: 2 }}>
            <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={1.25}>
              <Stack direction="row"
alignItems="center"
spacing={1}>
                <SmsRoundedIcon sx={{ fontSize: 14, color: rateColor }} />
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary' }}>Registros con confirmación enviada</Typography>
              </Stack>
              <Typography sx={{ fontSize: 15, fontWeight: 900, color: rateColor, fontVariantNumeric: 'tabular-nums' }}>{sentRate}%</Typography>
            </Stack>
            <Box sx={{ position: 'relative', height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.text.disabled, 0.2), overflow: 'hidden' }}>
              <Box sx={{ position: 'absolute', inset: 0, right: `${100 - sentRate}%`, bgcolor: rateColor, borderRadius: 3, transition: 'right 0.9s cubic-bezier(0.4,0,0.2,1)' }} />
            </Box>
            <Stack direction="row"
justifyContent="space-between"
mt={0.75}>
              <Typography sx={{ fontSize: 10, color: 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>{sent.toLocaleString()} enviadas</Typography>
              <Typography sx={{ fontSize: 10, color: 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>{skipped.toLocaleString()} omitidas</Typography>
            </Stack>
          </Box>
        )}

        {/* ── 6-month trend ────────────────────────────────────────────── */}
        <Box sx={{ borderRadius: 2.5, border: `1px solid ${theme.palette.divider}`, bgcolor: isDark ? alpha(theme.palette.text.primary, 0.015) : 'transparent', p: 2, mb: 2 }}>
          <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={2}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: 'text.secondary' }}>Historial últimos 6 meses</Typography>
            <Stack direction="row"
spacing={2}>
              <Stack direction="row"
alignItems="center"
spacing={0.5}>
                <Box sx={{ width: 8, height: 8, borderRadius: 1, bgcolor: 'success.main' }} />
                <Typography sx={{ fontSize: 10, color: 'text.disabled' }}>Enviadas</Typography>
              </Stack>
              <Stack direction="row"
alignItems="center"
spacing={0.5}>
                <Box sx={{ width: 8, height: 8, borderRadius: 1, bgcolor: alpha(theme.palette.text.disabled, 0.45) }} />
                <Typography sx={{ fontSize: 10, color: 'text.disabled' }}>Omitidas</Typography>
              </Stack>
            </Stack>
          </Stack>

          <Stack direction="row"
alignItems="flex-end"
spacing={1}>
            {optin.trend.map((m) => (
              <TrendBar key={m.key}
month={m}
max={optin.trendMax} />
            ))}
          </Stack>
        </Box>

        {/* ── Info note ────────────────────────────────────────────────── */}
        <Box sx={{ borderRadius: 2.5, border: `1px solid ${tintBorder(theme, 'warning', isDark ? 0.2 : 0.18)}`, bgcolor: tint(theme, 'warning', isDark ? 0.04 : 0.025), px: 2, py: 1.5, display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          <InfoOutlinedIcon sx={{ fontSize: 15, color: 'warning.main', flexShrink: 0, mt: 0.2 }} />
          <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.65 }}>
            Las confirmaciones de opt-in <strong>no aparecen en campañas</strong>. Son cargos automáticos por cada registro de sorteo: el participante recibe un mensaje de confirmación al registrarse. El costo se estima con el precio del MMS (<strong>${OPTIN_PRICE} por mensaje</strong>) y cuenta todo lo que se intentó enviar. Los registros de clientes inactivos se omiten sin cargo. Qué se envía (MMS, sólo SMS o nada) se elige en Sorteos, en «Confirmación al registrarse».
          </Typography>
        </Box>
      </Box>
    </LocalizationProvider>
  );
}
