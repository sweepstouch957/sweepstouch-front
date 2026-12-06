'use client';

/**
 * Pantalla "Decisiones": lo que conviene mirar para actuar. Cierre proyectado del mes, tiendas
 * con menor margen, lo que se paga y no sirve, cobranza (saldo de QuickBooks),
 * RCS contra MMS y tiendas nuevas y perdidas. Presentacional.
 */
import type { CeoAging, CeoDecisions, CeoEnvelope } from '@/services/ceo.service';
import { downloadCsv } from '@/utils/downloadCsv';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import {
  Box,
  Button,
  Chip,
  Grid,
  Slider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { memo, useMemo, useState } from 'react';
import { EstimatedChip, Panel, PendingNote, StatCard } from './ceo-ui';
import { monthLong, monthShort, num, pct, unitUsd, usd, usd0 } from './constants';

type Decisions = CeoDecisions;
const AGING: { key: keyof CeoAging; label: string }[] = [
  { key: 'current', label: 'Sin vencer' },
  { key: 'd30', label: '1 a 30 días' },
  { key: 'd60', label: '31 a 60 días' },
  { key: 'd90', label: '61 a 90 días' },
  { key: 'over90', label: 'Más de 90 días' },
];
const SERIES_COLOR = {
  light: { added: '#00b894', lost: '#f47230' },
  dark: { added: '#00a888', lost: '#e76624' },
};
const TOP = 15;
const GRID = { horizontal: true };
const signed = (n: number) => `${n > 0 ? '+' : ''}${usd(n)}`;

const Label = ({ children }: { children: string }) => (
  <Typography
    sx={{ fontSize: 11, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}
  >
    {children}
  </Typography>
);

/** Margen de las campañas por tienda: las de menor margen y las que quedan bajo costo. */
const Margins = memo(function Margins({
  margins,
  month,
  asOf,
}: {
  margins: NonNullable<Decisions['margins']>;
  month: string;
  asOf: string;
}) {
  const exportCsv = () =>
    downloadCsv(
      `margen-por-tienda_${month}.csv`,
      [
        'Tienda',
        'Plan',
        'Mensajes',
        'Cobrado por campañas',
        'Facturado mensajería (QuickBooks)',
        'Membresía',
        'Costo Infobip',
        'Margen',
        'Margen %',
        'Subir el precio',
      ],
      margins.stores.map((r) => [
        r.name,
        r.plan,
        r.messages,
        r.charged,
        r.billedMessaging,
        r.membership,
        r.infobipCost,
        r.gap,
        r.marginRate,
        r.increase,
      ])
    );
  return (
    <Panel
      title={`Tiendas con menor margen en sus campañas · ${monthLong(month)}`}
      subtitle={`En total se cobró ${usd(margins.charged)} por campañas que costaron ${usd(
        margins.cost
      )} en Infobip (margen ${pct(margins.marginRate, 0)}). ${
        margins.below
          ? `${num(margins.below)} tiendas quedan bajo su costo (${usd(margins.belowTotal)}).`
          : 'Ninguna tienda queda bajo su costo.'
      }`}
      action={
        <Stack
          direction="row"
          gap={1}
          alignItems="center"
        >
          {margins.provisional && (
            <Chip
              size="small"
              color="info"
              variant="outlined"
              label="Provisional"
            />
          )}
          <Button
            size="small"
            startIcon={<DownloadRoundedIcon />}
            onClick={exportCsv}
          >
            CSV
          </Button>
        </Stack>
      }
      source="Precio de campañas (sistema) − uso facturable de Infobip por número; el RCS se reparte por mensajes entregados"
      asOf={asOf}
    >
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tienda</TableCell>
              <TableCell align="right">Mensajes</TableCell>
              <TableCell align="right">Cobrado por campañas</TableCell>
              <TableCell align="right">Costo Infobip</TableCell>
              <TableCell align="right">Margen</TableCell>
              <TableCell align="right">Margen %</TableCell>
              <TableCell align="right">Por mensaje</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {margins.stores.map((r) => (
              <TableRow
                key={r.id}
                hover
              >
                <TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
                <TableCell align="right">{num(r.messages)}</TableCell>
                <TableCell align="right">{usd(r.charged)}</TableCell>
                <TableCell align="right">{usd(r.infobipCost)}</TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700, color: r.gap < 0 ? 'error.main' : undefined }}
                >
                  {usd(r.gap)}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700, color: r.gap < 0 ? 'error.main' : undefined }}
                >
                  {r.marginRate == null ? 'No se le cobra' : pct(r.marginRate, 0)}
                  {r.increase != null && (
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                      subir +{pct(r.increase, 0)} para cubrir
                    </Typography>
                  )}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ whiteSpace: 'nowrap', fontSize: 12 }}
                >
                  {r.messages > 0
                    ? `${unitUsd(r.charged / r.messages)} vs ${unitUsd(r.infobipCost / r.messages)}`
                    : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Panel>
  );
});

