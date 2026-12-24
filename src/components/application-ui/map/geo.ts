import type { Store } from '@/services/store.service';

/** Una tienda sin coordenadas no se puede pintar en el mapa. */
export const hasLocation = (store: Store) => store.location?.coordinates?.length === 2;

export interface ClosestStore {
  store: Store;
  distanceMiles: number;
}

/** La tienda más cercana a un punto `[lng, lat]`, con la distancia en millas. */
export function findClosestStore(point: [number, number], stores: Store[]): ClosestStore | null {
  const [lng, lat] = point;
  let closest: Store | null = null;
  let closestGap = Infinity;

  for (const store of stores) {
    if (!hasLocation(store)) continue;
    const [storeLng, storeLat] = store.location!.coordinates;
    // Para elegir la más cercana alcanza con comparar la diferencia en grados;
    // la distancia real se calcula una sola vez, para la ganadora.
    const gap = (lng - storeLng) ** 2 + (lat - storeLat) ** 2;
    if (gap < closestGap) {
      closestGap = gap;
      closest = store;
    }
  }

  if (!closest) return null;
  const [storeLng, storeLat] = closest.location!.coordinates;
  return { store: closest, distanceMiles: milesBetween(lat, lng, storeLat, storeLng) };
}

const EARTH_RADIUS_MILES = 3958.8;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Distancia en línea recta (haversine), redondeada a dos decimales. */
function milesBetween(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const miles = EARTH_RADIUS_MILES * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(miles * 100) / 100;
}
