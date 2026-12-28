'use client';

/**
 * «Lo que ve el cliente hoy»: la tarjeta de arriba, a la vista en todas las pestañas. Dice
 * qué circular o flyer manda hoy y cuál entra después, con cuatro números (visibles, ocultos,
 * esperan fecha, sin foto) y «Arreglar con IA». Es la primera pregunta de la tienda
 * ("¿cuántos salen?") y antes había que ir a Productos y contar.
 *
 * Contenedor: es el único de la carpeta que toca los hooks de datos; el resto recibe props.
 */
import {
  FilterPill,
  kitButton,
  PanelCard,
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button, Stack, Typography, useTheme } from '@mui/material';
import { memo, useCallback, useMemo, useState } from 'react';
import { useCircularAudit } from '../agents/use-pipeline';
import { isFlyer, pickTodayAndNext } from '../domain/circulars';
import { jobsNeedingAttention } from '../domain/import-jobs';
import type { PanelTab } from '../header/tabs';
import {
  useCatalogSummary,
  useCircularPreview,
  useLastCampaignArt,
  useStoreCirculars,
} from '../hooks';
import { MoreMenu, type MoreMenuItem } from '../panelUi';
import { circularLabel, ImagePreviewDialog } from '../shared';
import AgentsFixDialog from './AgentsFixDialog';
import FixEndDialog from './FixEndDialog';
import ImportJobAlerts from './ImportJobAlerts';
import {
  useAgentsFix,
  useFixEndOfDay,
  useImportJobs,
  useRetryImportJob,
  useRulingPreview,
} from './use-list-status';
import { dayLabel, rulingTitle } from './utils';

type Props = {
  storeId: string;
  storeSlug: string;
  storeName?: string;
  listsEnabled?: boolean;
  /** Store.flyerOnly: los productos salen sólo de flyers. */
  flyerOnly?: boolean;
  onTab: (tab: PanelTab) => void;
};

type DialogKind = 'fix' | 'end' | null;

const num = (n?: number) => (n == null ? '—' : n.toLocaleString('es'));

