'use client';

import type { FilterStatsResponse } from '@/services/campaing.service';
import { useScreenHelp } from '@/slices/screen-help';
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import HourglassEmptyRoundedIcon from '@mui/icons-material/HourglassEmptyRounded';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import MonetizationOnRoundedIcon from '@mui/icons-material/MonetizationOnRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import UnfoldLessRoundedIcon from '@mui/icons-material/UnfoldLessRounded';
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded';
import { Box, Button, Collapse, Stack, Typography, useTheme } from '@mui/material';
import { useMemo, useState, type ReactNode } from 'react';
import { tint, tintBorder } from 'src/theme/semantic';
import { PANEL, panelBorder } from '../../content-shells/store-managment/panel-kit';
import { buildCampaignKpis, type CampaignKpi } from './campaign-kpis';

const ICONS: Record<string, ReactNode> = {
  sent: <SendRoundedIcon />,
  delivered: <CheckCircleOutlineRoundedIcon />,
  failed: <ErrorOutlineRoundedIcon />,
  rate: <TrendingUpRoundedIcon />,
  cost: <MonetizationOnRoundedIcon />,
  sms: <SmsOutlinedIcon />,
  mms: <ImageOutlinedIcon />,
  other: <CampaignRoundedIcon />,
  campaigns: <CampaignRoundedIcon />,
  queued: <HourglassEmptyRoundedIcon />,
  notSent: <ErrorOutlineRoundedIcon />,
};

/* Preferencia "compacto", por navegador. Este bloque sólo se pinta en el cliente
   (el listado espera su consulta), así que leerla al iniciar no descuadra nada. */
const COMPACT_KEY = 'campaignKpis.compact';
const readCompact = () => {
  try {
    return localStorage.getItem(COMPACT_KEY) === '1';
  } catch {
    return false;
  }
};
const saveCompact = (on: boolean) => {
  try {
    localStorage.setItem(COMPACT_KEY, on ? '1' : '0');
  } catch {
    /* sin almacenamiento: dura lo que dure la pestaña */
  }
};

const BOT_QUESTION =
  'Explícame con palabras sencillas los números del resumen de campañas de esta pantalla y dime si van bien.';

const quietBtn = { textTransform: 'none' as const, fontWeight: 700, fontSize: 13, borderRadius: 2 };

/** Tarjeta grande: icono, nombre claro, número y lo que quiere decir, sin siglas sueltas. */
function KpiTile({ kpi, loading }: { kpi: CampaignKpi; loading: boolean }) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        borderRadius: `${PANEL.radiusKpi}px`,
        bgcolor: 'background.paper',
        border: panelBorder(theme),
        p: 2,
        minWidth: 0,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ mb: 1.25 }}
      >
        <Box
          aria-hidden
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            color: `${kpi.tone}.main`,
            bgcolor: tint(theme, kpi.tone, 0.1),
            '& svg': { fontSize: 17 },
          }}
        >
          {ICONS[kpi.id]}
        </Box>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: 'text.secondary', lineHeight: 1.2 }}>
          {kpi.label}
        </Typography>
      </Stack>
      <Typography
        sx={{
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: -0.8,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {loading ? '—' : kpi.value}
      </Typography>
      <Typography sx={{ mt: 0.75, fontSize: 12.5, fontWeight: 600, color: `${kpi.tone}.main` }}>
        {loading ? 'cargando…' : kpi.hint}
      </Typography>
    </Box>
  );
}

function TileGrid({ kpis, loading }: { kpis: CampaignKpi[]; loading: boolean }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        gap: PANEL.gap,
      }}
    >
      {kpis.map((kpi) => (
        <KpiTile
          key={kpi.id}
          kpi={kpi}
          loading={loading}
        />
      ))}
    </Box>
  );
}

const groupTitle = { fontSize: 12, fontWeight: 800, letterSpacing: 0.4, color: 'text.secondary' };

interface Props {
  stats: FilterStatsResponse;
  loading: boolean;
  scope: 'store' | 'network';
}

