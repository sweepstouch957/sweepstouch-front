import { Alert, Button, Checkbox, FormControlLabel, Stack } from '@mui/material';
import { useState } from 'react';
import DocumentPreview from './document-preview';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import TextField from './flow-text-field';
import { invoiceDraftDefaults, invoiceDraftPdf } from './invoice-draft';
import { effectiveFee, money, type Billing, type Deal } from './model';

export default function InvoiceDraftEditor({ deal }: { deal: Deal }) {
  const [billing, setBilling] = useState(() => invoiceDraftDefaults(deal));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const draft = { ...deal, billing, invoice: false };
  const patch = (value: Partial<Billing>) => setBilling((previous) => ({ ...previous, ...value }));
  const invalid =
    !billing.number.trim() || !billing.date || !billing.due || billing.due < billing.date;
  async function download() {
    setBusy(true);
    setError('');
    try {
      const blob = await invoiceDraftPdf(draft);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${billing.number.replace(/[^a-zA-Z0-9_-]/g, '_')}-borrador.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('No se pudo generar el PDF. Vuelve a intentarlo.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack spacing={1.5}>
      <Alert severity="info">
        Borrador temporal para comparar con QuickBooks. No se guarda en el expediente, no se emite
        ni se envía a QuickBooks. Los ajustes se reinician al salir de esta pestaña. No incluye
        cálculo de impuestos.
      </Alert>
      <FlowSection title="Borrador de factura">
        <FlowGrid>
          {(
            [
              ['number', 'Referencia del borrador'],
              ['date', 'Fecha'],
              ['due', 'Vencimiento'],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              label={label}
              size="small"
              type={key === 'number' ? 'text' : 'date'}
              value={billing[key]}
              disabled={busy}
              onChange={(event) => patch({ [key]: event.target.value })}
              inputProps={key === 'number' ? { maxLength: 80 } : undefined}
            />
          ))}
        </FlowGrid>
        {billing.due && billing.date && billing.due < billing.date && (
          <Alert severity="warning">
            El vencimiento no puede ser anterior a la fecha del borrador.
          </Alert>
        )}
        <FormControlLabel
          control={
            <Checkbox
              checked={billing.week}
              disabled={busy}
              onChange={(event) => patch({ week: event.target.checked })}
            />
          }
          label={`Incluir primera semana de membresía (${money(effectiveFee(deal, 'weekly'))})`}
        />
        {deal.installed &&
          deal.installation.items.some((item) => item.quoted !== item.installed) && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={billing.useInstalled}
                  disabled={busy}
                  onChange={(event) => patch({ useInstalled: event.target.checked })}
                />
              }
              label="Usar las cantidades instaladas"
            />
          )}
        <TextField
          label="Nota del borrador"
          multiline
          minRows={2}
          value={billing.notes}
          disabled={busy}
          inputProps={{ maxLength: 4000 }}
          onChange={(event) => patch({ notes: event.target.value })}
        />
        {error && <Alert severity="error">{error}</Alert>}
        <FlowActions>
          <Button
            variant="contained"
            disabled={busy || invalid}
            onClick={() => void download()}
          >
            {busy ? 'Generando PDF…' : 'Descargar factura borrador (PDF)'}
          </Button>
        </FlowActions>
      </FlowSection>
      <DocumentPreview
        deal={draft}
        kind="Factura"
      />
    </Stack>
  );
}
