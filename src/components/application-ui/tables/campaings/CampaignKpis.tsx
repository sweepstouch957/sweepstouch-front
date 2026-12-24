'use client';

import type { FilterStatsResponse } from '@/services/campaing.service';
import { useScreenHelp } from '@/slices/screen-help';
import { Box, Button, Collapse, Stack, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { StatRow, StatTile } from '../../content-shells/store-managment/panel-kit';
import { buildCampaignKpis, buildStoreMonthKpis, type CampaignKpi } from './campaign-kpis';

const BOT_QUESTION =
  'Explícame con palabras sencillas los números del resumen de campañas de esta pantalla y dime si van bien.';

const linkBtn = {
  minHeight: 28,
  px: 1,
  fontSize: 12.5,
  fontWeight: 600,
  textTransform: 'none',
  color: 'text.secondary',
  '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
} as const;

/** Teléfono: los números en UNA fila que se desliza (se asoma el siguiente), no apilados. */
const swipeRowSx = {
  '& > div': {
    gridAutoFlow: { xs: 'column', sm: 'row' },
    gridTemplateColumns: { xs: 'none', sm: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))' },
    gridAutoColumns: { xs: '42%', sm: 'auto' },
    gap: { xs: 1, sm: 1.5 },
    overflowX: { xs: 'auto', sm: 'visible' },
    scrollSnapType: { xs: 'x proximity', sm: 'none' },
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': { display: 'none' },
    '& > *': { scrollSnapAlign: 'start' },
  },
} as const;

const tileTone = (kpi: CampaignKpi) =>
  kpi.tone === 'error' || kpi.tone === 'warning' || kpi.tone === 'success' ? kpi.tone : 'neutral';

/** Lo del mes en curso de una tienda: campañas ya enviadas y cuántas faltan por salir. */
export interface MonthNumbers {
  sent: FilterStatsResponse;
  scheduled: number;
  loading: boolean;
}

interface Props {
  stats: FilterStatsResponse;
  loading: boolean;
  scope: 'store' | 'network';
  /**
   * Sólo en el panel de una tienda: la fila principal pasa a ser la del mes (enviadas,
   * personas alcanzadas, entrega media, costo) y los totales del filtro quedan en
   * "Ver más números".
   */
  month?: MonthNumbers;
}

/**
 * Resumen de campañas en UNA fila. En la red: enviados, entrega, texto, imagen y costo del
 * filtro. En una tienda: los cuatro números del mes. El resto y la explicación de cada uno
 * aparecen sólo si se piden: la lista de campañas queda a la vista sin bajar.
 */
export function CampaignKpis({ stats, loading, scope, month }: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const botReady = useScreenHelp((s) => s.botReady);
  const askBot = useScreenHelp((s) => s.askBot);

  const filtered = useMemo(() => buildCampaignKpis(stats, scope), [stats, scope]);
  const monthSent = month?.sent;
  const monthScheduled = month?.scheduled ?? 0;
  const monthKpis = useMemo(
    () => (monthSent ? buildStoreMonthKpis(monthSent, monthScheduled) : null),
    [monthSent, monthScheduled]
  );
  const main = monthKpis ?? filtered.filter((k) => k.group === 'main');
  const mainLoading = month ? month.loading : loading;
  // Con la fila del mes arriba, TODOS los totales del filtro bajan a "más números".
  const detail = monthKpis ? filtered : filtered.filter((k) => k.group === 'detail');
  const kpis = monthKpis ? [...monthKpis, ...filtered] : filtered;

  return (
    <Box
      component="section"
      aria-label="Resumen de mensajes"
    >
      <Box sx={swipeRowSx}>
        <StatRow>
          {main.map((kpi) => (
            <StatTile
              key={kpi.id}
              label={kpi.short || kpi.label}
              value={mainLoading ? '—' : kpi.value}
              hint={mainLoading ? ' ' : kpi.hint}
              tone={kpi.id === 'rate' ? tileTone(kpi) : 'neutral'}
            />
          ))}
        </StatRow>
      </Box>

      <Stack
        direction="row"
        flexWrap="wrap"
        justifyContent="flex-end"
        sx={{ mt: 0.5 }}
      >
        <Button
          size="small"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          sx={linkBtn}
        >
          {moreOpen ? 'Ocultar números' : 'Ver más números'}
        </Button>
        <Button
          size="small"
          aria-expanded={guideOpen}
          onClick={() => setGuideOpen((o) => !o)}
          sx={linkBtn}
        >
          {guideOpen ? 'Ocultar explicación' : '¿Qué significa cada número?'}
        </Button>
      </Stack>

      <Collapse
        in={moreOpen}
        unmountOnExit
      >
        <Stack
          direction="row"
          flexWrap="wrap"
          columnGap={4}
          rowGap={1.25}
          sx={{
            mt: 0.5,
            px: 2,
            py: 1.5,
            borderRadius: '16px',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          {monthKpis && (
            <Typography sx={{ flexBasis: '100%', fontSize: 12.5, color: 'text.secondary' }}>
              Totales de las campañas que ves en la lista, no sólo las de este mes.
            </Typography>
          )}
          {detail.map((kpi) => (
            <Box key={kpi.id}>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{kpi.label}</Typography>
              <Typography
                sx={{
                  fontSize: 15,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: kpi.tone === 'error' ? 'error.main' : 'text.primary',
                }}
              >
                {loading ? '—' : kpi.value}
              </Typography>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{kpi.hint}</Typography>
            </Box>
          ))}
        </Stack>
      </Collapse>

      <Collapse
        in={guideOpen}
        unmountOnExit
      >
        <Box
          sx={{
            mt: 1,
            px: 2,
            py: 1.5,
            borderRadius: '16px',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box
            component="dl"
            sx={{
              m: 0,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              columnGap: 3,
              rowGap: 1,
            }}
          >
            {kpis.map((kpi) => (
              <Box key={kpi.id}>
                <Typography
                  component="dt"
                  sx={{ fontSize: 13, fontWeight: 700 }}
                >
                  {kpi.label}
                </Typography>
                <Typography
                  component="dd"
                  sx={{ m: 0, fontSize: 13, color: 'text.secondary', lineHeight: 1.5 }}
                >
                  {kpi.help}
                </Typography>
              </Box>
            ))}
          </Box>
          {botReady && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => askBot(BOT_QUESTION)}
              sx={{ mt: 1.5, textTransform: 'none', fontWeight: 600, borderRadius: '10px' }}
            >
              Que me lo explique Sweepstouch Bot
            </Button>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}

export default CampaignKpis;
