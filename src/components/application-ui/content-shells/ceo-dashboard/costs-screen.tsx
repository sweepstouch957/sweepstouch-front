'use client';

/**
 * Pantalla 3 — Costos y margen: costo oficial de Infobip por canal y por mes (factura, o estimado
 * si todavía no hay), margen de mensajería, avance del mínimo del contrato y costo de los opt-ins.
 * Presentacional.
 */
import type { CeoCostMonth, CeoCosts, CeoEnvelope } from '@/services/ceo.service';
import { downloadCsv } from '@/utils/downloadCsv';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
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
import { BarChart } from '@mui/x-charts/BarChart';
import { memo, useMemo } from 'react';
import { EstimatedChip, Panel, StatCard } from './ceo-ui';
import {
  CHANNEL_COLOR,
  CHANNEL_ORDER,
  monthLong,
  monthShort,
  num,
  pct,
  UNDETAILED_COLOR,
  unitUsd,
  usd,
  usd0,
} from './constants';

const formatAxisUsd = (v: number) => usd0(v);
const formatUsd = (v: number | null) => usd(v ?? 0);
const USD_AXIS = [{ valueFormatter: formatAxisUsd, width: 70 }];
const GRID = { horizontal: true };

const MonthRow = memo(function MonthRow({
  row,
  selected,
}: {
  row: CeoCostMonth;
  selected: boolean;
}) {
  const { month, cost, revenue, margin, perMessage, inProgress, accuracy, usageCheck, quickbooks } =
    row;
  // QuickBooks = tablero + cheques devueltos + lo que se registró allá fuera de facturas.
  const qboNotes = quickbooks
    ? [
        quickbooks.returnedChecks ? `cheques devueltos ${usd(quickbooks.returnedChecks)}` : '',
        Math.abs(quickbooks.diff) >= 0.01 ? `fuera de facturas ${usd(quickbooks.diff)}` : '',
      ].filter(Boolean)
    : [];
  return (
    <TableRow
      hover
      selected={selected}
    >
      <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600, textTransform: 'capitalize' }}>
        {monthShort(month)}
        {inProgress ? ' (en curso)' : ''}
      </TableCell>
      <TableCell>
        {cost ? (
          cost.estimated ? (
            <EstimatedChip title={cost.source} />
          ) : (
            <Stack
              direction="row"
              alignItems="center"
              gap={0.75}
              flexWrap="wrap"
            >
              <Typography sx={{ fontSize: 12 }}>{cost.source}</Typography>
              {cost.provisional && (
                <Chip
                  size="small"
                  color="info"
                  variant="outlined"
                  label="Provisional"
                  sx={{ height: 20, fontSize: 11 }}
                />
              )}
            </Stack>
          )
        ) : (
          '—'
        )}
      </TableCell>
      <TableCell
        align="right"
        sx={{ fontWeight: 700 }}
      >
        {usd(cost?.total)}
      </TableCell>
      <TableCell align="right">{num(cost?.messages)}</TableCell>
      <TableCell align="right">{unitUsd(perMessage?.cost)}</TableCell>
      <TableCell align="right">{usd(revenue.messaging)}</TableCell>
      <TableCell
        align="right"
        sx={{ fontWeight: 700 }}
      >
        {usd(margin)}
      </TableCell>
      <TableCell align="right">{unitUsd(perMessage?.margin)}</TableCell>
      <TableCell
        align="right"
        sx={{ whiteSpace: 'nowrap' }}
      >
        {usd(revenue.total)}
        {quickbooks && (
          <Typography
            sx={{ fontSize: 11, color: qboNotes.length ? 'text.secondary' : 'success.main' }}
          >
            {qboNotes.length
              ? `QuickBooks ${usd(quickbooks.income)}: ${qboNotes.join(' + ')}`
              : 'Igual a QuickBooks'}
          </Typography>
        )}
      </TableCell>
      <TableCell
        align="right"
        sx={{ whiteSpace: 'nowrap', fontSize: 12 }}
      >
        {accuracy ? `${accuracy.diff > 0 ? '+' : ''}${(accuracy.diff * 100).toFixed(1)}%` : ''}
        {usageCheck && (
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
            uso Infobip {usageCheck.diff > 0 ? '+' : ''}
            {(usageCheck.diff * 100).toFixed(1)}%
          </Typography>
        )}
      </TableCell>
    </TableRow>
  );
});

