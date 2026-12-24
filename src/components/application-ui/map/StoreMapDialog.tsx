'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Store } from '@/services/store.service';
import { cloudinaryThumb } from '@/utils/cloudinary';
import { Button } from '@mui/material';
import { formatCount } from './audience';
import { DetailRow, MapDetailDialog } from './MapDetailDialog';

const googleMapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** Ficha de una tienda del mapa. Los dos botones abren una pestaña nueva para no perder el mapa. */
export function StoreMapDialog({ store, onClose }: { store: Store; onClose: () => void }) {
  return (
    <MapDetailDialog
      name={store.name}
      image={cloudinaryThumb(store.image, 96, 96)}
      status={
        store.active ? { label: 'Activa', tone: 'success' } : { label: 'Inactiva', tone: 'neutral' }
      }
      onClose={onClose}
      actions={
        <>
          <Button
            component="a"
            href={`/admin/management/stores/edit/${store._id}`}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ ...kitButton.primary, flex: '1 1 140px' }}
          >
            Ver tienda
          </Button>
          <Button
            component="a"
            href={googleMapsUrl(store.address || '')}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!store.address}
            sx={{ ...kitButton.outline, flex: '1 1 140px' }}
          >
            Abrir en Google Maps
          </Button>
        </>
      }
    >
      <DetailRow label="Clientes">{formatCount(store.customerCount || 0)}</DetailRow>
      <DetailRow label="Código postal">{store.zipCode || '—'}</DetailRow>
      <DetailRow label="Dirección">{store.address || 'Sin registrar'}</DetailRow>
    </MapDetailDialog>
  );
}
