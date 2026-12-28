'use client';

/**
 * La tarjeta de subida de la pestaña Subir: soltar el PDF (o traerlo del link de la tienda),
 * elegir las fechas y «Subir y leer productos». Contenedor: es el único que toca los hooks
 * de datos; las piezas reciben props. El historial vive aparte, en `PastCirculars`.
 */
import { PanelCard } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, LinearProgress, Typography } from '@mui/material';
import { useState } from 'react';
import { useCircularBusy, usePipeline, usePipelineSync, useStoreCirculars } from '../hooks';
import ImportFromLink from './ImportFromLink';
import OverlapDialog from './OverlapDialog';
import ScheduleForm from './ScheduleForm';
import { isOverlapError, useImportFromLink, useScheduleCircular } from './use-circular-pdf';
import type { OverlapInfo, ScheduleValues } from './utils';

type Props = {
  storeSlug: string;
  circularssUrl?: string;
};

export default function CircularPdfSection({ storeSlug, circularssUrl }: Props) {
  const { hasCurrent, top } = useStoreCirculars(storeSlug);
  // La lectura sigue en el servidor después de subir: se sigue desde acá (la tarjeta está
  // siempre a la vista en la pestaña) para refrescar la lista y avisar cuando termina.
  const pipeline = usePipeline(top?._id);
  usePipelineSync(pipeline.data ?? null, storeSlug, true);
  const { busy } = useCircularBusy(storeSlug);
  const reading = busy || !!pipeline.data?.running;
  const importFromUrl = useImportFromLink(storeSlug);
  const schedule = useScheduleCircular(storeSlug);

  // Al agendar bien el formulario se vuelve a montar: queda limpio con las fechas por defecto.
  const [formKey, setFormKey] = useState(0);
  // Solape: se guardan los valores para reintentar con `override` si la persona confirma.
  const [overlap, setOverlap] = useState<{ info: OverlapInfo; values: ScheduleValues } | null>(
    null
  );

  const submit = (values: ScheduleValues, override?: boolean) =>
    schedule.mutate(
      { values, override },
      {
        onSuccess: () => setFormKey((k) => k + 1),
        onError: (e: any) => {
          if (isOverlapError(e)) setOverlap({ info: e.response.data.overlap, values });
        },
      }
    );

  return (
    <PanelCard aria-label="Subir el circular">
      <Box sx={{ p: 2.25 }}>
        <ScheduleForm
          key={formKey}
          pending={schedule.isPending}
          onSubmit={submit}
          linkAction={
            <ImportFromLink
              circularssUrl={circularssUrl}
              hasCurrent={hasCurrent}
              pending={importFromUrl.isPending}
              onImport={() => importFromUrl.mutate()}
            />
          }
        />
        {reading && (
          <Box
            role="status"
            sx={{ mt: 1.5 }}
          >
            <LinearProgress sx={{ borderRadius: 1 }} />
            <Typography sx={{ mt: 0.75, fontSize: 12.5, color: 'text.secondary' }}>
              La IA está leyendo los productos del circular. Van apareciendo solos; aquí se avisa
              cuando termina.
            </Typography>
          </Box>
        )}
      </Box>
      <OverlapDialog
        overlap={overlap?.info ?? null}
        onCancel={() => setOverlap(null)}
        onConfirm={() => {
          if (overlap) submit(overlap.values, true);
          setOverlap(null);
        }}
      />
    </PanelCard>
  );
}
