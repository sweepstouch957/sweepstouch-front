'use client';

/**
 * Pantalla 5 — RCS y campañas: cuánto del envío sale por RCS, entrega y lectura por canal, y la
 * tabla de campañas con entrega, clics, conversión, costo e ingreso. Presentacional.
 */
import type { CeoCampaignRow, CeoEnvelope, CeoRcs } from '@/services/ceo.service';
import { downloadCsv } from '@/utils/downloadCsv';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import {
  Button,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { memo, useDeferredValue, useMemo, useState } from 'react';
import { Panel, PendingNote, StatCard } from './ceo-ui';
import { dateTime, dayOf, monthLong, monthShort, num, pct, unitUsd, usd } from './constants';

type SortKey = 'date' | 'sent' | 'conversion' | 'infobipCost' | 'charged' | 'deliveryRate';
const SORTS: Record<SortKey, (r: CeoCampaignRow) => number> = {
  date: (r) => new Date(r.date).getTime(),
  sent: (r) => r.sent,
  conversion: (r) => r.conversion ?? -1,
  infobipCost: (r) => r.infobipCost ?? -1,
  charged: (r) => r.charged,
  deliveryRate: (r) => r.deliveryRate ?? -1,
};
const LABEL: Record<SortKey, string> = {
  date: 'Fecha',
  sent: 'Enviados',
  conversion: 'Conversión',
  infobipCost: 'Costo Infobip',
  charged: 'Cobrado a la tienda',
  deliveryRate: 'Entrega',
};
const CHANNEL_NAME: Record<string, string> = {
  sms: 'SMS/MMS',
  mixed: 'Mixto (RCS + respaldo)',
  rcs: 'RCS',
};
const formatPct = (v: number | null) => `${(v ?? 0).toFixed(1)}%`;
const formatAxisPct = (v: number) => `${v}%`;
const PCT_AXIS = [{ valueFormatter: formatAxisPct, min: 0 }];
const GRID = { horizontal: true };

const CampaignRow = memo(function CampaignRow({ row }: { row: CeoCampaignRow }) {
  const {
    title,
    store,
    date,
    channel,
    sent,
    deliveryRate,
    seenRate,
    clicks,
    conversion,
    infobipCost,
    charged,
  } = row;
  return (
    <TableRow hover>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>{dayOf(date)}</TableCell>
      <TableCell>
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{title}</Typography>
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{store}</Typography>
      </TableCell>
      <TableCell>
        <Chip
          size="small"
          variant="outlined"
          label={CHANNEL_NAME[channel] || channel}
          sx={{ fontSize: 11 }}
        />
      </TableCell>
      <TableCell align="right">{num(sent)}</TableCell>
      <TableCell align="right">{pct(deliveryRate)}</TableCell>
      <TableCell align="right">{pct(seenRate)}</TableCell>
      <TableCell align="right">{num(clicks)}</TableCell>
      <TableCell
        align="right"
        sx={{ fontWeight: 700 }}
      >
        {pct(conversion, 2)}
      </TableCell>
      <TableCell align="right">{usd(infobipCost)}</TableCell>
      <TableCell align="right">{usd(charged)}</TableCell>
    </TableRow>
  );
});

function RcsScreen({ envelope }: { envelope: CeoEnvelope<CeoRcs> }) {
  const { data, asOf, source } = envelope;
  const { month, summary, adoption, campaigns, hasDetail, detailAt, rcsRates } = data;
  const theme = useTheme();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('date');
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const needle = useDeferredValue(q.trim().toLowerCase());

  const adoptionAxis = useMemo(
    () => [
      {
        scaleType: 'band' as const,
        data: adoption.map((a) => `${monthShort(a.month)}${a.partialFrom ? ' (parcial)' : ''}`),
      },
    ],
    [adoption]
  );
  const adoptionSeries = useMemo(
    () => [
      {
        data: adoption.map((a) => Math.round(a.share * 1000) / 10),
        label: '% de mensajes por RCS',
        color: theme.palette.primary.main,
        valueFormatter: formatPct,
      },
    ],
    [adoption, theme.palette.primary.main]
  );

  const sorted = useMemo(() => {
    const filtered = needle
      ? campaigns.filter(
          (c) => c.title.toLowerCase().includes(needle) || c.store.toLowerCase().includes(needle)
        )
      : campaigns;
    const by = SORTS[sort];
    return [...filtered].sort((a, b) => (asc ? by(a) - by(b) : by(b) - by(a)));
  }, [campaigns, needle, sort, asc]);
  const safePage = Math.min(page, Math.max(0, Math.ceil(sorted.length / perPage) - 1));
  const visible = sorted.slice(safePage * perPage, safePage * perPage + perPage);

  const header = (key: SortKey) => (
    <TableSortLabel
      active={sort === key}
      direction={asc ? 'asc' : 'desc'}
      onClick={() => {
        setAsc(sort === key ? !asc : false);
        setSort(key);
      }}
    >
      {LABEL[key]}
    </TableSortLabel>
  );
  const exportCsv = () =>
    downloadCsv(
      `campanas_${month}.csv`,
      [
        'Fecha',
        'Campaña',
        'Tienda',
        'Canal',
        'Audiencia',
        'Enviados',
        'Entregados',
        'Entrega',
        'Entregados por RCS',
        'Leídos',
        'Lectura RCS',
        'Respaldo SMS/MMS',
        'Clics',
        'Conversión',
        'Costo Infobip (estimado)',
        'Cobrado a la tienda',
      ],
      sorted.map((c) => [
        c.date.slice(0, 10),
        c.title,
        c.store,
        c.channel,
        c.audience,
        c.sent,
        c.delivered,
        c.deliveryRate,
        c.rcsDelivered,
        c.seen,
        c.seenRate,
        c.fallback,
        c.clicks,
        c.conversion,
        c.infobipCost,
        c.charged,
      ])
    );

  const detailSource = detailAt ? `${source} (foto del ${dateTime(detailAt)})` : source;

  return (
    <Stack gap={2}>
      {!hasDetail && (
        <PendingNote>
          no hay detalle por mensaje de {monthLong(month)}: los registros de mensajes se guardan 60
          días y el tablero empezó a tomar la foto mensual en diciembre de 2026. Las campañas se
          muestran con lo que quedó guardado en cada una.
        </PendingNote>
      )}

      {summary && (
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
              label="Mensajes por RCS"
              value={pct(summary.share)}
              hint={`${num(summary.rcs.delivered)} de ${num(summary.messages)} mensajes`}
              source={detailSource}
            />
          </Grid>
          <Grid
            item
            xs={6}
            sm={6}
            lg={3}
          >
            <StatCard
              label="Entrega de RCS"
              value={pct(
                summary.rcs.attempted ? summary.rcs.delivered / summary.rcs.attempted : null
              )}
              hint={`${num(summary.rcs.attempted)} intentados`}
              source={detailSource}
            />
          </Grid>
          <Grid
            item
            xs={6}
            sm={6}
            lg={3}
          >
            <StatCard
              label="Lectura de RCS"
              value={pct(summary.seenRate)}
              hint={`${num(summary.rcs.seen)} abiertos`}
              source={detailSource}
            />
          </Grid>
          <Grid
            item
            xs={12}
            sm={6}
            lg={3}
          >
            <StatCard
              label="Respaldo SMS/MMS"
              value={num(summary.rcs.fallback)}
              hint={`${num(summary.rcs.failed)} fallaron del todo · ${num(
                summary.rcs.imageParts
              )} imágenes aparte`}
              source={detailSource}
            />
          </Grid>
        </Grid>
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
          <Panel
            title="% de mensajes por RCS en el tiempo"
            subtitle="Sólo los meses con foto de mensajes; (parcial) = el mes arrancó sin registros completos"
            source={source}
            asOf={asOf}
          >
            {adoption.length ? (
              <BarChart
                height={260}
                xAxis={adoptionAxis}
                yAxis={PCT_AXIS}
                series={adoptionSeries}
                borderRadius={4}
                barLabel={(item) => `${item.value}%`}
                hideLegend
                skipAnimation
                grid={GRID}
              />
            ) : (
              <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 4 }}>
                Todavía no hay meses con foto de mensajes.
              </Typography>
            )}
          </Panel>
        </Grid>
        <Grid
          item
          xs={12}
          lg={5}
        >
          <Panel
            title="Entrega por canal"
            subtitle={`Mensajes de ${monthLong(month)}`}
            source={detailSource}
          >
            {summary ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Canal</TableCell>
                      <TableCell align="right">Mensajes</TableCell>
                      <TableCell align="right">Entregados</TableCell>
                      <TableCell align="right">Entrega</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {summary.channels.map((c) => (
                      <TableRow key={c.channel}>
                        <TableCell sx={{ fontWeight: 600 }}>{c.channel}</TableCell>
                        <TableCell align="right">{num(c.messages)}</TableCell>
                        <TableCell align="right">{num(c.delivered)}</TableCell>
                        <TableCell
                          align="right"
                          sx={{ fontWeight: 700 }}
                        >
                          {pct(c.deliveryRate)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }}>
                Sin detalle de este mes.
              </Typography>
            )}
            <Stack
              gap={1}
              sx={{ mt: 2 }}
            >
              {rcsRates && (
                <Typography sx={{ fontSize: 12.5 }}>
                  Tarifa oficial: RCS texto <b>{unitUsd(rcsRates.text)}</b> · RCS con imagen{' '}
                  <b>{unitUsd(rcsRates.media)}</b> · MMS <b>{unitUsd(rcsRates.mms)}</b>
                </Typography>
              )}
              <PendingNote>
                no hay agente RCS verificado por tienda: todas las tiendas envían por un remitente
                verificado compartido.
              </PendingNote>
            </Stack>
          </Panel>
        </Grid>
      </Grid>

      <Panel
        title={`Campañas · ${monthLong(month)}`}
        subtitle="Conversión = personas que abrieron su link ÷ entregados. Costo Infobip: lo que Infobip reportó por mensaje (estimado)."
        action={
          <Stack
            direction="row"
            gap={1}
            alignItems="center"
          >
            <TextField
              size="small"
              label="Buscar campaña o tienda"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              sx={{ width: { xs: 180, sm: 260 } }}
            />
            <Button
              size="small"
              startIcon={<DownloadRoundedIcon />}
              onClick={exportCsv}
            >
              CSV
            </Button>
          </Stack>
        }
        source={detailSource}
        asOf={asOf}
      >
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{header('date')}</TableCell>
                <TableCell>Campaña</TableCell>
                <TableCell>Canal</TableCell>
                <TableCell align="right">{header('sent')}</TableCell>
                <TableCell align="right">{header('deliveryRate')}</TableCell>
                <TableCell align="right">Lectura RCS</TableCell>
                <TableCell align="right">Clics</TableCell>
                <TableCell align="right">{header('conversion')}</TableCell>
                <TableCell align="right">{header('infobipCost')}</TableCell>
                <TableCell align="right">{header('charged')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((c) => (
                <CampaignRow
                  key={c.id}
                  row={c}
                />
              ))}
              {!visible.length && (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    align="center"
                    sx={{ py: 5, color: 'text.secondary' }}
                  >
                    Sin campañas para este filtro.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={sorted.length}
          page={safePage}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={perPage}
          onRowsPerPageChange={(e) => {
            setPerPage(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          labelRowsPerPage="Filas"
        />
      </Panel>
    </Stack>
  );
}

export default memo(RcsScreen);
