'use client';

import { alpha, Box, Typography, type Theme } from '@mui/material';
import { PanelCard, StatRow, StatTile, StatusPill } from '../../panel-kit';
import type { ProfileTab } from './constants';
import { calendarDateLabel, formatAge } from './dates';

/** Los números del resumen. `null` = todavía no se sabe (cargando o sin respuesta). */
export interface ProfileSummaryData {
  audience: number;
  /** Campañas que ya salieron (completadas o en curso), no borradores ni agendadas. */
  campaignsSent: number | null;
  /** De esas, las de los últimos 7 días. */
  campaignsThisWeek: number | null;
  /** Tablets reales de la tienda: la misma consulta que "Tablets y equipos". */
  tablets: { online: number; total: number } | null;
  startContractDate: string;
  contracts: number;
  contacts: number;
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Los cuatro números de la pestaña Resumen. Sólo lectura: lo guardado, nunca lo que se edita. */
export function ProfileKpis({ data }: { data: ProfileSummaryData }) {
  const { tablets } = data;
  return (
    <StatRow>
      <StatTile
        label="Clientes suscritos"
        value={data.audience.toLocaleString()}
        hint="Reciben las campañas"
      />
      <StatTile
        label="Campañas enviadas"
        value={data.campaignsSent === null ? '—' : data.campaignsSent.toLocaleString()}
        hint="Sólo las ya enviadas"
      />
      <StatTile
        label="Tablets en línea"
        value={tablets === null ? '—' : tablets.total ? `${tablets.online} de ${tablets.total}` : 'Ninguna'}
        hint="El mismo dato que en Tablets y equipos"
      />
      <StatTile
        label="Cliente desde"
        value={formatAge(data.startContractDate)}
        hint={
          data.startContractDate
            ? calendarDateLabel(data.startContractDate)
            : 'Sin fecha de inicio de contrato'
        }
      />
    </StatRow>
  );
}

/** Una revisión de la salud: el hecho y, si falta algo, a dónde ir a resolverlo. */
interface HealthCheck {
  key: string;
  /** `null` = todavía no se sabe: ni pendiente ni en orden. */
  ok: boolean | null;
  title: string;
  /** Qué hacer (pendiente) o "En orden". */
  detail: string;
  onGo?: () => void;
}

function HealthTile({ check }: { check: HealthCheck }) {
  const pending = check.ok === false;
  const clickable = pending && Boolean(check.onGo);

  return (
    <Box
      component={clickable ? 'button' : 'div'}
      type={clickable ? 'button' : undefined}
      onClick={clickable ? check.onGo : undefined}
      sx={{
        display: 'block',
        width: '100%',
        minHeight: 54,
        textAlign: 'left',
        font: 'inherit',
        px: 1.5,
        py: 1,
        borderRadius: '12px',
        border: '1px solid',
        borderColor: (t: Theme) => (pending ? alpha(t.palette.warning.main, 0.5) : t.palette.divider),
        bgcolor: (t: Theme) =>
          pending ? alpha(t.palette.warning.main, 0.08) : t.palette.background.paper,
        color: 'text.primary',
        cursor: clickable ? 'pointer' : 'default',
        transition: 'background-color .15s',
        ...(clickable
          ? {
              '&:hover': { bgcolor: (t: Theme) => alpha(t.palette.warning.main, 0.14) },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
            }
          : {}),
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      <Typography
        component="span"
        sx={{ display: 'block', fontSize: 13.5, fontWeight: 700, lineHeight: 1.35 }}
      >
        {check.title}
      </Typography>
      <Typography
        component="span"
        sx={{
          display: 'block',
          fontSize: 12.5,
          lineHeight: 1.35,
          fontWeight: clickable ? 600 : 400,
          color: pending ? 'warning.dark' : check.ok ? 'success.dark' : 'text.secondary',
        }}
      >
        {check.detail}
        {clickable ? ' →' : ''}
      </Typography>
    </Box>
  );
}

/**
 * Salud de la tienda: cuatro revisiones que cruzan lo que la pantalla ya cargó.
 * Cada pendiente dice qué falta y lleva a donde se resuelve.
 */
export function StoreHealthCard({
  data,
  onGoToTab,
  onGoToSection,
}: {
  data: ProfileSummaryData;
  /** Abre una pestaña del perfil. */
  onGoToTab: (tab: ProfileTab) => void;
  /** Abre otra sección del panel de tienda (`equipment`, `campaigns`). Sin ella, el pendiente sólo se lee. */
  onGoToSection?: (id: string) => void;
}) {
  const { tablets, campaignsThisWeek, contracts, contacts } = data;
  const goTo = (id: string) => (onGoToSection ? () => onGoToSection(id) : undefined);
  const offline = tablets ? tablets.total - tablets.online : 0;
  const inTablets = onGoToSection ? 'Ir a Tablets y equipos' : 'Se revisa en Tablets y equipos';

  const tabletCheck: HealthCheck =
    tablets === null
      ? { key: 'tablets', ok: null, title: 'Tablets', detail: 'Sin dato todavía' }
      : tablets.total === 0
        ? {
            key: 'tablets',
            ok: false,
            title: 'Sin tablets conectadas',
            detail: inTablets,
            onGo: goTo('equipment'),
          }
        : offline > 0
          ? {
              key: 'tablets',
              ok: false,
              title: `${offline} ${plural(offline, 'tablet', 'tablets')} sin conexión`,
              detail: inTablets,
              onGo: goTo('equipment'),
            }
          : {
              key: 'tablets',
              ok: true,
              title: plural(tablets.total, 'Tablet en línea', 'Tablets en línea'),
              detail: 'En orden',
            };

  const campaignCheck: HealthCheck =
    campaignsThisWeek === null
      ? { key: 'campaigns', ok: null, title: 'Campañas', detail: 'Sin dato todavía' }
      : campaignsThisWeek > 0
        ? {
            key: 'campaigns',
            ok: true,
            title: 'Campaña enviada esta semana',
            detail: 'En orden',
          }
        : {
            key: 'campaigns',
            ok: false,
            title: 'Sin campaña en los últimos 7 días',
            detail: onGoToSection ? 'Ir a Campañas' : 'Se agenda en Campañas',
            onGo: goTo('campaigns'),
          };

  const checks: HealthCheck[] = [
    tabletCheck,
    contracts > 0
      ? { key: 'contracts', ok: true, title: 'Contrato firmado', detail: 'En orden' }
      : {
          key: 'contracts',
          ok: false,
          title: 'Falta el contrato firmado',
          detail: 'Subirlo en Comercial',
          onGo: () => onGoToTab('comercial'),
        },
    campaignCheck,
    contacts > 0
      ? { key: 'contacts', ok: true, title: 'Contacto registrado', detail: 'En orden' }
      : {
          key: 'contacts',
          ok: false,
          title: 'Falta a quién llamar en la tienda',
          detail: 'Agregarlo en Resumen',
          onGo: () => onGoToTab('resumen'),
        },
  ];
  const pending = checks.filter((check) => check.ok === false).length;
  const loading = checks.some((check) => check.ok === null);

  return (
    <PanelCard sx={{ px: 2.25, py: 1.75 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 1.25 }}>
        <Typography
          component="h2"
          sx={{ m: 0, flex: '1 1 160px', fontSize: 14.5, fontWeight: 700 }}
        >
          Salud de la tienda
        </Typography>
        {pending > 0 ? (
          <StatusPill
            label={`${pending} ${plural(pending, 'pendiente', 'pendientes')}`}
            tone="warning"
          />
        ) : (
          !loading && (
            <StatusPill
              label="Todo en orden"
              tone="success"
            />
          )
        )}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))',
          gap: 1.25,
        }}
      >
        {checks.map((check) => (
          <HealthTile
            key={check.key}
            check={check}
          />
        ))}
      </Box>
    </PanelCard>
  );
}
