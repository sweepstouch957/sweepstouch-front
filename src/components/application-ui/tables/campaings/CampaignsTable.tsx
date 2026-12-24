'use client';

import type { Campaing } from '@/models/campaing';
import type { RcsCampaignSummary } from '@/services/campaing.service';
import { DeleteRounded, Edit, OpenInNewRounded } from '@mui/icons-material';
import {
  Avatar,
  Box,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import numeral from 'numeral';
import type { MouseEvent } from 'react';
import { SkeletonTableRow } from '../../skeleton/table/table';
import {
  CampaignStatusChip,
  deliveryPctOf,
  getRateColor,
  nyStart,
  openStore,
  platformColors,
} from './campaign-constants';
import { isMixed, MixedTypeCell } from './MixedRcsSummary';

interface CampaignsTableProps {
  campaigns: Campaing[];
  isLoading: boolean;
  /** Resumen RCS de las campañas MIXED de la página (useMixedRcsSummary). */
  rcsSummary: Record<string, RcsCampaignSummary>;
  /** En el panel de una tienda la columna Tienda sobra: su lugar lo toma el título. */
  showStore?: boolean;
  onStats: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (campaign: Campaing) => void;
}

const stop = (e: MouseEvent) => e.stopPropagation();

/** Listado de campañas en tabla (escritorio). La fila entera abre las estadísticas. */
export default function CampaignsTable({
  campaigns,
  isLoading,
  rcsSummary,
  showStore = true,
  onStats,
  onEdit,
  onDelete,
}: CampaignsTableProps) {
  const theme = useTheme();
  // Con la tienda a la vista el título se esconde en lg (no cabe); sin ella, siempre va.
  const titleDisplay = showStore ? { lg: 'none', xl: 'table-cell' } : undefined;

  return (
    <TableContainer sx={{ maxHeight: 720 }}>
      <Table
        stickyHeader
        size="small"
        sx={{
          tableLayout: 'fixed',
          width: '100%',
          '& .MuiTableCell-root': { py: 0.75, px: 0.75 },
          '& .MuiTableCell-head': { py: 0.75 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 68 }}>Tipo</TableCell>
            <TableCell sx={{ width: 120 }}>Envío (NY)</TableCell>
            {showStore && <TableCell sx={{ width: '20%' }}>Tienda</TableCell>}
            {/* Se oculta en lg igual que su celda del body: si el header queda y la celda
                no, toda la fila se corre una columna. */}
            <TableCell sx={{ width: showStore ? '15%' : 'auto', display: titleDisplay }}>
              Campaña
            </TableCell>
            <TableCell sx={{ width: 88 }}>Proveedor</TableCell>
            <TableCell sx={{ width: 78 }}>Audiencia</TableCell>
            <TableCell sx={{ width: 88 }}>Costo</TableCell>
            <TableCell sx={{ width: 64 }}>Entrega</TableCell>
            <TableCell sx={{ width: 108 }}>Estado</TableCell>
            <TableCell
              align="center"
              sx={{ width: 96 }}
            >
              Acciones
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonTableRow key={i} />)
            : campaigns.map((campaign) => {
                const sent = campaign?.sent ?? 0;
                const audience = campaign?.audience ?? 0;
                const rate = deliveryPctOf(campaign);
                const start = nyStart(campaign.startDate);
                const platformColor = campaign.platform
                  ? (platformColors(theme)[campaign.platform] ?? theme.palette.text.disabled)
                  : null;

                return (
                  <TableRow
                    key={campaign._id}
                    hover
                    sx={{ cursor: 'pointer', '&:hover': { bgcolor: theme.palette.action.hover } }}
                    onClick={() => onStats(campaign._id)}
                  >
                    <TableCell onClick={stop}>
                      {isMixed(campaign) ? (
                        <MixedTypeCell s={rcsSummary[campaign._id]} />
                      ) : (
                        <Typography sx={{ fontSize: 12, fontWeight: 800, color: 'text.secondary' }}>
                          {campaign.type}
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell onClick={stop}>
                      <Typography
                        sx={{ fontSize: 13, fontWeight: 650 }}
                        noWrap
                      >
                        {start?.day ?? '-'}
                      </Typography>
                      {start && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={600}
                          noWrap
                          display="block"
                        >
                          {start.time} NY
                        </Typography>
                      )}
                    </TableCell>

                    {showStore && (
                    <TableCell
                      sx={{ width: '20%' }}
                      onClick={stop}
                    >
                      <Box
                        display="flex"
                        alignItems="center"
                        gap={1}
                        sx={{ minWidth: 0 }}
                      >
                        <Avatar
                          variant="rounded"
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: '9px',
                            cursor: 'pointer',
                            border: `1px solid ${theme.palette.divider}`,
                            flexShrink: 0,
                          }}
                          src={campaign.store?.image}
                          onClick={() => openStore(campaign)}
                        />
                        <Tooltip
                          title={campaign.store?.name || ''}
                          placement="top"
                          arrow
                        >
                          <Typography
                            variant="subtitle2"
                            fontWeight={800}
                            noWrap
                            onClick={() => openStore(campaign)}
                            sx={{
                              cursor: 'pointer',
                              lineHeight: 1.25,
                              minWidth: 0,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: 'block',
                            }}
                          >
                            {campaign.store?.name || '-'}
                          </Typography>
                        </Tooltip>
                      </Box>
                    </TableCell>
                    )}

                    <TableCell sx={{ display: titleDisplay }}>
                      <Tooltip
                        title={campaign.title || ''}
                        placement="top"
                        arrow
                      >
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          sx={{
                            display: '-webkit-box',
                            WebkitBoxOrient: 'vertical',
                            WebkitLineClamp: 2,
                            overflow: 'hidden',
                            lineHeight: 1.3,
                            fontSize: 12,
                          }}
                        >
                          {campaign.title || (
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.disabled"
                            >
                              Sin título
                            </Typography>
                          )}
                        </Typography>
                      </Tooltip>
                    </TableCell>

                    <TableCell onClick={stop}>
                      {campaign.platform ? (
                        <Stack
                          direction="row"
                          spacing={0.75}
                          alignItems="center"
                          sx={{ minWidth: 0 }}
                        >
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: platformColor ?? 'text.disabled',
                              flexShrink: 0,
                            }}
                          />
                          <Typography
                            variant="caption"
                            fontWeight={700}
                            textTransform="capitalize"
                            noWrap
                          >
                            {campaign.platform}
                          </Typography>
                        </Stack>
                      ) : (
                        <Typography
                          variant="caption"
                          color="text.disabled"
                        >
                          N/A
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell>
                      <Typography
                        variant="body2"
                        noWrap
                      >
                        {audience.toLocaleString()}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography
                        variant="body2"
                        fontWeight={900}
                      >
                        {numeral(campaign.cost || 0).format('$0,0.00')}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Tooltip
                        title={`${sent.toLocaleString()} / ${audience.toLocaleString()}`}
                        placement="top"
                        arrow
                      >
                        <Typography
                          variant="body2"
                          fontWeight={900}
                          sx={{
                            color: getRateColor(theme, rate),
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {rate}%
                        </Typography>
                      </Tooltip>
                    </TableCell>

                    <TableCell onClick={stop}>
                      <CampaignStatusChip status={campaign.status} />
                    </TableCell>

                    <TableCell
                      align="center"
                      onClick={stop}
                    >
                      <Stack
                        direction="row"
                        spacing={0.25}
                        justifyContent="center"
                      >
                        <Tooltip
                          title="Ver estadísticas"
                          arrow
                        >
                          <IconButton
                            onClick={() => onStats(campaign._id)}
                            color="info"
                            size="small"
                            sx={{ p: 0.5 }}
                          >
                            <OpenInNewRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {campaign.status !== 'completed' && (
                          <Tooltip
                            title="Editar campaña"
                            arrow
                          >
                            <IconButton
                              onClick={() => onEdit(campaign._id)}
                              color="primary"
                              size="small"
                              sx={{ p: 0.5 }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {campaign.status === 'scheduled' && (
                          <Tooltip
                            title="Eliminar campaña"
                            arrow
                          >
                            <IconButton
                              onClick={() => onDelete(campaign)}
                              color="error"
                              size="small"
                              sx={{ p: 0.5 }}
                            >
                              <DeleteRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
