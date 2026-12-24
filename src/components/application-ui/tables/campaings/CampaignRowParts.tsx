'use client';

/** Piezas que comparten la tabla (escritorio) y las tarjetas (teléfono) del listado general. */
import type { Campaing } from '@/models/campaing';
import type { RcsCampaignSummary } from '@/services/campaing.service';
import { Avatar, Box, Button, Stack } from '@mui/material';
import type { MouseEvent } from 'react';
import { rowActionSx } from '../../content-shells/store-managment/panel/billing/billing-ui';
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
        fontSize: 13.5,
        fontWeight: 600,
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
          width: 28,
          height: 28,
          borderRadius: '8px',
          border: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
        }}
      />
      <Box
        component="span"
        sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {name}
      </Box>
    </Box>
  );
}

/**
 * Acciones de una campaña, con texto. Ver siempre; editar mientras no se haya enviado;
 * eliminar sólo si sigue programada.
 */
export function CampaignActions({
  campaign,
  onStats,
  onEdit,
  onDelete,
}: CampaignRowHandlers & { campaign: Campaing }) {
  const title = titleOf(campaign);
  const sent = campaign.status === 'completed';
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      onClick={stopRowClick}
    >
      <Button
        onClick={() => onStats(campaign._id)}
        aria-label={`${sent ? 'Ver resultados' : 'Ver detalle'} de ${title}`}
        sx={rowActionSx}
      >
        {sent ? 'Ver resultados' : 'Ver detalle'}
      </Button>
      {!sent && (
        <Button
          onClick={() => onEdit(campaign._id)}
          aria-label={`Editar ${title}`}
          sx={rowActionSx}
        >
          Editar
        </Button>
      )}
      {campaign.status === 'scheduled' && (
        <Button
          color="inherit"
          onClick={() => onDelete(campaign)}
          aria-label={`Eliminar ${title}`}
          sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
        >
          Eliminar
        </Button>
      )}
    </Stack>
  );
}
