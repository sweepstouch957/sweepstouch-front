import type { SemanticRole } from '@/theme/semantic';

/**
 * Tramos de clientes que deciden el color de cada tienda en el mapa.
 * El marcador y la leyenda leen de acá para no contar dos historias distintas.
 */
export const AUDIENCE_BANDS: ReadonlyArray<{ below: number; role: SemanticRole; label: string }> = [
  { below: 1000, role: 'error', label: 'Menos de 1,000' },
  { below: 5000, role: 'warning', label: '1,000 a 4,999' },
  { below: 10000, role: 'primary', label: '5,000 a 9,999' },
  { below: Infinity, role: 'success', label: '10,000 o más' },
];

export const audienceRole = (customers: number): SemanticRole =>
  (
    AUDIENCE_BANDS.find((band) => customers < band.below) ??
    AUDIENCE_BANDS[AUDIENCE_BANDS.length - 1]
  ).role;

/** "12,340": cantidades con separador de miles. */
export const formatCount = (n: number) => n.toLocaleString('es-US');
