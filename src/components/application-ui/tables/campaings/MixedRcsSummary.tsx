'use client';

/**
 * Piloto mixed en el listado de campañas: chip distintivo + mini-métrica RCS por
 * fila y barra de totales de las campañas MIXED visibles. Una sola llamada al
 * backend para toda la página (campaignClient.getRcsSummary).
 */

import type { Campaing } from '@/models/campaing';
import { campaignClient, type RcsCampaignSummary } from '@/services/campaing.service';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Box, Button, Chip, Collapse, IconButton, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  KpiCard as BigKpiCard,
  KpiRow as BigKpiRow,
  StatRow,
  StatTile,
} from '../../content-shells/store-managment/panel-kit';

export const isMixed = (c?: Partial<Campaing> | null) => c?.type === 'MIXED' || c?.channel === 'mixed';

export const rcsSummaryKey = (ids: string[]) => ['rcs-summary', ids] as const;

/** Ids (ordenados) de las campañas MIXED: es la clave del resumen RCS. */
export const mixedIds = (campaigns: Campaing[]) => campaigns.filter(isMixed).map((c) => c._id).sort();

const FINAL_STATUS = new Set(['completed', 'cancelled']);

/**
 * true cuando ya no puede cambiar nada: todas las campañas terminaron (completed /
 * cancelled) y ninguna tiene RCS pendiente. Sin resumen cargado todavía = false.
 * Una campaña sin entrada en el resumen no tiene logs RCS: cuenta como sin pendientes.
 */
export function isRcsSettled(campaigns: Campaing[], summary?: Record<string, RcsCampaignSummary> | null) {
  if (!summary || !campaigns.length) return false;
  return campaigns.every((c) => FINAL_STATUS.has(String(c.status)) && (summary[c._id]?.pending ?? 0) === 0);
}

export function useMixedRcsSummary(campaigns: Campaing[]) {
  const mixed = campaigns.filter(isMixed);
  const ids = mixedIds(campaigns);
  const { data } = useQuery({
    queryKey: rcsSummaryKey(ids),
    queryFn: () => campaignClient.getRcsSummary(ids),
    enabled: ids.length > 0,
    staleTime: 60_000,
    // Deja de refrescar cuando todas terminaron y no queda RCS pendiente.
    refetchInterval: (query) => (isRcsSettled(mixed, query.state.data) ? false : 60_000),
  });
  return { summary: data ?? {}, mixedCount: ids.length };
}

/** Chip "MIXED" + "RCS 3/5" bajo el tipo. Sin datos todavía muestra sólo el chip. */
export function MixedTypeCell({ s }: { s?: RcsCampaignSummary }) {
  const tip = s
    ? `Elegidos para RCS: ${s.picked} · RCS entregado: ${s.rcsDelivered} · Failover MMS/SMS: ${s.failover} · Falló: ${s.failed} · Pendiente: ${s.pending} · Vistos: ${s.seen} · Clicks: ${s.clicked || 0}`
    : 'Piloto mixed: SMS/MMS + RCS a clientes con nombre';
  return (
    <Tooltip
      title={tip}
      placement="top"
      arrow
    >
      <Box>
        <Chip
          size="small"
          color="primary"
          variant="outlined"
          label="MIXED"
          sx={{ height: 18, fontSize: 10, fontWeight: 800 }}
        />
        {s && (
          <Typography
            variant="caption"
            display="block"
            noWrap
            sx={{ fontWeight: 700, color: 'text.secondary', fontVariantNumeric: 'tabular-nums', mt: 0.25 }}
          >
            RCS {s.rcsDelivered}/{s.picked}
          </Typography>
        )}
      </Box>
    </Tooltip>
  );
}

export const MIXED_DETAIL_HREF = '/admin/management/campaings/mixed';

export const EMPTY_RCS: RcsCampaignSummary = {
  picked: 0, rcsDelivered: 0, failover: 0, failed: 0, pending: 0, seen: 0, clicked: 0, clicks: 0, clickSource: null, seenMinutes: null, cost: 0,
};

/** "12%" o "—" si no hay base. */
export const rate = (n: number, base: number) => (base > 0 ? `${Math.round((n / base) * 100)}%` : '—');

export const fmtMinutes = (m?: number | null) =>
  m == null ? '—' : m < 60 ? `${m} min` : m < 1440 ? `${(m / 60).toFixed(1)} h` : `${(m / 1440).toFixed(1)} d`;

