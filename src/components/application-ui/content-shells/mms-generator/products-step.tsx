'use client';

import {
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import ProductSearchDialog from '@/components/products/ProductSearchDialog';
import type { SupabaseProduct } from '@/services/product.service';
import { Box, Button, TextField, Typography, useMediaQuery, type Theme } from '@mui/material';
import { useState } from 'react';
import { blankProduct, replaceAt, toggleHero } from './mms-model';
import PhotoZoomDialog from './photo-zoom-dialog';
import ProductCards from './product-cards';
import type { ProductRowsProps } from './product-controls';
import ProductsTable from './products-table';
import { footerEndSx, StepFooter } from './step-card';
import type { ExtractedProduct } from './types';

type Props = {
  products: ExtractedProduct[];
  headline: string;
  /** Se leyó sólo una parte del flyer: puede faltar algún producto. */
  hasMore: boolean;
  onProductsChange: (products: ExtractedProduct[]) => void;
  onHeadlineChange: (headline: string) => void;
  onBack: () => void;
  onContinue: () => void;
};

/** Paso 2: el título del mensaje y los productos leídos del flyer, para corregirlos. */
export default function ProductsStep({
  products,
  headline,
  hasMore,
  onProductsChange,
  onHeadlineChange,
  onBack,
  onContinue,
}: Props) {
  // La tabla necesita ancho: al lado del teléfono de muestra sólo cabe en pantallas grandes.
  const wide = useMediaQuery('(min-width:1400px)');
  // A qué producto se le está buscando foto, y cuál se está viendo en grande.
  const [searchingIndex, setSearchingIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState<ExtractedProduct | null>(null);

  const choosePhoto = (found: SupabaseProduct) => {
    if (searchingIndex === null) return;
    onProductsChange(
      replaceAt(products, searchingIndex, {
        imageUrl: found.url_image || '',
        // Si el producto no tenía nombre, se toma el del catálogo.
        name: products[searchingIndex].name || found.desc_full_product,
      })
    );
    setSearchingIndex(null);
  };

  const rows: ProductRowsProps = {
    products,
    onPatch: (index, patch) => onProductsChange(replaceAt(products, index, patch)),
    onToggleHero: (index) => onProductsChange(toggleHero(products, index)),
    onRemove: (index) => onProductsChange(products.filter((_, i) => i !== index)),
    onSearchPhoto: setSearchingIndex,
    onZoomPhoto: setZoomed,
  };

  return (
    <>
      <Box sx={{ px: 2.25, py: 2, borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}` }}>
        <TextField
          fullWidth
          label="Título del mensaje"
          helperText="Sale arriba del MMS. Por ejemplo: Ofertas de la semana."
          value={headline}
          onChange={(e) => onHeadlineChange(e.target.value)}
          size="small"
        />
      </Box>

      {wide ? <ProductsTable {...rows} /> : <ProductCards {...rows} />}

      <Typography sx={{ px: 2.25, py: 1.5, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
        El producto principal sale grande, arriba del mensaje. Si a un producto le falta la foto,
        toca su recuadro para buscarle una.
        {hasMore &&
          ' Sólo se leyó una parte del flyer: si falta algún producto, vuelve al paso 1 y elige «Leer todos los productos».'}
      </Typography>

      <StepFooter>
        <Button
          onClick={onBack}
          sx={kitButton.outline}
        >
          Atrás
        </Button>
        <Button
          onClick={() => onProductsChange([...products, blankProduct()])}
          sx={kitButton.outline}
        >
          Agregar producto
        </Button>
        <Button
          onClick={onContinue}
          sx={{ ...kitButton.primary, ...footerEndSx }}
        >
          Siguiente: recetas
        </Button>
      </StepFooter>

      <ProductSearchDialog
        open={searchingIndex !== null}
        onClose={() => setSearchingIndex(null)}
        onSelect={choosePhoto}
        initialQuery={searchingIndex !== null ? products[searchingIndex]?.name || '' : ''}
        title="Buscar la foto del producto"
      />

      {zoomed && (
        <PhotoZoomDialog
          product={zoomed}
          onClose={() => setZoomed(null)}
        />
      )}
    </>
  );
}
