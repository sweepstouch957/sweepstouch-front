'use client';

import {
  EmptyBlock,
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useShowMore } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { Store } from '@/services/store.service';
import { alpha, Box, Button, InputBase, Typography, useTheme, type Theme } from '@mui/material';
import { useState } from 'react';
import { BarChart } from 'src/components/base/lazy-charts';
import { formatNumber } from './format';
import {
  cardBodySx,
  inputSx,
  listRowSx,
  LoadingBlock,
  MonitorCard,
  rowMetaSx,
  rowTitleSx,
  ShowRestButton,
} from './monitor-ui';
import QrCard from './qr-card';
import { useCampaignClicks, useStoreLinks } from './use-store-monitor';

/** "swtrcs.com/s/x" pegado sin protocolo también se abre. */
const withProtocol = (url: string) => {
  const clean = url.trim();
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
};

/** Enlaces de la tienda: los que se mandaron, cómo los ve el cliente y cuánto se abren. */
export default function StoreLinks({ store }: { store: Store }) {
  // El enlace que se está viendo en el teléfono de muestra.
  const [previewUrl, setPreviewUrl] = useState('');

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '380px minmax(0, 1fr)' },
        gap: 2,
        alignItems: 'start',
      }}
    >
      <PreviewCard
        url={previewUrl}
        onOpen={setPreviewUrl}
      />
      <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
        <LinksCard
          store={store}
          activeUrl={previewUrl}
          onPick={setPreviewUrl}
        />
        <ClicksCard store={store} />
        <QrCard defaultUrl={previewUrl || undefined} />
      </Box>
    </Box>
  );
}

function PreviewCard({ url, onOpen }: { url: string; onOpen: (url: string) => void }) {
  const [typed, setTyped] = useState('');
  const open = () => onOpen(withProtocol(typed));

  return (
    <MonitorCard
      title="Así lo ve el cliente"
      hint="Elige un enlace de la lista o pega uno para verlo como en un teléfono."
    >
      <Box sx={{ ...cardBodySx, display: 'grid', gap: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <InputBase
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') open();
            }}
            placeholder="Pega un enlace…"
            inputProps={{ 'aria-label': 'Enlace para ver' }}
            sx={{ ...inputSx, flex: 1, minWidth: 0 }}
          />
          <Button
            onClick={open}
            sx={kitButton.outline}
          >
            Ver
          </Button>
        </Box>
        <Box
          sx={{
            mx: 'auto',
            width: '100%',
            maxWidth: 340,
            borderRadius: '28px',
            border: '8px solid',
            borderColor: (t: Theme) => alpha(t.palette.text.primary, 0.12),
            overflow: 'hidden',
            bgcolor: 'background.default',
          }}
        >
          {url ? (
            <Box
              component="iframe"
              src={url}
              title="Vista del cliente"
              sx={{
                display: 'block',
                width: '100%',
                height: { xs: 560, lg: 620 },
                border: 0,
                bgcolor: 'common.white',
              }}
            />
          ) : (
            <Box sx={{ height: { xs: 280, lg: 620 }, display: 'grid', placeItems: 'center' }}>
              <EmptyBlock
                title="Ningún enlace abierto"
                hint="Toca un enlace de la lista para ver aquí lo que recibe el cliente."
              />
            </Box>
          )}
        </Box>
      </Box>
    </MonitorCard>
  );
}

function LinksCard({
  store,
  activeUrl,
  onPick,
}: {
  store: Store;
  activeUrl: string;
  onPick: (url: string) => void;
}) {
  const links = useStoreLinks(store);
  const rows = links.data?.links || [];
  const list = useShowMore(rows);

  return (
    <MonitorCard
      title="Enlaces enviados"
      hint="Cada cliente recibe su propio enlace corto. Toca uno para verlo en el teléfono de muestra."
      badge={
        links.data ? (
          <StatusPill
            label={`${formatNumber(links.data.count)} enlaces · ${formatNumber(
              links.data.totalClicks
            )} clics`}
          />
        ) : undefined
      }
    >
      {links.isLoading ? (
        <LoadingBlock />
      ) : rows.length === 0 ? (
        <EmptyBlock
          title="Todavía no hay enlaces"
          hint="Se crean solos cuando la tienda manda una campaña."
        />
      ) : (
        <>
          {list.visible.map((link) => (
            <Box
              key={link.code}
              component="button"
              type="button"
              aria-pressed={link.url === activeUrl}
              onClick={() => onPick(link.url)}
              sx={{
                ...listRowSx,
                width: '100%',
                border: 0,
                fontFamily: 'inherit',
                textAlign: 'left',
                color: 'text.primary',
                cursor: 'pointer',
                bgcolor: (t: Theme) =>
                  link.url === activeUrl ? alpha(t.palette.primary.main, 0.08) : 'transparent',
                '&:hover': { bgcolor: (t: Theme) => alpha(t.palette.primary.main, 0.05) },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: -2,
                },
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  noWrap
                  sx={{ ...rowTitleSx, fontFamily: 'ui-monospace, Menlo, monospace' }}
                >
                  /s/{link.code}
                </Typography>
                <Typography
                  noWrap
                  sx={rowMetaSx}
                >
                  {link.url}
                </Typography>
              </Box>
              <StatusPill
                label={link.hits === 1 ? '1 clic' : `${formatNumber(link.hits)} clics`}
                tone={link.hits > 0 ? 'success' : 'neutral'}
                dot={false}
              />
            </Box>
          ))}
          <ShowRestButton
            hidden={list.hidden}
            onClick={list.showMore}
          />
        </>
      )}
    </MonitorCard>
  );
}

function ClicksCard({ store }: { store: Store }) {
  const theme = useTheme();
  const { loading, rows, titles } = useCampaignClicks(store);
  const top = rows.slice(0, 8);

  return (
    <MonitorCard
      title="Clics por campaña"
      hint="Cuántas veces abrieron los enlaces de las últimas campañas de esta tienda."
    >
      {loading ? (
        <LoadingBlock height={260} />
      ) : top.length === 0 ? (
        <EmptyBlock
          title="Todavía no hay clics"
          hint="Aparecen cuando los clientes abren el enlace de una campaña."
        />
      ) : (
        <Box sx={{ px: 0.5, pb: 1 }}>
          <BarChart
            height={260}
            xAxis={[
              {
                data: top.map((c) =>
                  (titles[c.campaignId] || `Campaña ${c.campaignId.slice(-6)}`).slice(0, 18)
                ),
                scaleType: 'band',
                height: 64,
                tickLabelStyle: { fontSize: 10, angle: -28, textAnchor: 'end' },
              },
            ]}
            yAxis={[{ tickMinStep: 1, width: 40, tickLabelStyle: { fontSize: 10 } }]}
            series={[
              { data: top.map((c) => c.clicks), label: 'Clics', color: theme.palette.primary.main },
            ]}
            margin={{ top: 12, right: 16, bottom: 4, left: 4 }}
            hideLegend
          />
        </Box>
      )}
    </MonitorCard>
  );
}
