'use client';

import {
  EmptyBlock,
  Field,
  FieldGrid,
  kitButton,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AIBriefResponse } from '@/services/campaign-request.service';
import { Box, Button, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import DialogFrame from './dialog-frame';
import ProductTile, { productGridSx } from './product-tile';

type Props = {
  ideas?: AIBriefResponse;
  /** La IA todavía está armando las ideas. */
  loading: boolean;
  failed: boolean;
  onClose: () => void;
};

/** Los colores sugeridos, cada uno con su código al pasar el cursor. */
function Swatches({ colors = [] }: { colors?: string[] }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {colors.map((color) => (
        <Tooltip
          key={color}
          title={color}
        >
          <Box
            role="img"
            aria-label={`Color ${color}`}
            sx={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              bgcolor: color,
              border: '1px solid',
              borderColor: 'divider',
            }}
          />
        </Tooltip>
      ))}
    </Box>
  );
}

/** Ideas de la IA para armar el diseño: textos, colores y los productos con su foto. */
export default function DesignIdeasDialog({ ideas, loading, failed, onClose }: Props) {
  // Mientras llegan ideas nuevas no se dejan a la vista las del pedido anterior.
  const brief = loading ? undefined : ideas?.brief;
  const products = (!loading && ideas?.products) || [];

  return (
    <DialogFrame
      title="Ideas para el diseño"
      hint="Sugerencias de la inteligencia artificial a partir del pedido. Son una guía, no una regla."
      maxWidth="md"
      onClose={onClose}
      actions={
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cerrar
        </Button>
      }
    >
      {loading && (
        <Stack
          gap={1}
          sx={{ p: 2.25 }}
          aria-busy
          aria-label="Preparando las ideas"
        >
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            Preparando las ideas. Puede tardar unos segundos…
          </Typography>
          <Skeleton
            variant="rounded"
            height={120}
          />
        </Stack>
      )}

      {failed && !loading && (
        <EmptyBlock
          title="No se pudieron preparar las ideas"
          hint="Cierra esta ventana y vuelve a tocar «Ideas para el diseño»."
        />
      )}

      {brief && (
        <FieldGrid min={220}>
          <Field
            label="Título principal"
            value={brief.headline}
          />
          <Field
            label="Segunda línea"
            value={brief.subheadline}
          />
          <Field
            label="Cómo acomodarlo"
            value={brief.layout}
          />
          <Field
            label="Frase que invita a comprar"
            value={brief.callToAction}
          />
          <Field
            label="Colores sugeridos"
            span={2}
          >
            <Swatches colors={brief.colorScheme} />
          </Field>
          <Field
            label="Notas para el diseño"
            value={brief.designNotes}
            span={2}
          />
        </FieldGrid>
      )}

      {products.length > 0 && (
        <Box sx={{ p: 2.25 }}>
          <Typography
            component="h3"
            sx={{ m: 0, mb: 1.25, fontSize: 13.5, fontWeight: 700 }}
          >
            Productos con su foto
          </Typography>
          <Box sx={productGridSx}>
            {products.map((product, index) => (
              <ProductTile
                key={`${product.name}-${index}`}
                product={product}
              />
            ))}
          </Box>
        </Box>
      )}
    </DialogFrame>
  );
}
