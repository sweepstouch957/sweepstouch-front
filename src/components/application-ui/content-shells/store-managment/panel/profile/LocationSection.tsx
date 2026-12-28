'use client';

import StoreMap from '@/components/application-ui/map/store-map';
import { Box } from '@mui/material';
import { useFormContext, useWatch } from 'react-hook-form';
import { DEFAULT_MAP_CENTER, SECTION_TITLE } from './constants';
import { CardActions, DataRow, TextCell, type SectionProps } from './form-fields';
import { InfoRow, ProfileCard, Rows } from './profile-card';
import { parseCoords, type ProfileFormValues } from './profile-form';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN as string;

type MapPointerEvent = { lngLat: { lng: number; lat: number } };

/**
 * El mapa sigue a las coordenadas del formulario: fuera de edición son las
 * guardadas; en edición, las que se están escribiendo o moviendo con el pin.
 */
function LocationMap({ editing, saved }: { editing: boolean; saved: ProfileFormValues }) {
  const { control, setValue } = useFormContext<ProfileFormValues>();
  const [lng, lat] = useWatch({ control, name: ['lng', 'lat'] });
  const coords = parseCoords(lng, lat);
  const [centerLng, centerLat] = coords ?? DEFAULT_MAP_CENTER;

  const movePin = ({ lngLat }: MapPointerEvent) => {
    // El pin sólo se mueve con Ubicación abierta: con el panel en otra
    // sección, un clic en el mapa sería un cambio que nadie pidió.
    if (!editing) return;
    setValue('lng', String(lngLat.lng), { shouldDirty: true, shouldValidate: true });
    setValue('lat', String(lngLat.lat), { shouldDirty: true, shouldValidate: true });
  };

  return (
    <StoreMap
      mapboxToken={MAPBOX_TOKEN}
      lng={centerLng}
      lat={centerLat}
      hasCoords={Boolean(coords)}
      edit={editing}
      image={saved.image}
      name={saved.name}
      onClick={movePin}
      onMarkerDragEnd={movePin}
    />
  );
}

/** Ubicación: los datos y el mapa en la misma tarjeta, para verificarlos de una mirada. */
export default function LocationSection({ saved, editing, actions }: SectionProps) {
  const hasPin = Boolean(parseCoords(saved.lng, saved.lat));

  return (
    <ProfileCard
      title={SECTION_TITLE.ubicacion}
      hint="Mueve el pin en el mapa o pega las coordenadas."
      action={
        <CardActions
          {...actions}
          editLabel="Editar en el mapa"
        />
      }
    >
      <Rows>
        <DataRow
          editing={editing}
          label="Dirección"
          value={saved.address}
          input={
            <TextCell
              name="address"
              placeholder="Calle, ciudad, estado"
            />
          }
        />
        <DataRow
          editing={editing}
          label="ZIP"
          value={saved.zipCode}
          input={<TextCell name="zipCode" />}
        />
        {editing ? (
          <>
            <InfoRow
              label="Longitud"
              wide
            >
              <TextCell
                name="lng"
                mono
                placeholder="-73.985700"
              />
            </InfoRow>
            <InfoRow
              label="Latitud"
              wide
            >
              <TextCell
                name="lat"
                mono
                placeholder="40.748400"
              />
            </InfoRow>
          </>
        ) : (
          <InfoRow
            label="Pin en el mapa"
            value={hasPin ? 'Colocado' : ''}
            empty="Sin colocar"
          />
        )}
        <Box sx={{ p: 1.5 }}>
          {editing && (
            <Box sx={{ mb: 1, fontSize: 12.5, color: 'text.secondary' }}>
              Haz clic en el mapa, o arrastra el pin, para mover la tienda.
            </Box>
          )}
          <Box
            sx={{
              height: editing ? 260 : 170,
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <LocationMap
              editing={editing}
              saved={saved}
            />
          </Box>
        </Box>
      </Rows>
    </ProfileCard>
  );
}
