'use client';

/** Piezas que comparten la tabla (escritorio) y las tarjetas (teléfono) del listado general. */
import type { Campaing } from '@/models/campaing';
import type { RcsCampaignSummary } from '@/services/campaing.service';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import { Avatar, Box, IconButton, Stack, Tooltip } from '@mui/material';
import type { MouseEvent, ReactNode } from 'react';
import { StatusPill } from '../../content-shells/store-managment/panel-kit';
import { nySale, openStore, STORE_STATUS } from './campaign-constants';
import { typeLabel } from './StoreCampaignsTable';

/** Lo que se puede hacer con una campaña desde el listado. */
export interface CampaignRowHandlers {
  onStats: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (campaign: Campaing) => void;
}

/** Que tocar un control de la fila no abra además los resultados. */
const stopRowClick =(e: MouseEvent) => e.stopPropagation();

export const titleOf = (campaign: Pick<Campaing, 'title'>) => campaign.title || 'Sin título';

/** "Jue 24 dic · 10:00 am, hora NY": el envío siempre se programa en hora de Nueva York. */
export function saleLabel(startDate?: Date | string | null) {
  const sale = nySale(startDate);
  return sale ? `${sale.day} · ${sale.time}, hora NY` : 'Sin fecha';
}

export function CampaignStatusPill({ status }: { status: Campaing['status'] }) {
  const meta = STORE_STATUS[status] ?? { label: String(status || '—'), tone: 'neutral' as const };
  return (
    <StatusPill
      label={meta.label}
      tone={meta.tone}
      dot={false}
    />
  );
}

/** Cómo sale el mensaje: "SMS", "MMS", "MMS + RCS"… */
export function TypeTag({ campaign, rcs }: { campaign: Campaing; rcs?: RcsCampaignSummary }) {
  return (
    <Box
      component="span"
      title={rcs ? `Con tarjetas RCS: llegaron ${rcs.rcsDelivered} de ${rcs.picked}` : undefined}
      sx={{
        px: 0.9,
        py: 0.2,
        borderRadius: '6px',
        bgcolor: 'action.hover',
        color: 'text.secondary',
        fontSize: 11.5,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {typeLabel(campaign)}
    </Box>
  );
}

/** La tienda de la campaña: logo y nombre. Abre su ficha en otra pestaña. */
export function StoreLink({ campaign }: { campaign: Campaing }) {
  const name = campaign.store?.name;
  if (!name) return <Box sx={{ fontSize: 13.5, color: 'text.disabled' }}>Sin tienda</Box>;
  return (
    <Box
      component="button"
      type="button"
      title={name}
      aria-label={`Abrir la tienda ${name}`}
      onClick={(e: MouseEvent) => {
        stopRowClick(e);
        openStore(campaign);
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        maxWidth: '100%',
        minWidth: 0,
        p: 0,
        border: 0,
        bgcolor: 'transparent',
        color: 'text.primary',
        fontFamily: 'inherit',
        fontSize: 14,
        fontWeight: 700,
        lineHeight: 1.3,
        textAlign: 'left',
        cursor: 'pointer',
        '&:hover': { color: 'primary.main' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', borderRadius: 1 },
      }}
    >
      <Avatar
        variant="rounded"
        src={campaign.store?.image}
        alt=""
        sx={{
          width: 34,
          height: 34,
          borderRadius: '9px',
          border: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
        }}
      />
      <Box
        component="span"
        sx={{
          minWidth: 0,
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflowWrap: 'anywhere',
        }}
      >
        {name}
      </Box>
    </Box>
  );
}

const actionSx = {
  width: 30,
  height: 30,
  borderRadius: '8px',
  color: 'primary.main',
  '& svg': { fontSize: 18 },
} as const;

/** Un botón de sólo icono: la palabra sale al pasar el mouse y la leen los lectores de pantalla. */
function IconAction({
  label,
  hint,
  onClick,
  danger = false,
  children,
}: {
  label: string;
  hint: string;
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip
      title={hint}
      arrow
    >
      <IconButton
        aria-label={label}
        onClick={onClick}
        sx={
          danger
            ? { ...actionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }
            : actionSx
        }
      >
        {children}
      </IconButton>
    </Tooltip>
  );
}

/**
 * Acciones de una campaña, en iconos (pedido del dueño: más compacto). Ver siempre; editar
 * mientras no se haya enviado; eliminar sólo si sigue programada.
 */
export function CampaignActions({
  campaign,
  onStats,
  onEdit,
  onDelete,
}: CampaignRowHandlers & { campaign: Campaing }) {
  const title = titleOf(campaign);
  const sent = campaign.status === 'completed';
  const see = sent ? 'Ver resultados' : 'Ver detalle';
  return (
    <Stack
      direction="row"
      gap={0.25}
      onClick={stopRowClick}
    >
      <IconAction
        label={`${see} de ${title}`}
        hint={see}
        onClick={() => onStats(campaign._id)}
      >
        {sent ? <BarChartRounded /> : <VisibilityOutlined />}
      </IconAction>
      {!sent && (
        <IconAction
          label={`Editar ${title}`}
          hint="Editar"
          onClick={() => onEdit(campaign._id)}
        >
          <EditOutlined />
        </IconAction>
      )}
      {campaign.status === 'scheduled' && (
        <IconAction
          label={`Eliminar ${title}`}
          hint="Eliminar"
          onClick={() => onDelete(campaign)}
          danger
        >
          <DeleteOutlineRounded />
        </IconAction>
      )}
    </Stack>
  );
}
