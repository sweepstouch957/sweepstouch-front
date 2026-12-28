'use client';

import { Alert, Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import { kitButton, PanelCard, StatusPill } from '../../panel-kit';
import { alertSx, CardHead, noteSx } from './billing-ui';
import { BILLING_CURRENCY } from './constants';
import { DEBT_AGES, debtByAge, overdueLabel, sinceLabel } from './debt-age';
import { LocalBalanceNotes, RetryButton } from './LocalBalanceNotes';
import { useDebtToday, type DebtView, type QboLink } from './use-debt-today';
import type { StoreBilling } from './use-store-billing';
import { formatDate, formatMoney } from './utils/billingFormatters';

type Props = {
  storeId: string;
  billing: StoreBilling;
  /** Lleva a la pestaña QuickBooks. */
  onOpenQb: () => void;
};

const money = (n: number) => formatMoney(n, BILLING_CURRENCY);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** De dónde sale la cifra: nunca se muestra un número sin decir quién lo dice. */
const SOURCE_NOTE: Record<Exclude<QboLink, 'loading'>, string> = {
  linked: 'Es la cifra de QuickBooks, la oficial.',
  unlinked:
    'La tienda no está conectada a QuickBooks: esta cifra sale de lo registrado en Sweepstouch.',
  error:
    'No se pudo consultar QuickBooks: esta cifra sale de lo registrado en Sweepstouch y puede no ser la oficial.',
};

function DebtTodayCard({
  view,
  oldest,
  link,
}: {
  view: DebtView;
  oldest: string | null;
  link: Exclude<QboLink, 'loading'>;
}) {
  const overdue =
    view.amount > 0
      ? overdueLabel(view.maxDaysOverdue)
      : { label: 'Sin deuda', tone: 'success' as const };

  return (
    <PanelCard
      aria-label="Debe hoy"
      sx={{ p: 2.25, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2.5 }}
    >
      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'primary.main',
          }}
        >
          Debe hoy
        </Typography>
        <Typography
          sx={{
            mt: 0.25,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: '-0.01em',
            lineHeight: 1.2,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {money(view.amount)}
        </Typography>
        <Typography sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary' }}>
          {view.openCount > 0
            ? `${plural(view.openCount, 'factura abierta', 'facturas abiertas')}${
                oldest ? ` · la más vieja tiene ${oldest}` : ''
              }`
            : 'No tiene facturas abiertas'}
        </Typography>
      </Box>

      <Stack
        gap={1}
        sx={{ flex: '1 1 260px', minWidth: 0 }}
      >
        <Stack
          direction="row"
          flexWrap="wrap"
          alignItems="center"
          gap={1}
        >
          <StatusPill
            label={overdue.label}
            tone={overdue.tone}
          />
          <Typography sx={{ fontSize: 13 }}>
            {view.lastPayment
              ? `Último pago: ${money(view.lastPayment.amount)} · ${formatDate(view.lastPayment.date)}`
              : 'Sin pagos registrados'}
          </Typography>
        </Stack>
        <Typography sx={noteSx}>{SOURCE_NOTE[link]}</Typography>
      </Stack>
    </PanelCard>
  );
}

function DebtAgeCard({ amounts, total, owed }: { amounts: number[]; total: number; owed: number }) {
  const parts = DEBT_AGES.map((age, i) => ({ ...age, amount: amounts[i] }));
  const gap = Math.round((total - owed) * 100) / 100;

  return (
    <PanelCard>
      <CardHead
        title="Qué tan vieja es la deuda"
        hint="Lo que se debe, según de cuándo es cada factura abierta."
        divider={false}
      />
      <Box sx={{ px: 2.25, pb: 2.25 }}>
        {total > 0 ? (
          <Box
            role="img"
            aria-label={`Deuda por antigüedad: ${parts
              .map((p) => `${money(p.amount)} de ${p.label}`)
              .join(', ')}`}
            sx={{ display: 'flex', gap: '2px', height: 12, borderRadius: 999, overflow: 'hidden' }}
          >
            {parts
              .filter((p) => p.amount > 0)
              .map((p) => (
                <Box
                  key={p.label}
                  sx={{ flex: `${p.amount} 0 0`, bgcolor: `${p.tone}.main` }}
                />
              ))}
          </Box>
        ) : (
          <Typography sx={noteSx}>No hay facturas abiertas.</Typography>
        )}

        <Box
          sx={{
            mt: 1.75,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))',
            gap: 1.5,
          }}
        >
          {parts.map((p) => (
            <Box key={p.label}>
              <Stack
                direction="row"
                alignItems="center"
                gap={0.75}
              >
                <Box
                  aria-hidden
                  sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: `${p.tone}.main` }}
                />
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{p.label}</Typography>
              </Stack>
              <Typography
                sx={{ mt: 0.25, fontSize: 15, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
              >
                {money(p.amount)}
              </Typography>
            </Box>
          ))}
        </Box>

        {Math.abs(gap) > 0.01 && (
          <Typography sx={{ mt: 1.5, ...noteSx }}>
            {gap > 0
              ? `Las facturas abiertas suman ${money(total)}: se debe menos porque hay pagos o créditos que todavía no se aplicaron a una factura.`
              : `Las facturas abiertas suman ${money(total)}: el resto de lo que se debe no está en una factura abierta.`}
          </Typography>
        )}
      </Box>
    </PanelCard>
  );
}

