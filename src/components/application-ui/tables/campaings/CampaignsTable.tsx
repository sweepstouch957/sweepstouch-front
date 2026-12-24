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
import { tableSx } from '../../content-shells/store-managment/panel/billing/billing-ui';
import { nySale, platformLabel } from './campaign-constants';
import {
  CampaignActions,
  CampaignStatusPill,
  StoreLink,
  titleOf,
  TypeTag,
  type CampaignRowHandlers,
} from './CampaignRowParts';
import { rowNumbers } from './StoreCampaignsTable';

interface CampaignsTableProps extends CampaignRowHandlers {
  campaigns: Campaing[];
  isLoading: boolean;
  /** Resumen RCS de las campañas con tarjetas de la página (useMixedRcsSummary). */
  rcsSummary: Record<string, RcsCampaignSummary>;
  /** Dentro de una tienda la columna Tienda sobra. */
  showStore?: boolean;
}

const secondLineSx = { fontSize: 12.5, color: 'text.secondary' } as const;

function SkeletonRows({ columns }: { columns: number }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <TableRow key={row}>
          {Array.from({ length: columns }, (__, cell) => (
            <TableCell key={cell}>
              <Skeleton
                variant="text"
                width={cell === 0 ? '80%' : '60%'}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

/**
 * Listado general en pantallas anchas: Tienda (primero: es lo que se busca) · Campaña (título,
 * tipo y acciones) · Estado · Sale · Proveedor · Audiencia · Entrega · Costo. La fila entera abre los resultados.
 */
export default function CampaignsTable({
  campaigns,
  isLoading,
  rcsSummary,
  showStore = true,
  onStats,
  onEdit,
  onDelete,
}: CampaignsTableProps) {
  return (
    <TableContainer aria-busy={isLoading}>
      <Table
        sx={{
          minWidth: showStore ? 1080 : 900,
          tableLayout: 'fixed',
          ...tableSx,
          '& th, & td': { ...tableSx['& th, & td'], px: 1.5, verticalAlign: 'top' },
          '& tr > :first-of-type': { pl: 2.25 },
        }}
      >
        <TableHead>
          <TableRow>
            {showStore && (
              <TableCell
                scope="col"
                sx={{ width: '25%' }}
              >
                Tienda
              </TableCell>
            )}
            <TableCell
              scope="col"
              sx={{ width: showStore ? '21%' : '36%' }}
            >
              Campaña
            </TableCell>
            <TableCell
              scope="col"
              sx={{ width: '10%' }}
            >
              Estado
            </TableCell>
            <TableCell
              scope="col"
              sx={{ width: showStore ? '12%' : '13%' }}
            >
              Sale
            </TableCell>
            <TableCell
              scope="col"
              sx={{ width: showStore ? '8%' : '9%' }}
            >
              Proveedor
            </TableCell>
            <TableCell
              scope="col"
              className="num"
              sx={{ width: showStore ? '8%' : '9%' }}
            >
              Audiencia
            </TableCell>
            <TableCell
              scope="col"
              className="num"
              sx={{ width: '7%' }}
            >
              Entrega
            </TableCell>
            <TableCell
              scope="col"
              className="num"
              sx={{ width: '9%' }}
            >
              Costo
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            <SkeletonRows columns={showStore ? 8 : 7} />
          ) : (
            campaigns.map((campaign) => {
              const sale = nySale(campaign.startDate);
              const numbers = rowNumbers(campaign);

              return (
                <TableRow
                  key={campaign._id}
                  hover
                  onClick={() => onStats(campaign._id)}
                  sx={{ cursor: 'pointer' }}
                >
                  {showStore && (
                    <TableCell>
                      <StoreLink campaign={campaign} />
                    </TableCell>
                  )}

                  <TableCell
                    component="th"
                    scope="row"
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
                      {titleOf(campaign)}
                    </Typography>
                    <Box
                      sx={{
                        mt: 0.25,
                        display: 'flex',
                        alignItems: 'center',
                        columnGap: 0.75,
                      }}
                    >
                      <TypeTag
                        campaign={campaign}
                        rcs={rcsSummary[campaign._id]}
                      />
                      <CampaignActions
                        campaign={campaign}
                        onStats={onStats}
                        onEdit={onEdit}
                        onDelete={onDelete}
                      />
                    </Box>
                  </TableCell>

                  <TableCell>
                    <CampaignStatusPill status={campaign.status} />
                  </TableCell>

                  <TableCell>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                      {sale?.day ?? 'Sin fecha'}
                    </Typography>
                    {sale && <Typography sx={secondLineSx}>{sale.time}, hora NY</Typography>}
                  </TableCell>

                  <TableCell className="soft">{platformLabel(campaign.platform) || '—'}</TableCell>

                  <TableCell className="num">{numbers.audience}</TableCell>
                  <TableCell
                    className="num"
                    sx={{ fontWeight: 700 }}
                  >
                    {numbers.rate}
                  </TableCell>
                  <TableCell className="num">
                    <Box sx={{ fontWeight: 700 }}>{numbers.cost}</Box>
                    {numbers.costHint && (
                      <Typography sx={secondLineSx}>{numbers.costHint}</Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
