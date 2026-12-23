import { Button, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import TextField from './flow-text-field';
import { money } from './model';

export default function BillingEditor({ deal: d, update }: EditorProps) {
  const b = d.billing;
  const patch = (value: Partial<typeof b>) => update({ billing: { ...b, ...value } });
  return (
    <Stack spacing={1.5}>
      <FlowSection title="Datos de facturación">
        <FlowGrid>
          {(
            [
              ['number', 'Número de factura'],
              ['date', 'Fecha'],
              ['due', 'Vencimiento'],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              size="small"
              label={label}
              type={key === 'number' ? 'text' : 'date'}
              disabled={d.invoice}
              value={b[key]}
              onChange={(e) => patch({ [key]: e.target.value })}
            />
          ))}
        </FlowGrid>
        <FormControlLabel
          control={
            <Checkbox
              checked={b.week}
              disabled={d.invoice}
              onChange={(e) => patch({ week: e.target.checked })}
            />
          }
          label={`Incluir la primera semana de membresía (${money(d.weekly)})`}
        />
        {d.installed && d.installation.items.some((i) => i.quoted !== i.installed) && (
          <FormControlLabel
            control={
              <Checkbox
                checked={b.useInstalled}
                disabled={d.invoice}
                onChange={(e) => patch({ useInstalled: e.target.checked })}
              />
            }
            label="Facturar con las cantidades instaladas (difieren de lo cotizado)"
          />
        )}
        <TextField
          label="Nota en la factura"
          multiline
          minRows={2}
          disabled={d.invoice}
          value={b.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
        <FlowActions>
          <Button
            variant="contained"
            disabled={
              d.invoice ||
              d.step < 4 ||
              !b.number.trim() ||
              !b.date ||
              !b.due ||
              b.due < b.date ||
              (d.payment === 'Al completar la instalación' && !d.installed)
            }
            onClick={() =>
              update({ invoice: true, history: [...d.history, 'Factura de prueba emitida.'] })
            }
          >
            {d.invoice ? 'Factura de prueba emitida' : 'Simular emisión de factura'}
          </Button>
        </FlowActions>
      </FlowSection>
      <FlowSection title="Contrato firmado">
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {d.signedFile || 'No hay archivo del contrato firmado cargado.'}
        </Typography>
      </FlowSection>
    </Stack>
  );
}
