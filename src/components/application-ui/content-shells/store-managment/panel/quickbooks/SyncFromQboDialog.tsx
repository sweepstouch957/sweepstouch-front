'use client';

import {
  fmtDate,
  money,
} from '@/components/application-ui/content-shells/qbo-receivables/constants';
import type { QboSyncLedger } from '@/services/qbo.service';
import {
  QboPreviewChangedError,
  useQboSyncPreview,
  useQboSyncStore,
} from '@hooks/fetching/qbo/useQbo';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';

type Props = {
  storeId: string;
  onClose: () => void;
};

const LINE_KIND: Record<string, string> = {
  campaign: 'Campaña',
  membership: 'Membresía',
  optin: 'Opt-in',
};

const LEDGER_ROWS: Array<{ key: keyof QboSyncLedger; label: string; isMoney?: boolean }> = [
  { key: 'invoices', label: 'Facturas' },
  { key: 'payments', label: 'Pagos' },
  { key: 'invoicedTotal', label: 'Facturado', isMoney: true },
  { key: 'paidTotal', label: 'Pagado', isMoney: true },
  { key: 'pending', label: 'Pendiente', isMoney: true },
];

/** El nombre escrito coincide con el de la tienda (sin fijarse en mayúsculas ni espacios de más). */
export const sameStoreName = (typed: string, storeName?: string | null) => {
  const expected = storeName?.trim();
  // Sin nombre que pedir, la casilla de "Entiendo…" es la única confirmación.
  return !expected || typed.trim().toUpperCase() === expected.toUpperCase();
};

