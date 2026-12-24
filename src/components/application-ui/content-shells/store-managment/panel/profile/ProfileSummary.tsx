'use client';

import CampaignRounded from '@mui/icons-material/CampaignRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import MonitorHeartRounded from '@mui/icons-material/MonitorHeartRounded';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import TabletAndroidRounded from '@mui/icons-material/TabletAndroidRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Stack, Typography } from '@mui/material';
import { KpiCard, KpiRow, PanelCard, SectionHeader, StatusPill } from '../../panel-kit';
import { MEMBERSHIP_LABEL, statusMeta } from './constants';
import { formatAge } from './dates';

/** Los números del resumen. `null` = todavía cargando. */
export interface ProfileSummaryData {
  audience: number;
  /** Campañas que ya salieron (completadas o en curso), no borradores ni agendadas. */
  campaignsSent: number | null;
  /** Clientes alcanzados por esas campañas. */
  audienceReached: number | null;
  /** Tablets reales de la tienda: el mismo conteo que el menú y "Tablets y equipos". */
  tablets: number | null;
  membershipType: string;
  startContractDate: string;
  status: string;
  contracts: number;
  contacts: number;
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Los cuatro KPIs de la portada. Sólo lectura: lo guardado, nunca lo que se está editando. */
export function ProfileKpis({ data }: { data: ProfileSummaryData }) {
  const status = statusMeta(data.status);

  return (
    <KpiRow>
      <KpiCard
        icon={<PeopleAltRounded sx={{ fontSize: 17, color: 'primary.main' }} />}
        label="Audiencia opt-in"
        value={data.audience.toLocaleString()}
      />
      <KpiCard
        icon={<CampaignRounded sx={{ fontSize: 17, color: 'info.main' }} />}
        label="Campañas enviadas"
        value={data.campaignsSent === null ? '—' : data.campaignsSent.toLocaleString()}
        delta={
          data.audienceReached === null
            ? undefined
            : `${data.audienceReached.toLocaleString()} alcanzadas`
        }
      />
      <KpiCard
        icon={<TabletAndroidRounded sx={{ fontSize: 17, color: 'success.main' }} />}
        label="Tablets en piso"
        value={data.tablets === null ? '—' : data.tablets}
        delta={MEMBERSHIP_LABEL[data.membershipType] ?? undefined}
      />
      <KpiCard
        icon={<HistoryRounded sx={{ fontSize: 17, color: 'warning.main' }} />}
        label="Antigüedad"
        value={formatAge(data.startContractDate)}
        delta={status.label}
        tone={status.tone === 'success' ? 'success' : 'warning'}
      />
    </KpiRow>
  );
}

/**
 * Salud de la tienda: cuatro chequeos que cruzan lo que la pantalla ya cargó.
 * Cada línea dice el hecho, no la regla — "sin contrato firmado" se entiende.
 */
export function StoreHealthCard({ data }: { data: ProfileSummaryData }) {
  const { tablets, campaignsSent, contracts, contacts } = data;
  const checks = [
    {
      area: 'Equipos',
      // Mientras carga no es un pendiente: todavía no se sabe.
      ok: tablets === null || tablets > 0,
      text:
        tablets === null
          ? 'Consultando tablets…'
          : tablets > 0
            ? `${tablets} ${plural(tablets, 'tablet registrada', 'tablets registradas')}`
            : 'Sin tablets registradas',
    },
    {
      area: 'Campañas',
      ok: campaignsSent === null || campaignsSent > 0,
      text:
        campaignsSent === null
          ? 'Consultando campañas…'
          : campaignsSent > 0
            ? `${campaignsSent.toLocaleString()} ${plural(campaignsSent, 'campaña enviada', 'campañas enviadas')}`
            : 'Todavía sin campañas',
    },
    {
      area: 'Contratos',
      ok: contracts > 0,
      text:
        contracts > 0
          ? `${contracts} ${plural(contracts, 'contrato', 'contratos')} en archivo`
          : 'Sin contrato firmado en archivo',
    },
    {
      // Mismo dato que la tarjeta Contactos: el teléfono/email de la tienda no dice a quién llamar.
      area: 'Contacto',
      ok: contacts > 0,
      text:
        contacts > 0
          ? `${contacts} ${plural(contacts, 'contacto registrado', 'contactos registrados')}`
          : 'Sin dueño ni gerente de contacto',
    },
  ];
  const pending = checks.filter((check) => !check.ok).length;

  return (
    <PanelCard>
      <SectionHeader
        icon={<MonitorHeartRounded sx={{ fontSize: 18, color: 'success.main' }} />}
        title="Salud de la tienda"
        action={
          pending > 0 ? (
            <StatusPill
              label={`${pending} ${plural(pending, 'pendiente', 'pendientes')}`}
              tone="warning"
            />
          ) : (
            <StatusPill
              label="Todo en orden"
              tone="success"
            />
          )
        }
      />
      <Stack sx={{ p: 2.25 }}>
        {checks.map((check) => (
          <Stack
            key={check.area}
            direction="row"
            alignItems="center"
            gap={1.25}
            sx={{ py: 0.85 }}
          >
            {check.ok ? (
              <CheckRounded sx={{ fontSize: 17, color: 'success.main' }} />
            ) : (
              <WarningAmberRounded sx={{ fontSize: 17, color: 'warning.main' }} />
            )}
            <Typography sx={{ fontSize: 12.5, flex: 1, minWidth: 0 }}>{check.text}</Typography>
            <Typography
              sx={{ fontSize: 11, fontWeight: 600, color: 'text.disabled', flexShrink: 0 }}
            >
              {check.area}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </PanelCard>
  );
}
