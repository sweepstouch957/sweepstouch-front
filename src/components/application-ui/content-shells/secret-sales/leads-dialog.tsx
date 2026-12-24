'use client';

import { tableSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  EmptyBlock,
  kitButton,
  PANEL,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useSecretSaleLeads } from '@/hooks/fetching/secret-sales/useSecretSales';
import type { SecretSale, SecretSaleLead } from '@/services/secret-sale.service';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  type Theme,
} from '@mui/material';
import { formatUsPhone, friendlyDateTime, peopleLabel } from './constants';
import { leadsCsv, leadsFileName } from './leads-csv';

const TITLE_ID = 'secret-sale-leads-title';

interface Props {
  sale: SecretSale;
  onClose: () => void;
}

const timesLabel = (count: number) => (count === 1 ? '1 vez' : `${count} veces`);

function LeadsTable({ leads }: { leads: SecretSaleLead[] }) {
  return (
    <TableContainer>
      <Table sx={{ minWidth: 640, ...tableSx }}>
        <TableHead>
          <TableRow>
            <TableCell scope="col">Nombre</TableCell>
            <TableCell scope="col">Correo</TableCell>
            <TableCell scope="col">Teléfono</TableCell>
            <TableCell
              scope="col"
              className="num"
            >
              Lo abrió
            </TableCell>
            <TableCell scope="col">Última vez</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {leads.map((lead) => (
            <TableRow key={lead._id}>
              <TableCell
                component="th"
                scope="row"
              >
                {lead.firstName} {lead.lastName}
              </TableCell>
              <TableCell>{lead.email}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatUsPhone(lead.phone)}</TableCell>
              <TableCell className="num">{timesLabel(lead.unlockCount)}</TableCell>
              <TableCell className="soft">{friendlyDateTime(lead.lastUnlockAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

const lineSx = { fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

function LeadCards({ leads }: { leads: SecretSaleLead[] }) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {leads.map((lead) => (
        <Box
          component="li"
          key={lead._id}
          sx={{
            px: 2.25,
            py: 1.5,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
            {lead.firstName} {lead.lastName}
          </Typography>
          <Typography sx={lineSx}>{lead.email}</Typography>
          <Typography sx={lineSx}>{formatUsPhone(lead.phone)}</Typography>
          <Typography sx={lineSx}>
            Lo abrió {timesLabel(lead.unlockCount)} · última vez el {friendlyDateTime(lead.lastUnlockAt)}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Quiénes dejaron sus datos para ver un volante. Se monta sólo abierto. */
export function LeadsDialog({ sale, onClose }: Props) {
  const { data: leads, isPending } = useSecretSaleLeads(sale._id);
  const isPhone = useMediaQuery((t: Theme) => t.breakpoints.down('sm'));
  const Rows = isPhone ? LeadCards : LeadsTable;

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([leadsCsv(leads ?? [])], { type: 'text/csv;charset=utf-8;' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = leadsFileName(sale.title);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen={isPhone}
      maxWidth="md"
      fullWidth
      aria-labelledby={TITLE_ID}
      PaperProps={{
        sx: { borderRadius: isPhone ? 0 : `${PANEL.radiusCard}px`, backgroundImage: 'none' },
      }}
    >
      <Box sx={{ px: 2.25, py: 1.75 }}>
        <Typography
          id={TITLE_ID}
          component="h2"
          sx={{ m: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }}
        >
          Personas que abrieron «{sale.title}»
        </Typography>
        <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}>
          {leads?.length ? `${peopleLabel(leads.length)}. ` : ''}
          Escanearon el código QR de la tienda y dejaron sus datos para ver este volante.
        </Typography>
      </Box>

      <DialogContent
        dividers
        sx={{ p: 0 }}
      >
        {isPending ? (
          <Stack
            gap={1}
            sx={{ p: 2 }}
            aria-busy
            aria-label="Cargando personas"
          >
            {[0, 1, 2, 3].map((i) => (
              <Skeleton
                key={i}
                variant="rounded"
                height={44}
              />
            ))}
          </Stack>
        ) : !leads?.length ? (
          <EmptyBlock
            title="Todavía nadie lo ha abierto"
            hint="Las personas aparecen aquí en cuanto escanean el código QR y dejan sus datos."
          />
        ) : (
          <Rows leads={leads} />
        )}
      </DialogContent>

      <DialogActions sx={{ px: 2.25, py: 1.5, flexWrap: 'wrap', gap: 1 }}>
        <Button
          onClick={download}
          disabled={!leads?.length}
          sx={kitButton.outline}
        >
          Descargar la lista
        </Button>
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
