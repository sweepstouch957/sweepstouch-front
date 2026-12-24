'use client';

/**
 * «Circulares anteriores»: la lista de los circulares de la tienda, para ver uno, volver a
 * leerlo o pasar sus productos a la lista. Contenedor del historial (antes iba dentro de la
 * tarjeta de subida).
 */
import { PanelCard } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box } from '@mui/material';
import { useStoreCirculars } from '../hooks';
import CircularHistory from './CircularHistory';
import { useHistoryActions } from './use-circular-pdf';

type Props = {
  storeSlug: string;
  storeName?: string;
  onPreview: (url: string, title: string) => void;
};

export default function PastCirculars({ storeSlug, storeName, onPreview }: Props) {
  const { items, top, isLoading } = useStoreCirculars(storeSlug);
  const history = useHistoryActions(storeSlug, onPreview);

  return (
    <PanelCard>
      <Box sx={{ p: 2.25 }}>
        <CircularHistory
          items={items}
          topId={top?._id}
          isLoading={isLoading}
          storeSlug={storeSlug}
          storeName={storeName}
          extracting={history.extracting}
          loading={history.loading}
          previewing={history.previewing}
          onExtract={history.onExtract}
          onLoad={history.onLoad}
          onPreview={history.onOpen}
        />
      </Box>
    </PanelCard>
  );
}
