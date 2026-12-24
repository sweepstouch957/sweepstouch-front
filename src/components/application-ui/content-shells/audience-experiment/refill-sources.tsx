'use client';

import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  CardHead,
  tableSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { AudienceRefillResult } from '@/services/audienceExperiment.service';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { num } from './refill-model';

/** De qué tiendas inactivas salen los clientes y cuántos puso cada una este mes. */
export default function RefillSources({ sources }: { sources: AudienceRefillResult['sources'] }) {
  return (
    <PanelCard aria-label="De dónde salen los clientes">
      <CardHead
        title="De dónde salen los clientes"
        hint="Son tiendas inactivas. Se toma la misma cantidad de cada una. Para cambiarlas, ve a Ajustes."
      />
      {sources.length === 0 ? (
        <EmptyBlock
          title="Todavía no hay tiendas de origen"
          hint="Ve a Ajustes, elige al menos una tienda de origen y guarda."
        />
      ) : (
        <TableContainer>
          {/* Sólo tres columnas: en el teléfono los títulos bajan de renglón y la tabla cabe. */}
          <Table
            sx={{
              ...tableSx,
              '& th, & td': { ...tableSx['& th, & td'], px: { xs: 1.25, sm: 2.25 } },
              '& thead th, & thead th.num': { whiteSpace: 'normal' },
              '& tbody th': { ...tableSx['& tbody th'], overflowWrap: 'anywhere' },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell scope="col">Tienda de origen</TableCell>
                <TableCell
                  scope="col"
                  className="num"
                >
                  Clientes que tiene
                </TableCell>
                <TableCell
                  scope="col"
                  className="num"
                >
                  Puso este mes
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sources.map((source) => (
                <TableRow key={source.storeId}>
                  <TableCell
                    component="th"
                    scope="row"
                  >
                    {source.name}
                  </TableCell>
                  <TableCell className="num">{num(source.pool)}</TableCell>
                  <TableCell className="num">{num(source.provided)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </PanelCard>
  );
}
