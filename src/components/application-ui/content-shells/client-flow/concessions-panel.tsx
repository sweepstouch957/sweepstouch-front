import { Stack, Typography } from '@mui/material';
import { StatusPill } from '../store-managment/panel-kit';
import { FlowSection } from './flow-section';
import { date, Deal, FEE_DEFAULTS, money } from './model';

export default function ConcessionsPanel({ deal: d }: { deal: Deal }) {
  const rows = [
    ...d.items
      .filter((i) => i.price !== i.standard)
      .map((i) => ({
        id: i.id,
        label: i.name,
        detail: `estándar ${money(i.standard)} → ${money(i.price)}`,
        reason: i.reason,
        until: i.until,
      })),
    ...(d.discount > 0
      ? [
          {
            id: 'discount',
            label: d.discountLabel,
            detail: `descuento ${money(d.discount)}`,
            reason: d.discountReason,
            until: d.discountUntil,
          },
        ]
      : []),
    ...Object.entries(d.feeStandards || FEE_DEFAULTS)
      .filter(([key, value]) => d[key] !== value)
      .map(([key, value]) => ({
        id: key,
        label: key,
        detail: `estándar $${value} → $${d[key]}`,
        reason: d.feeTerms[key]?.reason || '',
        until: d.feeTerms[key]?.until || '',
      })),
  ];
  if (!rows.length) return null;
  return (
    <FlowSection
      title="Condiciones temporales"
      hint="Cada descuento o tarifa modificada vence en su fecha. Al vencer se usa el precio estándar."
    >
      {rows.map((row) => (
        <Stack
          key={row.id}
          direction="row"
          gap={1}
          alignItems="center"
          flexWrap="wrap"
        >
          <Typography variant="body2">
            <b>{row.label}</b> · {row.detail} · {row.reason || 'Sin motivo'}
          </Typography>
          <StatusPill
            label={
              !row.until
                ? 'Sin vencimiento'
                : row.until < date()
                  ? 'Vencida: se cobra el precio estándar'
                  : `Vigente hasta ${row.until}`
            }
            tone={!row.until || row.until < date() ? 'warning' : 'success'}
          />
        </Stack>
      ))}
    </FlowSection>
  );
}