export function sumRcs(list: RcsCampaignSummary[]): RcsCampaignSummary {
  const t = list.reduce(
    (a, s) => ({
      ...a,
      picked: a.picked + s.picked,
      rcsDelivered: a.rcsDelivered + s.rcsDelivered,
      failover: a.failover + s.failover,
      failed: a.failed + s.failed,
      pending: a.pending + s.pending,
      seen: a.seen + s.seen,
      clicked: (a.clicked || 0) + (s.clicked || 0),
      clicks: (a.clicks || 0) + (s.clicks || 0),
      cost: (a.cost || 0) + (s.cost || 0),
    }),
    { ...EMPTY_RCS }
  );
  // Tiempo a la apertura: promedio ponderado por los que abrieron en cada campaña.
  // Origen del click: si alguna campaña lo cuenta por short link, el total también.
  t.clickSource = list.some((s) => s.clickSource === 'link')
    ? 'link'
    : list.some((s) => s.clickSource === 'postback')
      ? 'postback'
      : null;
  const withTime = list.filter((s) => s.seenMinutes != null && s.seen > 0);
  const w = withTime.reduce((a, s) => a + s.seen, 0);
  t.seenMinutes = w ? Math.round(withTime.reduce((a, s) => a + (s.seenMinutes as number) * s.seen, 0) / w) : null;
  return t;
}

type RcsTileProps = {
  label: string;
  value: string;
  delta?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'error';
};

/** La misma cifra con la pieza chica del panel de tienda (20px), sin letras grandes. */
const SmallTile = ({ label, value, delta, tone = 'neutral' }: RcsTileProps) => (
  <StatTile
    label={label}
    value={value}
    hint={delta}
    tone={tone === 'success' ? 'neutral' : tone}
  />
);

/**
 * Los KPIs RCS con el kit del panel (mismo look que los KPIs de arriba del listado).
 * `small` = dentro del panel de una tienda: cifras de 20px en vez de 25.
 */
export function RcsKpis({
  t,
  campaigns,
  small = false,
}: {
  t: RcsCampaignSummary;
  campaigns?: Campaing[];
  small?: boolean;
}) {
  const KpiCard = small ? SmallTile : BigKpiCard;
  const KpiRow = small ? StatRow : BigKpiRow;
  const pct = (n: number) => (t.picked > 0 ? `${Math.round((n / t.picked) * 100)}% de los elegidos` : undefined);
  // Todos los canales, desde la propia campaña: `audience` = un mensaje por cliente
  // (SMS/MMS o RCS a los elegidos) y `sent` = entregados de cualquier canal (el cron
  // los cuenta sobre todos los logs). Lo que no es RCS entregado salió por SMS/MMS.
  const sent = (campaigns ?? []).reduce((a, c) => a + (c.audience || 0), 0);
  const delivered = (campaigns ?? []).reduce((a, c) => a + (c.sent || 0), 0);
  return (
    <KpiRow min={150}>
      {sent > 0 && (
        <>
          <KpiCard
            label="Mensajes enviados"
            value={sent.toLocaleString()}
            delta={`SMS/MMS ${Math.max(0, sent - t.picked).toLocaleString()} · RCS ${t.picked.toLocaleString()}`}
          />
          <KpiCard
            label="Entregados (todos)"
            value={delivered.toLocaleString()}
            delta={`${rate(delivered, sent)} · SMS/MMS ${Math.max(0, delivered - t.rcsDelivered).toLocaleString()} · RCS ${t.rcsDelivered.toLocaleString()}`}
            tone="success"
          />
        </>
      )}
      <KpiCard
        label="Elegidos RCS"
        value={t.picked.toLocaleString()}
        delta="clientes con nombre"
      />
      <KpiCard
        label="RCS entregado"
        value={t.rcsDelivered.toLocaleString()}
        delta={pct(t.rcsDelivered)}
        tone="success"
      />
      <KpiCard
        label="Vistos"
        value={t.seen.toLocaleString()}
        delta={t.rcsDelivered > 0 ? `${Math.round((t.seen / t.rcsDelivered) * 100)}% de los entregados` : undefined}
      />
      <KpiCard
        label="Clicks en el botón"
        value={(t.clicked || 0).toLocaleString()}
        delta={
          t.rcsDelivered > 0
            ? `CTR ${rate(t.clicked || 0, t.rcsDelivered)} · ${(t.clicks || 0).toLocaleString()} taps` +
              (t.clickSource === 'link' ? ' · medido por el link de la lista' : '')
            : undefined
        }
        tone="success"
      />
      <KpiCard
        label="Click / vistos"
        value={rate(t.clicked || 0, t.seen)}
        delta="de los que abrieron, tocaron el botón"
      />
      <KpiCard
        label="Tiempo a la apertura"
        value={fmtMinutes(t.seenMinutes)}
        delta="promedio desde el envío"
      />
      <KpiCard
        label="Costo RCS"
        value={`$${(t.cost || 0).toFixed(2)}`}
        delta={t.clicked ? `$${((t.cost || 0) / t.clicked).toFixed(2)} por click` : 'cobrado por Infobip a los elegidos'}
      />
      <KpiCard
        label="Failover MMS/SMS"
        value={t.failover.toLocaleString()}
        delta={pct(t.failover)}
        tone="warning"
      />
      <KpiCard
        label="Falló"
        value={t.failed.toLocaleString()}
        delta={pct(t.failed)}
        tone="error"
      />
      <KpiCard
        label="Pendiente"
        value={t.pending.toLocaleString()}
        delta={pct(t.pending)}
      />
    </KpiRow>
  );
}

