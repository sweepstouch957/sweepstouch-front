'use client';

/**
 * Qué se puede hacer con el circular según su estado: sin archivo (subirlo), sin productos
 * (extraer) o con productos (pasarlos al catálogo + secundarias en "Más acciones").
 */
import { Button, Stack, Typography } from '@mui/material';
import { kitButton } from '../../../panel-kit';
import { MoreMenu } from '../panelUi';
import AmountSelect from './AmountSelect';

export default function CircularActions({
  hasFile,
  productCount,
  busy,
  robotsBusy,
  extracting,
  adding,
  loading,
  max,
  onMaxChange,
  onExtract,
  onLoadCatalog,
  onAddMissing,
  onReextract,
}: {
  hasFile: boolean;
  productCount: number;
  busy: boolean;
  /** Los robots ya están trabajando sobre este circular (lectura en segundo plano). */
  robotsBusy: boolean;
  extracting: boolean;
  adding: boolean;
  loading: boolean;
  max: number;
  onMaxChange: (n: number) => void;
  onExtract: () => void;
  onLoadCatalog: () => void;
  onAddMissing: () => void;
  onReextract: () => void;
}) {
  if (!hasFile) {
    return (
      <Typography
        variant="body2"
        color="text.secondary"
      >
        Este circular todavía no tiene archivo: súbelo arriba con sus mismas fechas para cargar
        sus productos.
      </Typography>
    );
  }

  if (productCount > 0) {
    return (
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
        gap={1.5}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ maxWidth: 520 }}
        >
          Pasa estos productos a la lista para que los vea el cliente. Las fotos quedan sin
          fondo y livianas.
        </Typography>
        <Stack
          direction="row"
          gap={1}
          flexWrap="wrap"
          sx={{ flexShrink: 0 }}
        >
          <Button
            disabled={busy || loading}
            onClick={onLoadCatalog}
            sx={kitButton.primary}
          >
            {loading ? 'Pasando…' : 'Pasar a la lista'}
          </Button>
          <MoreMenu
            items={[
              {
                label: adding ? 'Buscando los que faltan…' : 'Agregar los que faltan',
                hint: 'Segunda pasada por secciones: suma los productos chicos que la lectura se saltó.',
                disabled: busy,
                onClick: onAddMissing,
              },
              {
                label: 'Volver a leer',
                hint: 'Reemplaza los productos de este circular por una lectura nueva. Pide confirmación.',
                disabled: busy,
                danger: true,
                onClick: onReextract,
              },
            ]}
          />
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      alignItems={{ sm: 'center' }}
      gap={1.5}
    >
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ flex: 1 }}
      >
        {robotsBusy
          ? 'La IA está leyendo este circular: los productos van apareciendo solos. El avance se ve en Ajustes → Avanzado.'
          : 'Todavía no tiene productos. Empieza por los de foto grande y después suma los chicos.'}
      </Typography>
      <AmountSelect
        value={max}
        onChange={onMaxChange}
        disabled={busy}
        sx={{ width: { xs: '100%', sm: 190 } }}
      />
      <Button
        disabled={busy}
        onClick={onExtract}
        sx={kitButton.primary}
      >
        {extracting || robotsBusy ? 'Leyendo…' : 'Leer productos'}
      </Button>
    </Stack>
  );
}
