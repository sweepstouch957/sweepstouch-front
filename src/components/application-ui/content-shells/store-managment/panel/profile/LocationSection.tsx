'use client';

import StoreMap from '@/components/application-ui/map/store-map';
import LocationOnRounded from '@mui/icons-material/LocationOnRounded';
import { Box, useTheme } from '@mui/material';
import { useFormContext, useWatch } from 'react-hook-form';
import { FieldGrid, PanelCard, panelDivider, SectionHeader } from '../../panel-kit';
import { DEFAULT_MAP_CENTER } from './constants';
import { DataField, TextCell, type SectionProps } from './form-fields';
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

const coordinateLabel = (text: string) => (text ? Number(text).toFixed(6) : '');

/** Ubicación: los datos y el mapa en la misma tarjeta, para verificarlos de una mirada. */
export default function LocationSection({ saved, editing, action }: SectionProps) {
  const theme = useTheme();

  return (
    <PanelCard>
      <SectionHeader
        icon={<LocationOnRounded sx={{ fontSize: 18, color: 'secondary.main' }} />}
        title="Ubicación"
        hint={editing ? 'Haz clic en el mapa para mover el pin' : undefined}
        action={action}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
        <Box sx={{ flex: '2 1 300px', minWidth: 0 }}>
          <FieldGrid min={135}>
            <DataField
              editing={editing}
              label="Dirección"
              value={saved.address}
              span={2}
              input={
                <TextCell
                  name="address"
                  placeholder="Calle, ciudad, estado"
                />
              }
            />
            <DataField
              editing={editing}
              label="ZIP"
              value={saved.zipCode}
              input={<TextCell name="zipCode" />}
            />
            <DataField
              editing={editing}
              label="Longitud"
              value={coordinateLabel(saved.lng)}
              empty="Sin pin"
              mono
              input={
                <TextCell
                  name="lng"
                  mono
                  placeholder="-73.985700"
                  ariaLabel="Longitud"
                />
              }
            />
            <DataField
              editing={editing}
              label="Latitud"
              value={coordinateLabel(saved.lat)}
              empty="Sin pin"
              mono
              input={
                <TextCell
                  name="lat"
                  mono
                  placeholder="40.748400"
                  ariaLabel="Latitud"
                />
              }
            />
          </FieldGrid>
        </Box>
        <Box
          sx={{
            flex: '1 1 230px',
            minWidth: { xs: '100%', sm: 210 },
            p: 1.5,
            borderLeft: { xs: 'none', sm: `1px solid ${panelDivider(theme)}` },
          }}
        >
          <Box
            sx={{
              height: { xs: 180, sm: '100%' },
              minHeight: 150,
              borderRadius: '12px',
              overflow: 'hidden',
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <LocationMap
              editing={editing}
              saved={saved}
            />
          </Box>
        </Box>
      </Box>
    </PanelCard>
  );
}