const COLLAPSE_KEY = 'campaigns.mixedBar.open';

const simpleLink = {
  minHeight: 28,
  px: 0.75,
  fontSize: 12.5,
  fontWeight: 700,
  textTransform: 'none',
  flexShrink: 0,
} as const;

/**
 * Franja del piloto mixed en el listado: una línea neutra (sin fondo de color),
 * colapsable, con acceso a la página de detalle. Cerrada por defecto para no
 * empujar la tabla; recuerda la preferencia.
 */
export function MixedSummaryBar({
  summary,
  mixedCount,
  campaigns,
  simple = false,
}: {
  summary: Record<string, RcsCampaignSummary>;
  mixedCount: number;
  /** Las campañas mixed de la página, para los totales de todos los canales. */
  campaigns?: Campaing[];
  /** Panel de una tienda: una línea chica en palabras simples, sin jerga del piloto. */
  simple?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { setOpen(localStorage.getItem(COLLAPSE_KEY) === '1'); } catch { /* sin storage */ }
  }, []);
  const toggle = () => {
    setOpen((v) => {
      try { localStorage.setItem(COLLAPSE_KEY, v ? '0' : '1'); } catch { /* sin storage */ }
      return !v;
    });
  };

  if (!mixedCount) return null;
  const t = sumRcs(Object.values(summary));

  if (simple) {
    return (
      <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}` }}>
        <Stack
          direction="row"
          alignItems="center"
          flexWrap="wrap"
          columnGap={1.5}
          sx={{ px: 2, py: 0.5 }}
        >
          <Typography
            sx={{ flex: '1 1 260px', minWidth: 0, fontSize: 12.5, color: 'text.secondary' }}
          >
            <Box
              component="span"
              sx={{ fontWeight: 700, color: 'text.primary' }}
            >
              Piloto mixed · RCS
            </Box>{' '}
            {mixedCount === 1
              ? '1 campaña de esta página también salió con tarjetas RCS'
              : `${mixedCount} campañas de esta página también salieron con tarjetas RCS`}
            {t.picked > 0
              ? ` · llegaron ${t.rcsDelivered.toLocaleString()} de ${t.picked.toLocaleString()}`
              : ''}
            {t.failed > 0 ? ` · ${t.failed.toLocaleString()} fallaron` : ''}
          </Typography>
          <Button
            size="small"
            onClick={toggle}
            aria-expanded={open}
            sx={simpleLink}
          >
            {open ? 'Ocultar números' : 'Ver números'}
          </Button>
          <Button
            component={Link}
            href={MIXED_DETAIL_HREF}
            size="small"
            sx={simpleLink}
          >
            Ver detalle
          </Button>
        </Stack>
        <Collapse
          in={open}
          unmountOnExit
        >
          <Box sx={{ px: 2, pb: 1.5 }}>
            <RcsKpis
              t={t}
              campaigns={campaigns}
              small
            />
          </Box>
        </Collapse>
      </Box>
    );
  }

  return (
    <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}` }}>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ px: 2, py: 0.75, minHeight: 44 }}
      >
        <IconButton
          size="small"
          onClick={toggle}
          aria-label={open ? 'Ocultar métricas del piloto' : 'Ver métricas del piloto'}
          aria-expanded={open}
        >
          <ExpandMoreRoundedIcon
            fontSize="small"
            sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}
          />
        </IconButton>
        <Typography
          variant="body2"
          fontWeight={800}
          noWrap
          onClick={toggle}
          sx={{ cursor: 'pointer' }}
        >
          Piloto mixed · RCS
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          noWrap
          sx={{ flex: 1, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}
        >
          {mixedCount} campaña{mixedCount !== 1 ? 's' : ''} en esta página · RCS {t.rcsDelivered.toLocaleString()}/
          {t.picked.toLocaleString()} entregados
          {t.failed > 0 ? ` · ${t.failed.toLocaleString()} fallaron` : ''}
        </Typography>
        <Button
          component={Link}
          href={MIXED_DETAIL_HREF}
          size="small"
          endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
          sx={{ textTransform: 'none', fontWeight: 700, flexShrink: 0 }}
        >
          Ver detalle
        </Button>
      </Stack>
      <Collapse
        in={open}
        unmountOnExit
      >
        <Box sx={{ px: 2, pb: 1.75 }}>
          <RcsKpis t={t}
campaigns={campaigns} />
        </Box>
      </Collapse>
    </Box>
  );
}
