'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { NearbyPromoter } from '@/services/promotor.service';
import { cloudinaryThumb } from '@/utils/cloudinary';
import { Button } from '@mui/material';
import type { ClosestStore } from './geo';
import { DetailRow, MapDetailDialog } from './MapDetailDialog';

type Props = {
  promoter: NearbyPromoter;
  /** La tienda más cercana a su última ubicación, si la promotora tiene ubicación. */
  closestStore: ClosestStore | null;
  onClose: () => void;
};

/** "05 mar, 14:30" */
const formatLastActive = (iso: string | Date) =>
  new Date(iso).toLocaleString('es', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Ficha de una promotora del mapa: cómo ubicarla y qué tienda le queda más cerca. */
export function PromoterMapDialog({ promoter, closestStore, onClose }: Props) {
  const coordinates = promoter.lastLocation?.coordinates;

  return (
    <MapDetailDialog
      name={[promoter.firstName, promoter.lastName].filter(Boolean).join(' ')}
      subtitle={promoter.email}
      image={cloudinaryThumb(promoter.profileImage, 96, 96)}
      status={
        promoter.isOnline
          ? { label: 'En línea', tone: 'success' }
          : { label: 'Sin conexión', tone: 'neutral' }
      }
      onClose={onClose}
      actions={
        <>
          <Button
            onClick={onClose}
            sx={{ ...kitButton.outline, flex: '1 1 120px' }}
          >
            Cerrar
          </Button>
          <Button
            component="a"
            href={`/admin/management/promoters/${promoter._id}`}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ ...kitButton.primary, flex: '1 1 120px' }}
          >
            Ver perfil
          </Button>
        </>
      }
    >
      {promoter.phoneNumber && <DetailRow label="Teléfono">{promoter.phoneNumber}</DetailRow>}
      {promoter.lastActive && (
        <DetailRow label="Última actividad">{formatLastActive(promoter.lastActive)}</DetailRow>
      )}
      {coordinates && (
        <DetailRow label="Tienda más cercana">
          {closestStore
            ? `${closestStore.store.name} (a ${closestStore.distanceMiles} millas)`
            : '—'}
        </DetailRow>
      )}
      {promoter.distanceMiles !== undefined && (
        <DetailRow label="Distancia a la tienda elegida">{promoter.distanceMiles} millas</DetailRow>
      )}
      {coordinates && (
        <DetailRow label="Última ubicación">
          {coordinates[1].toFixed(5)}, {coordinates[0].toFixed(5)}
        </DetailRow>
      )}
    </MapDetailDialog>
  );
}