/**
 * Resumen de mensajes de las campañas filtradas. Vista completa (tarjetas) o
 * compacta (una sola franja), y una guía que explica cada número si la piden.
 */
export function CampaignKpis({ stats, loading, scope }: Props) {
  const theme = useTheme();
  const [compact, setCompact] = useState(readCompact);
  const [guideOpen, setGuideOpen] = useState(false);
  const botReady = useScreenHelp((s) => s.botReady);
  const askBot = useScreenHelp((s) => s.askBot);

  const kpis = useMemo(() => buildCampaignKpis(stats, scope), [stats, scope]);
  const main = kpis.filter((k) => k.group === 'main');
  const detail = kpis.filter((k) => k.group === 'detail');

  const toggleCompact = () => {
    saveCompact(!compact);
    setCompact(!compact);
  };

  return (
    <Box
      component="section"
      aria-label="Resumen de mensajes"
    >
      <Stack
        direction="row"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
        sx={{ mb: 1.25 }}
      >
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 800, letterSpacing: -0.2 }}>
            Resumen de mensajes
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
            Suma las campañas de la lista de abajo. Si cambias un filtro, estos números cambian.
          </Typography>
        </Box>
        <Button
          size="small"
          color="inherit"
          startIcon={<HelpOutlineRoundedIcon />}
          aria-expanded={guideOpen}
          onClick={() => setGuideOpen((o) => !o)}
          sx={quietBtn}
        >
          {guideOpen ? 'Ocultar explicación' : '¿Qué significa cada número?'}
        </Button>
        <Button
          size="small"
          color="inherit"
          startIcon={compact ? <UnfoldMoreRoundedIcon /> : <UnfoldLessRoundedIcon />}
          aria-pressed={compact}
          onClick={toggleCompact}
          sx={quietBtn}
        >
          {compact ? 'Ver completo' : 'Compactar'}
        </Button>
      </Stack>

      <Collapse
        in={guideOpen}
        unmountOnExit
      >
        <Box
          sx={{
            mb: 1.5,
            p: 2,
            borderRadius: `${PANEL.radiusKpi}px`,
            bgcolor: tint(theme, 'info', 0.06),
            border: `1px solid ${tintBorder(theme, 'info', 0.25)}`,
          }}
        >
          <Box
            component="dl"
            sx={{
              m: 0,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              columnGap: 3,
              rowGap: 1.25,
            }}
          >
            {kpis.map((kpi) => (
              <Box key={kpi.id}>
                <Typography
                  component="dt"
                  sx={{ fontSize: 13.5, fontWeight: 800 }}
                >
                  {kpi.label}
                </Typography>
                <Typography
                  component="dd"
                  sx={{ m: 0, fontSize: 13.5, color: 'text.secondary', lineHeight: 1.5 }}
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
              sx={{ ...quietBtn, mt: 1.75 }}
            >
              Que me lo explique Sweepstouch Bot
            </Button>
          )}
        </Box>
      </Collapse>

      {compact ? (
        <Stack
          direction="row"
          flexWrap="wrap"
          columnGap={3}
          rowGap={1}
          sx={{
            px: 2,
            py: 1.5,
            borderRadius: `${PANEL.radiusKpi}px`,
            bgcolor: 'background.paper',
            border: panelBorder(theme),
          }}
        >
          {main.map((kpi) => (
            <Box key={kpi.id}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary' }}>
                {kpi.label}
              </Typography>
              <Typography
                sx={{
                  fontSize: 19,
                  fontWeight: 800,
                  lineHeight: 1.2,
                  fontVariantNumeric: 'tabular-nums',
                  color: kpi.tone === 'error' ? 'error.main' : 'text.primary',
                }}
              >
                {loading ? '—' : kpi.value}
              </Typography>
            </Box>
          ))}
        </Stack>
      ) : (
        <Stack gap={1.25}>
          <TileGrid
            kpis={main}
            loading={loading}
          />
          <Typography sx={groupTitle}>EL DETALLE</Typography>
          <TileGrid
            kpis={detail}
            loading={loading}
          />
        </Stack>
      )}
    </Box>
  );
}

export default CampaignKpis;