function CostsScreen({
  envelope,
  month,
  canLoadInvoices,
  onLoadInvoice,
}: {
  envelope: CeoEnvelope<CeoCosts>;
  month: string;
  canLoadInvoices: boolean;
  onLoadInvoice: () => void;
}) {
  const { data, asOf, source } = envelope;
  const { months, rates, channelLabels, nextInvoiceMissing } = data;
  const theme = useTheme();
  const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
  const colors = CHANNEL_COLOR[mode];
  const selected = months.find((m) => m.month === month) ?? months[months.length - 1];

  // Barras apiladas por canal. Una factura cargada sólo con el total va en gris, aparte.
  const axis = useMemo(
    () => [
      {
        scaleType: 'band' as const,
        data: months.map((m) => `${monthShort(m.month)}${m.cost?.estimated ? ' (est.)' : ''}`),
      },
    ],
    [months]
  );
  const series = useMemo(
    () => [
      ...CHANNEL_ORDER.filter((ch) =>
        months.some((m) => m.cost?.channels?.some((c) => c.channel === ch && c.cost > 0))
      ).map((ch) => ({
        data: months.map((m) => m.cost?.channels?.find((c) => c.channel === ch)?.cost ?? 0),
        label: channelLabels[ch],
        color: colors[ch],
        stack: 'costo',
        valueFormatter: formatUsd,
      })),
      {
        data: months.map((m) => (m.cost && !m.cost.channels ? m.cost.total : 0)),
        label: 'Factura sin detalle por canal',
        color: UNDETAILED_COLOR[mode],
        stack: 'costo',
        valueFormatter: formatUsd,
      },
    ],
    [months, channelLabels, colors, mode]
  );

  const exportCsv = () =>
    downloadCsv(
      `costos-infobip_${data.year}.csv`,
      [
        'Mes',
        'Fuente',
        'Estimado',
        'Costo Infobip',
        'Mensajes',
        'Costo por mensaje',
        'Facturado mensajería',
        'Margen',
        'Margen por mensaje',
        'Opt-ins',
        'Costo opt-ins',
        'Facturado opt-ins',
        'Precisión del estimado',
        'Ingreso total',
        'Ingreso según QuickBooks',
        'Cheques devueltos',
      ],
      months.map((m) => [
        m.month,
        m.cost?.source,
        m.cost?.estimated ? 'sí' : 'no',
        m.cost?.total,
        m.cost?.messages,
        m.perMessage?.cost,
        m.revenue.messaging,
        m.margin,
        m.perMessage?.margin,
        m.optin.messages,
        m.optin.cost,
        m.optin.revenue,
        m.accuracy?.diff,
        m.revenue.total,
        m.quickbooks?.income,
        m.quickbooks?.returnedChecks,
      ])
    );

  // Cuánto confiar en el estimado: lo que se desvió en los meses que ya tienen factura.
  const checks = months.filter((m) => m.accuracy);
  const accuracyNote = checks.length
    ? ` (contra las facturas reales se desvió ${checks
        .map(
          (m) =>
            `${monthShort(m.month)} ${m.accuracy!.diff > 0 ? '+' : ''}${(
              m.accuracy!.diff * 100
            ).toFixed(1)}%`
        )
        .join(', ')}; en meses con mucho RCS se queda corto)`
    : '';

  const cost = selected?.cost;
  const minimum = cost?.minimum;
  const optin = selected?.optin;

  return (
    <Stack gap={2}>
      {canLoadInvoices && (
        <Alert
          severity="info"
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<UploadFileRoundedIcon />}
              onClick={onLoadInvoice}
            >
              Cargar factura
            </Button>
          }
          sx={{ fontSize: 13 }}
        >
          Los meses sin factura salen <b>estimados</b>
          {accuracyNote}. Falta cargar la factura de <b>{monthLong(nextInvoiceMissing)}</b> para
          tener su costo oficial.
        </Alert>
      )}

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
          <StatCard
            label={`Costo Infobip · ${monthShort(selected.month)}`}
            value={usd(cost?.total)}
            estimated={cost?.estimated}
            hint={`${num(cost?.messages)} mensajes`}
            source={cost?.source}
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
            label="Facturado por mensajería"
            value={usd(selected.revenue.messaging)}
            hint="Campañas + opt-ins"
            source="Facturas a tiendas (QuickBooks)"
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
            label="Margen de mensajería"
            value={usd(selected.margin)}
            estimated={cost?.estimated}
            hint={
              selected.revenue.messaging > 0 && selected.margin != null
                ? `${pct(selected.margin / selected.revenue.messaging)} de lo facturado`
                : undefined
            }
            source="Facturado − costo Infobip"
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
            label="Por mensaje"
            value={unitUsd(selected.perMessage?.margin)}
            estimated={cost?.estimated}
            hint={`cobrado ${unitUsd(selected.perMessage?.price)} · costo ${unitUsd(
              selected.perMessage?.cost
            )}`}
            source="Cálculo"
            asOf={asOf}
          />
        </Grid>
      </Grid>

      <Panel
        title="Costo de Infobip por canal y por mes"
        subtitle="Factura cuando está cargada; estimado (est.) cuando no"
        source={source}
        asOf={asOf}
      >
        <BarChart
          height={340}
          xAxis={axis}
          yAxis={USD_AXIS}
          series={series}
          borderRadius={4}
          skipAnimation
          grid={GRID}
        />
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
            title={`Canales · ${monthLong(selected.month)}`}
            subtitle="Mensajes, costo y costo por mensaje de cada canal"
            action={cost?.estimated ? <EstimatedChip /> : undefined}
            source={cost?.source}
            asOf={asOf}
          >
            {cost?.channels ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Canal</TableCell>
                      <TableCell align="right">Mensajes</TableCell>
                      <TableCell align="right">Costo</TableCell>
                      <TableCell align="right">Costo por mensaje</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {cost.channels.map((c) => (
                      <TableRow key={c.channel}>
                        <TableCell>
                          <Stack
                            direction="row"
                            alignItems="center"
                            gap={1}
                          >
                            <Box
                              sx={{
                                width: 10,
                                height: 10,
                                borderRadius: 0.5,
                                bgcolor: colors[c.channel],
                              }}
                            />
                            {channelLabels[c.channel]}
                          </Stack>
                        </TableCell>
                        <TableCell align="right">
                          {c.channel === 'FIXED' ? '—' : num(c.messages)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{ fontWeight: 700 }}
                        >
                          {usd(c.cost)}
                        </TableCell>
                        <TableCell align="right">{unitUsd(c.costPerMessage)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Total</TableCell>
                      <TableCell
                        align="right"
                        sx={{ fontWeight: 800 }}
                      >
                        {num(cost.messages)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{ fontWeight: 800 }}
                      >
                        {usd(cost.total)}
                      </TableCell>
                      <TableCell align="right">{unitUsd(selected.perMessage?.cost)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }}>
                {cost
                  ? `La factura de este mes se cargó sólo con el total (${usd(cost.total)}, ${num(
                      cost.messages
                    )} mensajes). Carga el detalle para ver el costo por canal.`
                  : 'Sin datos de costo para este mes.'}
              </Typography>
            )}
          </Panel>
        </Grid>

        <Grid
          item
          xs={12}
          lg={5}
        >
          <Stack
            gap={2}
            sx={{ height: '100%' }}
          >
            <Panel
              title="Mínimo mensual del contrato"
              subtitle="Sólo cuentan SMS y MMS; RCS no"
              source="Contrato Infobip"
              asOf={asOf}
            >
              {minimum ? (
                <>
                  <Typography
                    variant="h5"
                    fontWeight={800}
                  >
                    {usd(minimum.smsMmsCost)}{' '}
                    <Box
                      component="span"
                      sx={{ fontSize: 14, fontWeight: 400, color: 'text.secondary' }}
                    >
                      de {usd0(minimum.minimum)}
                    </Box>
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, minimum.progress * 100)}
                    color={minimum.met ? 'success' : 'warning'}
                    sx={{ height: 8, borderRadius: 4, my: 1 }}
                  />
                  <Typography sx={{ fontSize: 13 }}>
                    {minimum.met
                      ? `Cumplido: ${minimum.progress.toFixed(1)} veces el mínimo.`
                      : `Falta ${usd(minimum.minimum - minimum.smsMmsCost)} para llegar al mínimo.`}
                  </Typography>
                </>
              ) : (
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  Hace falta el detalle por canal de la factura para medirlo.
                </Typography>
              )}
            </Panel>

            <Panel
              title={`Opt-ins · ${monthShort(selected.month)}`}
              subtitle="Mensajes de confirmación al registrarse a un sorteo"
              source="Registros a sorteos × tarifa oficial; facturas a tiendas"
              asOf={asOf}
            >
              <Grid
                container
                spacing={1.5}
              >
                {[
                  [
                    'Enviados',
                    num(optin.messages),
                    `${num(optin.mms)} MMS · ${num(optin.sms)} SMS`,
                  ],
                  ['Costo', usd(optin.cost), `${unitUsd(optin.costPerOptin)} c/u`],
                  ['Facturado', usd(optin.revenue), `${unitUsd(optin.revenuePerOptin)} c/u`],
                  ['Margen', usd(optin.margin), ''],
                ].map(([label, value, hint]) => (
                  <Grid
                    item
                    xs={6}
                    key={label}
                  >
                    <Typography
                      sx={{
                        fontSize: 11,
                        color: 'text.secondary',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                      }}
                    >
                      {label}
                    </Typography>
                    <Typography sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.2 }}>
                      {value}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{hint}</Typography>
                  </Grid>
                ))}
              </Grid>
            </Panel>
          </Stack>
        </Grid>
      </Grid>

      <Panel
        title={`Costo y margen por mes · ${data.year}`}
        subtitle="Margen = facturado a tiendas por mensajería − costo de Infobip"
        action={
          <Button
            size="small"
            startIcon={<DownloadRoundedIcon />}
            onClick={exportCsv}
          >
            CSV
          </Button>
        }
        source={source}
        asOf={asOf}
      >
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Mes</TableCell>
                <TableCell>Fuente del costo</TableCell>
                <TableCell align="right">Costo Infobip</TableCell>
                <TableCell align="right">Mensajes</TableCell>
                <TableCell align="right">Costo/msg</TableCell>
                <TableCell align="right">Facturado mensajería</TableCell>
                <TableCell align="right">Margen</TableCell>
                <TableCell align="right">Margen/msg</TableCell>
                <TableCell align="right">
                  <Tooltip title="Todo lo facturado en el mes (facturas − notas de crédito), comparado con el ingreso total que reporta QuickBooks en Pérdidas y Ganancias.">
                    <span>Ingreso total</span>
                  </Tooltip>
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="En los meses con factura: cuánto se habría equivocado el estimado. Sirve para saber cuánto confiar en los meses estimados.">
                    <span>Precisión del estimado</span>
                  </Tooltip>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {months.map((m) => (
                <MonthRow
                  key={m.month}
                  row={m}
                  selected={m.month === selected.month}
                />
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Panel>

      {rates && (
        <Panel
          title="Tarifas oficiales de Infobip"
          subtitle={`De la factura ${rates.invoiceNumber || rates.fromMonth} (${monthLong(
            rates.fromMonth
          )}): cargo de Infobip + cargo del operador, por mensaje`}
          source="Factura Infobip"
          asOf={asOf}
        >
          <Stack
            direction="row"
            flexWrap="wrap"
            gap={3}
          >
            {CHANNEL_ORDER.filter((ch) => rates.perMessage[ch] != null && ch !== 'OTHER').map(
              (ch) => (
                <Box key={ch}>
                  <Typography
                    sx={{
                      fontSize: 11,
                      color: 'text.secondary',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                    }}
                  >
                    {channelLabels[ch]}
                  </Typography>
                  <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
                    {unitUsd(rates.perMessage[ch])}
                  </Typography>
                </Box>
              )
            )}
            <Box>
              <Typography
                sx={{
                  fontSize: 11,
                  color: 'text.secondary',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                Cargos fijos al mes
              </Typography>
              <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
                {usd(rates.fixedMonthly)}
              </Typography>
            </Box>
          </Stack>
        </Panel>
      )}
    </Stack>
  );
}

export default memo(CostsScreen);
