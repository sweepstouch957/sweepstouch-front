'use client';

import { Alert, Button, Skeleton, Stack } from '@mui/material';
import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import CircularPdfSection from '../circular-pdf';
import { FoldButton, FoldGrid } from '../panelUi';
import { ImagePreviewDialog, type PanelProps } from '../shared';
import UploadSteps from './UploadSteps';

// Los bloques plegados se bajan al abrirlos: la pestaña abre con los pasos y la subida.
const loading = () => (
  <Skeleton
    variant="rounded"
    height={200}
    sx={{ borderRadius: '18px' }}
  />
);
const PastCirculars = dynamic(() => import('../circular-pdf').then((m) => m.PastCirculars), {
  ssr: false,
  loading,
});
const WeeklyCircularCard = dynamic(() => import('../weekly-circular'), { ssr: false, loading });
const StoreBannerSection = dynamic(() => import('../store-banner'), { ssr: false, loading });
const CampaignAutomationCard = dynamic(() => import('../campaign-automation'), {
  ssr: false,
  loading,
});

type Fold = 'past' | 'banner' | 'flyers';

/**
 * Pestaña Subir: los 3 pasos · la tarjeta de subida (PDF o link, fechas) · y plegados, los
 * circulares anteriores, el banner de la lista y los flyers de las campañas.
 */
export default function CircularTab({
  storeId,
  storeSlug,
  storeName,
  circularssUrl,
  listsEnabled,
  flyerOnly,
  upcomingCount,
  onOpenUpcoming,
  onOpenAgents,
  onOpenProducts,
  onOpenConfig,
}: Pick<
  PanelProps,
  'storeId' | 'storeSlug' | 'storeName' | 'circularssUrl' | 'listsEnabled' | 'flyerOnly'
> & {
  upcomingCount: number;
  onOpenUpcoming: () => void;
  onOpenAgents: () => void;
  onOpenProducts: () => void;
  onOpenConfig: () => void;
}) {
  // Un solo visor para toda la pestaña (arte, circular, portada del PDF).
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(null);
  const openPreview = useCallback((url: string, title: string) => setPreview({ url, title }), []);
  // Un bloque plegado abierto a la vez: su contenido se pinta debajo de la rejilla.
  const [fold, setFold] = useState<Fold | null>(null);
  const toggle = (next: Fold) => setFold((current) => (current === next ? null : next));

  return (
    <Stack gap={2}>
      {/* Con la tienda así, subir o traer el circular no carga nada: se avisa antes del clic. */}
      {(listsEnabled === false || flyerOnly) && (
        <Alert
          severity="warning"
          sx={{ borderRadius: '14px', fontSize: 13 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={onOpenConfig}
              sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              Ir a Ajustes
            </Button>
          }
        >
          {listsEnabled === false
            ? 'Esta tienda no quiere lista: aunque subas el circular, la IA no va a cargar sus productos. Se cambia en Ajustes, en «¿La tienda quiere lista?».'
            : 'Esta tienda está en «Sólo flyer»: el circular se puede subir, pero no carga productos ni precios en la lista.'}
        </Alert>
      )}

      <UploadSteps
        storeId={storeId}
        onOpenAgents={onOpenAgents}
        onOpenProducts={onOpenProducts}
      />

      <CircularPdfSection
        storeSlug={storeSlug}
        circularssUrl={circularssUrl}
      />

      <FoldGrid>
        <FoldButton
          title="Circulares anteriores"
          hint="Ver, volver a leer o reutilizar uno."
          open={fold === 'past'}
          onClick={() => toggle('past')}
        />
        <FoldButton
          title="Banner de la lista"
          hint="Se recorta solo del circular. Cámbialo aquí si quieres otro."
          open={fold === 'banner'}
          onClick={() => toggle('banner')}
        />
        <FoldButton
          title="Flyers de las campañas"
          hint="El arte de cada campaña se lee solo. Aquí se ve cómo va o se vuelve a leer."
          open={fold === 'flyers'}
          onClick={() => toggle('flyers')}
        />
      </FoldGrid>

      {fold === 'past' && (
        <>
          <WeeklyCircularCard
            storeId={storeId}
            storeSlug={storeSlug}
            storeName={storeName}
            onPreview={openPreview}
          />
          <PastCirculars
            storeSlug={storeSlug}
            storeName={storeName}
            onPreview={openPreview}
          />
        </>
      )}
      {fold === 'banner' && (
        <StoreBannerSection
          storeSlug={storeSlug}
          storeId={storeId}
        />
      )}
      {fold === 'flyers' && (
        <CampaignAutomationCard
          storeId={storeId}
          storeSlug={storeSlug}
          upcomingCount={upcomingCount}
          onOpenUpcoming={onOpenUpcoming}
          onPreview={openPreview}
        />
      )}

      <ImagePreviewDialog
        key={preview?.url || 'none'}
        url={preview?.url ?? null}
        title={preview?.title}
        onClose={() => setPreview(null)}
      />
    </Stack>
  );
}