const QBO_STRIP: Record<
  QboLink,
  { pill: string; tone: 'success' | 'warning' | 'neutral'; text: string }
> = {
  loading: { pill: 'Consultando QuickBooks…', tone: 'neutral', text: '' },
  linked: { pill: 'Conectada a QuickBooks', tone: 'success', text: '' },
  unlinked: {
    pill: 'Sin conectar a QuickBooks',
    tone: 'warning',
    text: 'Conéctala para que la deuda se actualice sola.',
  },
  error: {
    pill: 'QuickBooks no respondió',
    tone: 'warning',
    text: 'Puede ser que la conexión con QuickBooks haya vencido.',
  },
};

function QboStrip({
  link,
  updatedAt,
  onRetry,
  onOpen,
}: {
  link: QboLink;
  updatedAt: number;
  onRetry: () => void;
  onOpen: () => void;
}) {
  const strip = QBO_STRIP[link];
  const text =
    link === 'linked' && updatedAt ? `Actualizado ${sinceLabel(updatedAt)}.` : strip.text;

  return (
    <PanelCard
      aria-label="Conexión con QuickBooks"
      sx={{ px: 2.25, py: 1.75, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}
    >
      <StatusPill
        label={strip.pill}
        tone={strip.tone}
      />
      <Typography sx={{ flex: '999 1 240px', minWidth: 0, fontSize: 13, color: 'text.secondary' }}>
        {text}
      </Typography>
      {link === 'error' && (
        <Button
          onClick={onRetry}
          sx={kitButton.outline}
        >
          Reintentar
        </Button>
      )}
      <Button
        onClick={onOpen}
        sx={kitButton.outline}
      >
        Ver conexión
      </Button>
    </PanelCard>
  );
}

/** Pestaña «Resumen»: cuánto debe hoy, qué tan vieja es la deuda y si está conectada. */
export function BillingSummaryTab({ storeId, billing, onOpenQb }: Props) {
  const debt = useDebtToday(storeId, billing);
  const aged = debt.view ? debtByAge(debt.view.debts) : null;

  return (
    <Stack gap={2}>
      {debt.state === 'loading' && (
        <Skeleton
          variant="rounded"
          height={96}
          sx={{ borderRadius: '18px' }}
        />
      )}

      {/* Sin esto un fallo mostraba $0 pendiente como si fuera verdad. */}
      {debt.state === 'error' && (
        <Alert
          severity="error"
          sx={alertSx}
          action={<RetryButton onClick={billing.refresh} />}
        >
          No se pudo cargar el saldo de la tienda.
        </Alert>
      )}

      {debt.view && aged && debt.link !== 'loading' && (
        <>
          <DebtTodayCard
            view={debt.view}
            oldest={aged.oldest}
            link={debt.link}
          />
          <DebtAgeCard
            amounts={aged.amounts}
            total={aged.total}
            owed={debt.view.amount}
          />
          {debt.link !== 'linked' && billing.summary && (
            <LocalBalanceNotes
              summary={billing.summary}
              onRetry={billing.refresh}
            />
          )}
        </>
      )}

      <QboStrip
        link={debt.link}
        updatedAt={debt.updatedAt}
        onRetry={debt.retryQbo}
        onOpen={onOpenQb}
      />
    </Stack>
  );
}