/** Mensajes que se pagaron y no sirvieron: repetidos al mismo teléfono y fallos por causa. */
const Waste = memo(function Waste({
  waste,
  month,
}: {
  waste: NonNullable<Decisions['waste']>;
  month: string;
}) {
  const { duplicates, failed, dead } = waste;
  return (
    <Panel
      title={`Se paga y no sirve · ${monthLong(month)}`}
      subtitle="Infobip cobra cada intento, llegue o no. Costo a tarifa oficial."
      action={<EstimatedChip title="Mensajes de los registros × tarifa oficial de Infobip. Un SMS fallido se cuenta como una sola parte." />}
      source="Registros de mensajes × tarifas de la factura de Infobip"
      asOf={waste.at ?? undefined}
    >
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Qué pasó</TableCell>
              <TableCell align="right">Mensajes</TableCell>
              <TableCell align="right">Costo</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>
                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                  El mismo teléfono recibió la campaña dos veces
                </Typography>
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                  {num(duplicates.phones)} teléfonos repetidos en la base de su tienda, en{' '}
                  {num(duplicates.campaigns)} campañas. La tienda paga los dos.
                </Typography>
              </TableCell>
              <TableCell align="right">{num(duplicates.messages)}</TableCell>
              <TableCell
                align="right"
                sx={{ fontWeight: 700 }}
              >
                {usd(duplicates.cost)}
              </TableCell>
            </TableRow>
            {failed.map((f) => (
              <TableRow key={f.key}>
                <TableCell>{f.label}</TableCell>
                <TableCell align="right">{num(f.messages)}</TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700 }}
                >
                  {f.cost ? usd(f.cost) : 'No se cobra'}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell sx={{ fontWeight: 800 }}>Total</TableCell>
              <TableCell
                align="right"
                sx={{ fontWeight: 800 }}
              >
                {num(duplicates.messages + waste.failedMessages)}
              </TableCell>
              <TableCell
                align="right"
                sx={{ fontWeight: 800 }}
              >
                {usd(waste.total)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      {dead && dead.phones > 0 && (
        <Typography sx={{ fontSize: 12.5, mt: 1.5 }}>
          <b>{num(dead.phones)} teléfonos fallaron todas las veces</b> ({num(dead.messages)}{' '}
          mensajes, {usd(dead.cost)}). Sacarlos de la base evita ese gasto cada mes.
        </Typography>
      )}
    </Panel>
  );
});

/** Lo que cuesta de verdad un RCS frente a un MMS, y qué pasa si se mueve más envío a RCS. */
const RcsVsMms = memo(function RcsVsMms({
  rcs,
  month,
  asOf,
}: {
  rcs: NonNullable<Decisions['rcs']>;
  month: string;
  asOf: string;
}) {
  const [share, setShare] = useState(20);
  const moved = (rcs.mmsMessages * share) / 100;
  const effect = moved * (rcs.rcsUnit - rcs.mmsUnit);
  const dearer = rcs.difference > 0;
  return (
    <Panel
      title={`RCS contra MMS · ${monthLong(month)}`}
      subtitle="Costo real por mensaje entregado, según lo que cobró Infobip"
      action={
        rcs.provisional ? (
          <Chip
            size="small"
            color="info"
            variant="outlined"
            label="Provisional"
          />
        ) : undefined
      }
      source="Uso facturable de Infobip ÷ mensajes entregados"
      asOf={asOf}
    >
      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={4}
        >
          <Label>MMS</Label>
          <Typography sx={{ fontSize: 20, fontWeight: 800 }}>{unitUsd(rcs.mmsUnit)}</Typography>
        </Grid>
        <Grid
          item
          xs={4}
        >
          <Label>RCS</Label>
          <Typography sx={{ fontSize: 20, fontWeight: 800 }}>{unitUsd(rcs.rcsUnit)}</Typography>
        </Grid>
        <Grid
          item
          xs={4}
        >
          <Label>Diferencia</Label>
          <Typography
            sx={{ fontSize: 20, fontWeight: 800, color: dearer ? 'error.main' : 'success.main' }}
          >
            {dearer ? '+' : ''}
            {pct(rcs.difference, 0)}
          </Typography>
        </Grid>
      </Grid>
      <Typography sx={{ fontSize: 12.5, mt: 1.5 }}>
        Cada RCS entregado se cobró en {rcs.unitsPerRcs.toFixed(2)} unidades (la imagen más las
        partes de texto). Los {num(rcs.rcsDelivered)} RCS del mes costaron{' '}
        <b>
          {usd(Math.abs(rcs.extraCost))} {rcs.extraCost > 0 ? 'más' : 'menos'}
        </b>{' '}
        que si hubieran salido por MMS
        {rcs.seenRate != null ? `; a cambio, el ${pct(rcs.seenRate, 0)} quedó marcado como leído` : ''}.
      </Typography>
      <Box sx={{ mt: 2 }}>
        <Label>{`Si el ${share}% del MMS pasara a RCS`}</Label>
        <Slider
          value={share}
          onChange={(_, v) => setShare(v as number)}
          min={0}
          max={100}
          step={5}
          valueLabelDisplay="auto"
          valueLabelFormat={(v) => `${v}%`}
          sx={{ mt: 0.5 }}
        />
        <Typography sx={{ fontSize: 13 }}>
          {num(moved)} mensajes al mes →{' '}
          <Box
            component="b"
            sx={{ color: effect > 0 ? 'error.main' : 'success.main' }}
          >
            {signed(effect)}
          </Box>{' '}
          al mes en Infobip, a los precios de este mes.
        </Typography>
      </Box>
    </Panel>
  );
});

function DecisionsScreen({ envelope }: { envelope: CeoEnvelope<Decisions> }) {
  const { data, asOf } = envelope;
  const { month, projection, margins, waste, receivables, rcs, retention } = data;
  const theme = useTheme();
  const colors = SERIES_COLOR[theme.palette.mode === 'dark' ? 'dark' : 'light'];
  const [allDebtors, setAllDebtors] = useState(false);
  const debtors = allDebtors ? receivables.debtors : receivables.debtors.slice(0, TOP);
  const overdue = receivables.total - receivables.buckets.current;

  const axis = useMemo(
    () => [{ scaleType: 'band' as const, data: retention.series.map((s) => monthShort(s.month)) }],
    [retention.series]
  );
  const series = useMemo(
    () => [
      { data: retention.series.map((s) => s.added), label: 'Nuevas', color: colors.added },
      { data: retention.series.map((s) => s.lost), label: 'Perdidas', color: colors.lost },
    ],
    [retention.series, colors]
  );
  const billedNow = retention.series.find((s) => s.month === month) ?? retention.series.at(-1);

  const exportDebtors = () =>
    downloadCsv(
      'cobranza.csv',
      ['Cliente', 'Vinculado', 'Saldo', 'Facturas', 'Días de la más vieja', ...AGING.map((a) => a.label)],
      receivables.debtors.map((d) => [
        d.name,
        d.unlinked ? 'no' : 'sí',
        d.balance,
        d.invoices,
        d.oldestDays,
        ...AGING.map((a) => d.buckets[a.key]),
      ])
    );

  return (
    <Stack gap={2}>
      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          {projection ? (
            <StatCard
              label={`Infobip cerraría ${monthShort(month)} en`}
              value={usd0(projection.expected)}
              estimated
              hint={`Entre ${usd0(projection.low)} y ${usd0(projection.high)} · van ${usd0(
                projection.soFar
              )} al día ${projection.through}`}
              source="Gasto del mes ÷ ritmo de envío de los 3 meses anteriores"
              asOf={asOf}
            />
          ) : (
            <StatCard
              label="Tiendas facturadas"
              value={num(billedNow?.billed)}
              hint={`Membresías: ${usd0(billedNow?.membership)} en el mes`}
              source="Facturas de QuickBooks"
              asOf={asOf}
            />
          )}
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Por cobrar hoy"
            value={usd0(receivables.total)}
            hint={`${usd0(overdue)} ya vencido · ${num(receivables.invoices)} facturas`}
            source="Saldo abierto de QuickBooks"
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Margen de campañas"
            value={margins ? pct(margins.marginRate, 0) : '—'}
            hint={
              margins
                ? margins.below
                  ? `${num(margins.below)} tiendas pagan menos de lo que cuestan`
                  : 'Ninguna tienda bajo su costo'
                : 'Falta el uso de Infobip de este mes'
            }
            source="Precio de campañas − costo Infobip"
            asOf={asOf}
          />
        </Grid>
        <Grid
          item
          xs={12}
          sm={6}
          lg={3}
        >
          <StatCard
            label="Se paga y no sirve"
            value={waste ? usd0(waste.total) : '—'}
            estimated={!!waste}
            hint={
              waste
                ? `${num(waste.duplicates.messages)} repetidos · ${num(waste.failedMessages)} fallidos`
                : 'Sin registros de mensajes de este mes'
            }
            source="Registros de mensajes × tarifa oficial"
            asOf={asOf}
          />
        </Grid>
      </Grid>

      {projection && (
        <Panel
          title={`Cierre proyectado de Infobip · ${monthLong(month)}`}
          subtitle={`A esta altura del mes ya había salido el ${pct(
            projection.share,
            0
          )} del envío en los 3 meses anteriores`}
          action={<EstimatedChip title="Lo gastado hasta hoy ÷ la parte del mes que a esta altura ya se había enviado en los 3 meses anteriores, más los cargos fijos. El rango sale del mes más adelantado y del más atrasado." />}
          source={
            projection.estimated
              ? 'Estimado del mes ÷ ritmo de envío'
              : 'Uso facturable de Infobip ÷ ritmo de envío'
          }
          asOf={asOf}
        >
          <Grid
            container
            spacing={2}
          >
            {[
              ['Van', usd(projection.soFar), `hasta el día ${projection.through}`],
              ['Cierre esperado', usd(projection.expected), `entre ${usd0(projection.low)} y ${usd0(projection.high)}`],
              ['Mes anterior', usd(projection.previous), ''],
              ['Promedio 3 meses', usd(projection.average), ''],
            ].map(([label, value, hint]) => (
              <Grid
                item
                xs={6}
                md={3}
                key={label}
              >
                <Label>{label}</Label>
                <Typography sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>
                  {value}
                </Typography>
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{hint}</Typography>
              </Grid>
            ))}
          </Grid>
        </Panel>
      )}

      {margins ? (
        <Margins
          margins={margins}
          month={month}
          asOf={asOf}
        />
      ) : (
        <PendingNote>
          el costo por tienda de {monthLong(month)}: Infobip sólo entrega el uso de los últimos dos
          meses.
        </PendingNote>
      )}

      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          lg={7}
        >
          {waste ? (
            <Waste
              waste={waste}
              month={month}
            />
          ) : (
            <PendingNote>
              los mensajes fallidos y repetidos de {monthLong(month)}: los registros de mensajes se
              borran a los 60 días.
            </PendingNote>
          )}
        </Grid>
        <Grid
          item
          xs={12}
          lg={5}
        >
          {rcs ? (
            <RcsVsMms
              rcs={rcs}
              month={month}
              asOf={asOf}
            />
          ) : (
            <PendingNote>
              la comparación de RCS contra MMS de {monthLong(month)}: hace falta el uso de Infobip y
              RCS entregados en el mes.
            </PendingNote>
          )}
        </Grid>
      </Grid>

      <Panel
        title="Cobranza · hoy"
        subtitle={`${num(receivables.debtors.length)} clientes deben ${usd(receivables.total)}`}
        action={
          <Button
            size="small"
            startIcon={<DownloadRoundedIcon />}
            onClick={exportDebtors}
          >
            CSV
          </Button>
        }
        source="Saldo abierto de cada factura en QuickBooks"
        asOf={asOf}
      >
        <Grid
          container
          spacing={2}
          sx={{ mb: 1.5 }}
        >
          {AGING.map((a) => (
            <Grid
              item
              xs={6}
              sm={4}
              md={2.4}
              key={a.key}
            >
              <Label>{a.label}</Label>
              <Typography
                sx={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: a.key === 'over90' && receivables.buckets.over90 > 0 ? 'error.main' : undefined,
                }}
              >
                {usd0(receivables.buckets[a.key])}
              </Typography>
              <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                {receivables.total > 0 ? pct(receivables.buckets[a.key] / receivables.total, 0) : '—'}
              </Typography>
            </Grid>
          ))}
        </Grid>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Cliente</TableCell>
                <TableCell align="right">Saldo</TableCell>
                <TableCell align="right">Facturas</TableCell>
                <TableCell align="right">La más vieja</TableCell>
                <TableCell align="right">Más de 90 días</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {debtors.map((d) => (
                <TableRow
                  key={d.id}
                  hover
                >
                  <TableCell>
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{d.name}</Typography>
                    {d.unlinked && (
                      <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                        Cliente de QuickBooks sin tienda vinculada
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 700 }}
                  >
                    {usd(d.balance)}
                  </TableCell>
                  <TableCell align="right">{num(d.invoices)}</TableCell>
                  <TableCell align="right">
                    {d.oldestDays > 0 ? `${num(d.oldestDays)} días vencida` : 'Sin vencer'}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: d.buckets.over90 > 0 ? 'error.main' : undefined }}
                  >
                    {usd(d.buckets.over90)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {receivables.debtors.length > TOP && (
          <Button
            size="small"
            onClick={() => setAllDebtors(!allDebtors)}
            sx={{ mt: 1 }}
          >
            {allDebtors ? 'Ver menos' : `Ver los ${num(receivables.debtors.length)}`}
          </Button>
        )}
      </Panel>

      <Grid
        container
        spacing={2}
      >
        <Grid
          item
          xs={12}
          lg={7}
        >
          <Panel
            title="Tiendas nuevas y perdidas"
            subtitle="Nueva: su primera factura. Perdida: dos meses cerrados sin factura (los últimos meses aún no se saben)"
            source="Facturas de QuickBooks"
            asOf={asOf}
          >
            <BarChart
              height={300}
              xAxis={axis}
              series={series}
              borderRadius={4}
              skipAnimation
              grid={GRID}
            />
          </Panel>
        </Grid>
        <Grid
          item
          xs={12}
          lg={5}
        >
          <Panel
            title="Tiendas que se fueron"
            subtitle="Con lo que facturaban al mes en promedio"
            source="Facturas de QuickBooks"
            asOf={asOf}
          >
            {retention.lost.length ? (
              <TableContainer sx={{ maxHeight: 300 }}>
                <Table
                  size="small"
                  stickyHeader
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>Tienda</TableCell>
                      <TableCell>Última factura</TableCell>
                      <TableCell align="right">Al mes</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {retention.lost.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>{s.name}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>
                          {monthShort(s.lastMonth)}
                        </TableCell>
                        <TableCell align="right">{usd(s.avgMonthly)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }}>
                Ninguna tienda dejó de facturarse este año.
              </Typography>
            )}
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}

export default memo(DecisionsScreen);