function ListStatusCard({ storeId, storeSlug, storeName, listsEnabled, flyerOnly, onTab }: Props) {
  const theme = useTheme();
  const q = useCatalogSummary(storeSlug);
  const s = q.data;
  const r = s?.ruling ?? null;

  const circulars = useStoreCirculars(storeSlug);
  const { next } = useMemo(
    () => pickTodayAndNext([...circulars.items, ...circulars.flyers], Date.now()),
    [circulars.items, circulars.flyers]
  );
  const weekly = circulars.current;
  const lastFlyer = useLastCampaignArt(storeId);
  const audit = useCircularAudit(weekly).data;

  const [dialog, setDialog] = useState<DialogKind>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(null);
  const openPreview = useCallback((url: string, title: string) => setPreview({ url, title }), []);

  const openRuling = useRulingPreview(openPreview);
  const openCircular = useCircularPreview(openPreview);
  const fix = useAgentsFix(storeSlug);
  const fixEnd = useFixEndOfDay(storeSlug);

  const jobs = useImportJobs(storeSlug);
  const { refetch: refetchJobs } = jobs;
  const onRetried = useCallback(() => void refetchJobs(), [refetchJobs]);
  const retry = useRetryImportJob(onRetried);
  const attention = useMemo(() => jobsNeedingAttention(jobs.data?.jobs || []), [jobs.data]);

  const failed = !q.isLoading && !s;
  const rulingName = r ? circularLabel(r, storeSlug, storeName) : '';
  const lastFlyerTitle = String(lastFlyer.campaign?.title || '').trim() || 'Flyer de la campaña';

  // Una línea: quién manda hoy y qué entra después.
  const line = failed
    ? 'No se pudo leer la lista. Recarga la página en un momento.'
    : q.isLoading
      ? 'Leyendo la lista…'
      : [
          r
            ? r.kind === 'flyer'
              ? `Manda el flyer de la campaña${rulingName ? ` «${rulingName}»` : ''}.`
              : 'Manda el circular.'
            : 'El cliente no ve ofertas hasta que entre un circular o un flyer.',
          next
            ? `${isFlyer(next) ? 'El flyer de la campaña' : 'El circular'} entra el ${dayLabel(
                next.startDate
              )}.`
            : '',
        ]
          .filter(Boolean)
          .join(' ');

  // Lo que el diseño no trae pero la tienda usa: ver las piezas y corregir fechas.
  const more: MoreMenuItem[] = [
    ...(r?.hasFile
      ? [
          {
            label: openRuling.isPending ? 'Abriendo…' : 'Ver lo que manda hoy',
            hint: 'El flyer o la portada del circular que el cliente ve hoy.',
            disabled: openRuling.isPending,
            onClick: () => openRuling.mutate(r),
          },
        ]
      : []),
    ...(weekly && weekly._id !== r?.id
      ? [
          {
            label: weekly.status === 'scheduled' ? 'Ver el próximo circular' : 'Ver el circular',
            hint: circularLabel(weekly, storeSlug, storeName),
            disabled: openCircular.isPending,
            onClick: () => openCircular.mutate(weekly),
          },
        ]
      : []),
    ...(lastFlyer.image
      ? [
          {
            label: 'Ver el último flyer',
            hint: lastFlyerTitle,
            onClick: () => openPreview(lastFlyer.source || lastFlyer.image, lastFlyerTitle),
          },
        ]
      : []),
    {
      label: 'Corregir fechas',
      hint: 'Si el flyer dejó de verse antes de su último día (vale hasta las 11:59 pm).',
      onClick: () => setDialog('end'),
    },
    ...(s && s.pending > 0
      ? [
          {
            label: `Ver los ${s.pending} que esperan fecha`,
            onClick: () => onTab('upcoming'),
          },
        ]
      : []),
  ];

  const warning = theme.palette.warning.main;

  return (
    <PanelCard>
      <ImportJobAlerts
        jobs={attention}
        retrying={retry.isPending}
        onRetry={retry.mutate}
      />

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 2,
          px: 2.25,
          py: 2,
        }}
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
            Lo que ve el cliente hoy
          </Typography>
          <Typography
            component="h2"
            sx={{ m: 0, mt: 0.5, fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}
          >
            {q.isLoading ? 'Cargando…' : rulingTitle(r)}
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary', lineHeight: 1.45 }}>
            {line}
          </Typography>
        </Box>

        <Box sx={{ flex: '2 1 380px', minWidth: 0 }}>
          <StatRow min={110}>
            <StatTile
              label="Visibles"
              value={num(s?.visible)}
            />
            <StatTile
              label="Ocultos"
              value={num(s?.hidden)}
            />
            <StatTile
              label="Esperan fecha"
              value={num(s?.pending)}
            />
            <StatTile
              label="Sin foto"
              value={num(s?.noImage)}
              tone={s?.noImage ? 'warning' : 'neutral'}
            />
          </StatRow>
        </Box>

        <Stack
          direction="row"
          flexWrap="wrap"
          gap={1}
        >
          {r ? (
            <Button
              onClick={() => setDialog('fix')}
              sx={kitButton.primary}
            >
              Arreglar con IA
            </Button>
          ) : (
            !q.isLoading && (
              <Button
                onClick={() => onTab('circular')}
                sx={kitButton.primary}
              >
                Subir circular
              </Button>
            )
          )}
          <MoreMenu
            items={more}
            label="Más"
          />
        </Stack>
      </Box>

      {/* Avisos cortos: cada uno lleva a donde se arregla. */}
      {(listsEnabled === false ||
        flyerOnly ||
        audit?.running ||
        audit?.accuracy != null ||
        !!r?.duplicates) && (
        <Stack
          direction="row"
          flexWrap="wrap"
          gap={1}
          sx={{ px: 2.25, pb: 2 }}
        >
          {listsEnabled === false && (
            <FilterPill
              active
              tone={warning}
              label="La tienda no quiere lista: la IA no carga productos"
              onClick={() => onTab('config')}
            />
          )}
          {flyerOnly && (
            <FilterPill
              active
              label="Sólo flyer: el circular semanal no carga productos"
              onClick={() => onTab('config')}
            />
          )}
          {!!r?.duplicates && (
            <FilterPill
              active
              tone={warning}
              label={`${r.duplicates} productos repetidos`}
              onClick={() => setDialog('fix')}
            />
          )}
          {audit?.running ? (
            <FilterPill
              label="La IA está revisando la lectura…"
              onClick={() => onTab('agents')}
            />
          ) : (
            audit?.accuracy != null && (
              <FilterPill
                label={`La IA leyó bien el ${audit.accuracy}%`}
                onClick={() => onTab('agents')}
              />
            )
          )}
        </Stack>
      )}

      <ImagePreviewDialog
        key={preview?.url || 'none'}
        url={preview?.url ?? null}
        title={preview?.title}
        onClose={() => setPreview(null)}
      />

      {dialog === 'end' && (
        <FixEndDialog
          pending={fixEnd.isPending}
          onClose={closeDialog}
          onSubmit={(until) => fixEnd.mutate(until, { onSuccess: closeDialog })}
        />
      )}

      {dialog === 'fix' && (
        <AgentsFixDialog
          ruling={r}
          pending={fix.isPending}
          onClose={closeDialog}
          onOpenAgents={() => onTab('agents')}
          onConfirm={() => fix.mutate(r, { onSuccess: closeDialog })}
        />
      )}
    </PanelCard>
  );
}

export default memo(ListStatusCard);