function LedgerColumn({
  title,
  tone,
  ledger,
}: {
  title: string;
  tone: 'error' | 'success';
  ledger: QboSyncLedger;
}) {
  return (
    <Paper variant="outlined"
sx={{ p: 2, borderRadius: 2, flex: 1, borderColor: `${tone}.main` }}>
      <Typography
        variant="body2"
        fontWeight={700}
        color={`${tone}.main`}
        sx={{ textTransform: 'uppercase' }}
      >
        {title}
      </Typography>
      <Stack spacing={0.5}
sx={{ mt: 1 }}
divider={<Divider flexItem />}>
        {LEDGER_ROWS.map((row) => (
          <Stack key={row.key}
direction="row"
justifyContent="space-between">
            <Typography variant="body2"
color="text.secondary">
              {row.label}
            </Typography>
            <Typography variant="body2"
fontWeight={600}>
              {row.isMoney ? money(ledger[row.key]) : ledger[row.key]}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}

/**
 * Confirmación de una operación irreversible: borra las facturas y pagos de la tienda
 * en Sweepstouch y los reemplaza por los de QuickBooks.
 *
 * Se monta sólo mientras está abierto y el preview nunca sale de cache. Además, al
 * confirmar se pide otro preview: si cambió respecto del que se aceptó, no se borra nada
 * y hay que revisar y aceptar de nuevo.
 */
export function SyncFromQboDialog({ storeId, onClose }: Props) {
  const preview = useQboSyncPreview(storeId, { enabled: true });
  const sync = useQboSyncStore(storeId);
  const [understood, setUnderstood] = useState(false);
  const [typedName, setTypedName] = useState('');

  // Sólo se muestra (y se puede aceptar) un preview recién traído y sin error.
  const data = preview.isError || preview.isFetching ? undefined : preview.data;
  // Además de marcar la casilla hay que escribir el nombre: nadie reemplaza la tienda equivocada.
  const nameOk = sameStoreName(typedName, data?.storeName);
  const accepted = understood && nameOk;
  const previewChanged = sync.error instanceof QboPreviewChangedError;
  const losingData = Boolean(
    data && data.willDelete.invoices > 0 && data.willImport.invoices < data.willDelete.invoices
  );

  const replace = () => {
    if (!data || !accepted || sync.isPending) return;
    sync.mutate(data, {
      onSuccess: onClose,
      // Cambió o falló: la aceptación anterior ya no vale.
      onError: () => {
        setUnderstood(false);
        setTypedName('');
      },
    });
  };

  return (
    // Mientras reemplaza no se puede cerrar: ni con Esc ni tocando afuera.
    <Dialog open
onClose={sync.isPending ? undefined : onClose}
maxWidth="md"
fullWidth>
      <DialogTitle>
        <Stack direction="row"
alignItems="center"
spacing={1}>
          <WarningAmberRoundedIcon color="error" />
          <span>Reemplazar facturación con la de QuickBooks</span>
        </Stack>
      </DialogTitle>

      {(preview.isFetching || sync.isPending) && <LinearProgress />}

      <DialogContent dividers>
        {preview.isFetching && <Skeleton variant="rounded"
height={220} />}

        {preview.isError && !preview.isFetching && (
          <Alert
            severity="error"
            action={
              <Button color="inherit"
size="small"
onClick={() => void preview.refetch()}>
                Reintentar
              </Button>
            }
          >
            {(preview.error as any)?.response?.data?.message ||
              'No se pudo consultar qué se borraría y qué entraría. Sin esa revisión no se puede reemplazar.'}
          </Alert>
        )}

        {data && (
          <>
            {previewChanged && (
              <Alert severity="error"
sx={{ mb: 2 }}>
                <AlertTitle>Los números cambiaron</AlertTitle>
                Mientras revisabas cambió lo que hay en Sweepstouch o en QuickBooks. No se
                reemplazó nada. Estos son los números de ahora: revísalos y vuelve a aceptar.
              </Alert>
            )}

            <Alert severity="error"
sx={{ mb: 2.5 }}>
              <AlertTitle>Esto no se puede deshacer</AlertTitle>
              Se borran las {data.willDelete.invoices} facturas y {data.willDelete.payments} pagos
              de <strong>{data.storeName}</strong> en Sweepstouch, y se reemplazan por los de
              QuickBooks. Los archivos adjuntos de las facturas borradas dejan de verse aquí.
            </Alert>

            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              alignItems="center"
              sx={{ mb: 2.5 }}
            >
              <LedgerColumn title="Se borra (Sweepstouch)"
tone="error"
ledger={data.willDelete} />
              <ArrowForwardRoundedIcon color="action" />
              <LedgerColumn title="Entra (QuickBooks)"
tone="success"
ledger={data.willImport} />
            </Stack>

            {losingData && (
              <Alert severity="error"
sx={{ mb: 2 }}>
                QuickBooks tiene <strong>menos</strong> facturas que Sweepstouch (
                {data.willImport.invoices} vs {data.willDelete.invoices}). Si el cliente de
                QuickBooks está duplicado, aquí se pierde historial. Revisa los duplicados antes.
              </Alert>
            )}

            {data.sample.length > 0 && (
              <>
                <Typography variant="subtitle2"
fontWeight={600}
sx={{ mb: 1 }}>
                  Últimas facturas que entrarían
                </Typography>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Nº</TableCell>
                        <TableCell>Fecha</TableCell>
                        <TableCell>Concepto</TableCell>
                        <TableCell align="right">Total</TableCell>
                        <TableCell align="right">Debe</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.sample.map((inv, row) => (
                        // La muestra no trae id y hay facturas sin número: la posición es la llave.
                        <TableRow key={`${row}-${inv.docNumber ?? ''}-${inv.txnDate ?? ''}`}>
                          <TableCell>{inv.docNumber || '—'}</TableCell>
                          <TableCell>{fmtDate(inv.txnDate)}</TableCell>
                          <TableCell>
                            {inv.lines.length
                              ? inv.lines.map((l, i) => (
                                  <Typography key={i}
variant="body2"
display="block">
                                    {[LINE_KIND[l.kind], l.description || l.item || '—']
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </Typography>
                                ))
                              : '—'}
                          </TableCell>
                          <TableCell align="right">{money(inv.total)}</TableCell>
                          <TableCell align="right">{money(inv.balance)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </>
            )}

            <FormControlLabel
              sx={{ mt: 2 }}
              control={
                <Checkbox
                  checked={understood}
                  disabled={sync.isPending}
                  onChange={(e) => setUnderstood(e.target.checked)}
                  color="error"
                />
              }
              label={`Entiendo que se borran ${data.willDelete.invoices} facturas y ${data.willDelete.payments} pagos de esta tienda`}
            />

            {data.storeName && (
              <TextField
                size="small"
                fullWidth
                sx={{ mt: 1.5 }}
                value={typedName}
                disabled={sync.isPending}
                onChange={(e) => setTypedName(e.target.value)}
                label={`Escribe ${data.storeName} para confirmar`}
              />
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}
disabled={sync.isPending}
color="inherit">
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={!data || !accepted || sync.isPending}
          onClick={replace}
        >
          {sync.isPending ? 'Reemplazando…' : 'Reemplazar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default SyncFromQboDialog;
