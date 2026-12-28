'use client';

import type { Campaing } from '@/models/campaing';
import type { RcsCampaignSummary } from '@/services/campaing.service';
import {
  Box,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import numeral from 'numeral';
import type { MouseEvent, ReactNode } from 'react';
import { StatusPill } from '../../content-shells/store-managment/panel-kit';
import { deliveryPctOf, nySale, STORE_STATUS } from './campaign-constants';
import { isMixed } from './MixedRcsSummary';

interface Props {
  campaigns: Campaing[];
  isLoading: boolean;
  /** Resumen RCS de las campañas con tarjetas de la página (useMixedRcsSummary). */
  rcsSummary: Record<string, RcsCampaignSummary>;
  /** La campaña que se puede repetir con fechas nuevas (hoy, sólo la última de la tienda). */
  duplicableId?: string;
  onDuplicate?: () => void;
  onStats: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (campaign: Campaing) => void;
}

const DASH = '—';
const stop = (e: MouseEvent) => e.stopPropagation();

/** Tipo en palabras del diseño: "MMS", "SMS", "MMS + RCS" o "RCS". */
export function typeLabel(campaign: Pick<Campaing, 'type' | 'channel' | 'image'>) {
  if (campaign.channel === 'rcs') return 'RCS';
  if (isMixed(campaign)) return `${campaign.image ? 'MMS' : 'SMS'} + RCS`;
  return campaign.type || DASH;
}

/** Los tres datos numéricos de la fila; "—" cuando todavía no hay nada que mostrar. */
export function rowNumbers(campaign: Campaing) {
  const audience = campaign.audience ?? 0;
  const cost = Number(campaign.cost) || 0;
  const sent = campaign.status === 'completed' || (campaign.sent ?? 0) > 0;
  const pending = campaign.status === 'scheduled' || campaign.status === 'draft';
  return {
    audience: audience > 0 ? audience.toLocaleString('en-US') : DASH,
    rate: sent && audience > 0 ? `${deliveryPctOf(campaign)}%` : DASH,
    cost: cost > 0 ? numeral(cost).format('$0,0.00') : DASH,
    // Antes de salir el costo es audiencia × tarifa: se recalcula al enviar.
    costHint: pending && cost > 0 ? 'Estimado' : '',
  };
}

const headSx = {
  py: 1.1,
  px: 2,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'text.secondary',
  bgcolor: 'action.hover',
  borderBottom: '1px solid',
  borderColor: 'divider',
  whiteSpace: 'nowrap',
} as const;

const cellSx = {
  py: 1.25,
  px: 2,
  fontSize: 13.5,
  borderColor: 'divider',
  verticalAlign: 'top',
} as const;

const numSx = { ...cellSx, textAlign: 'right', fontVariantNumeric: 'tabular-nums' } as const;

/** Acción de la fila en texto rosa, como los enlaces del diseño. */
function RowAction({
  children,
  onClick,
  title,
  danger = false,
}: {
  children: ReactNode;
  onClick: () => void;
  title?: string;
  danger?: boolean;
}) {
  return (
    <Box
      component="button"
      type="button"
      title={title}
      onClick={(e: MouseEvent) => {
        e.stopPropagation();
        onClick();
      }}
      sx={{
        minHeight: 28,
        px: 0.25,
        border: 0,
        bgcolor: 'transparent',
        fontFamily: 'inherit',
        fontSize: 12.5,
        fontWeight: 700,
        cursor: 'pointer',
        color: danger ? 'error.main' : 'primary.main',
        '&:hover': { textDecoration: 'underline' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', borderRadius: 1 },
      }}
    >
      {children}
    </Box>
  );
}

const SkeletonRow = () => (
  <TableRow>
    {[160, 80, 90, 50, 40, 60].map((width, i) => (
      <TableCell
        key={i}
        sx={cellSx}
      >
        <Skeleton
          variant="text"
          width={width}
          sx={{ ml: i > 2 ? 'auto' : 0 }}
        />
      </TableCell>
    ))}
  </TableRow>
);

/**
 * Listado de campañas dentro de una tienda, calcado al diseño: Campaña (título, tipo y
 * acciones) · Estado · Sale · Audiencia · Entrega · Costo. La fila entera abre los resultados.
 */
export default function StoreCampaignsTable({
  campaigns,
  isLoading,
  rcsSummary,
  duplicableId,
  onDuplicate,
  onStats,
  onEdit,
  onDelete,
}: Props) {
  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table sx={{ minWidth: 760, tableLayout: 'fixed' }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ ...headSx, width: '32%' }}>Campaña</TableCell>
            <TableCell sx={{ ...headSx, width: '14%' }}>Estado</TableCell>
            <TableCell sx={{ ...headSx, width: '17%' }}>Sale</TableCell>
            <TableCell sx={{ ...headSx, width: '12%', textAlign: 'right' }}>Audiencia</TableCell>
            <TableCell sx={{ ...headSx, width: '10%', textAlign: 'right' }}>Entrega</TableCell>
            <TableCell sx={{ ...headSx, width: '15%', textAlign: 'right' }}>Costo</TableCell>
          </TableRow>
        </TableHead>
        <TableBody sx={{ '& tr:last-of-type td, & tr:last-of-type th': { borderBottom: 0 } }}>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            : campaigns.map((campaign) => {
                const status = STORE_STATUS[campaign.status] ?? {
                  label: String(campaign.status || DASH),
                  tone: 'neutral' as const,
                };
                const sale = nySale(campaign.startDate);
                const numbers = rowNumbers(campaign);
                const rcs = rcsSummary[campaign._id];
                const done = campaign.status === 'completed';

                return (
                  <TableRow
                    key={campaign._id}
                    hover
                    onClick={() => onStats(campaign._id)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell
                      component="th"
                      scope="row"
                      sx={cellSx}
                    >
                      <Typography
                        title={campaign.title || undefined}
                        noWrap
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          color: campaign.title ? 'text.primary' : 'text.disabled',
                        }}
                      >
                        {campaign.title || 'Sin título'}
                      </Typography>
                      <Box
                        onClick={stop}
                        sx={{
                          mt: 0.25,
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          columnGap: 1,
                          cursor: 'default',
                        }}
                      >
                        <Box
                          component="span"
                          title={
                            rcs
                              ? `Con tarjetas RCS: llegaron ${rcs.rcsDelivered} de ${rcs.picked}`
                              : undefined
                          }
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
                        {done ? (
                          <RowAction onClick={() => onStats(campaign._id)}>Ver resultados</RowAction>
                        ) : (
                          <RowAction onClick={() => onEdit(campaign._id)}>Editar</RowAction>
                        )}
                        {onDuplicate && campaign._id === duplicableId && (
                          <RowAction
                            title="Repite esta campaña: mismo texto e imagen, con fechas nuevas."
                            onClick={onDuplicate}
                          >
                            Duplicar
                          </RowAction>
                        )}
                        {campaign.status === 'scheduled' && (
                          <RowAction
                            danger
                            onClick={() => onDelete(campaign)}
                          >
                            Eliminar
                          </RowAction>
                        )}
                      </Box>
                    </TableCell>

                    <TableCell sx={cellSx}>
                      <StatusPill
                        label={status.label}
                        tone={status.tone}
                        dot={false}
                      />
                    </TableCell>

                    <TableCell sx={cellSx}>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                        {sale?.day ?? 'Sin fecha'}
                      </Typography>
                      {sale && (
                        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                          {sale.time}
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell sx={numSx}>{numbers.audience}</TableCell>
                    <TableCell sx={{ ...numSx, fontWeight: 700 }}>{numbers.rate}</TableCell>
                    <TableCell sx={numSx}>
                      <Box sx={{ fontWeight: 700 }}>{numbers.cost}</Box>
                      {numbers.costHint && (
                        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                          {numbers.costHint}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
