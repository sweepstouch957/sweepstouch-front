'use client';

import { formatMoney } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  EmptyBlock,
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignProduct, RepositoryProduct } from '@/services/campaign-request.service';
import { alpha, Box, Button, Skeleton, TextField, Typography, type Theme } from '@mui/material';
import { useState } from 'react';
import { toCampaignProduct } from './constants';
import DialogFrame from './dialog-frame';
import { productGridSx, ProductPhoto } from './product-tile';
import { useRepositoryProducts } from './use-campaign-requests';

type Props = {
  /** Nombres de los productos que el pedido ya tiene: ésos no se pueden volver a elegir. */
  existingNames: string[];
  onAdd: (products: CampaignProduct[]) => void;
  onClose: () => void;
};

/** Un producto del catálogo: se toca para elegirlo y se vuelve a tocar para soltarlo. */
function CatalogOption({
  product,
  picked,
  alreadyAdded,
  onToggle,
}: {
  product: RepositoryProduct;
  picked: boolean;
  alreadyAdded: boolean;
  onToggle: () => void;
}) {
  const price = product.sale_price || product.regular_price;
  return (
    <Box
      component="button"
      type="button"
      disabled={alreadyAdded}
      aria-pressed={picked}
      onClick={onToggle}
      sx={{
        p: 1.25,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        minWidth: 0,
        textAlign: 'left',
        fontFamily: 'inherit',
        color: 'text.primary',
        cursor: alreadyAdded ? 'default' : 'pointer',
        opacity: alreadyAdded ? 0.55 : 1,
        borderRadius: '14px',
        border: '1px solid',
        borderColor: picked ? 'primary.main' : 'divider',
        bgcolor: picked ? (t: Theme) => alpha(t.palette.primary.main, 0.08) : 'background.paper',
        '&:hover': alreadyAdded ? undefined : { borderColor: 'primary.main' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
      }}
    >
      <ProductPhoto
        src={product.url_image}
        alt=""
      />
      <Typography sx={{ mt: 0.5, fontSize: 13, fontWeight: 700, overflowWrap: 'anywhere' }}>
        {product.desc_full_product}
      </Typography>
      {product.brand && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{product.brand}</Typography>
      )}
      {price ? <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{formatMoney(price)}</Typography> : null}
      {alreadyAdded && (
        <StatusPill
          label="Ya está en el pedido"
          dot={false}
        />
      )}
      {picked && (
        <StatusPill
          label="Elegido"
          tone="success"
        />
      )}
    </Box>
  );
}

/** Buscar productos en el catálogo general y agregarlos al pedido. */
export default function ProductSearchDialog({ existingNames, onAdd, onClose }: Props) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<RepositoryProduct[]>([]);

  const results = useRepositoryProducts(search);
  const products = results.data?.data ?? [];
  const existing = new Set(existingNames.map((name) => name.toUpperCase()));
  const searched = search.length >= 2;

  const toggle = (product: RepositoryProduct) =>
    setSelected((current) =>
      current.find((item) => item.id_product === product.id_product)
        ? current.filter((item) => item.id_product !== product.id_product)
        : [...current, product]
    );

  const add = () => {
    onAdd(selected.map(toCampaignProduct));
    onClose();
  };

  return (
    <DialogFrame
      title="Agregar productos al pedido"
      hint="Busca en el catálogo general, toca los que quieras y agrégalos."
      maxWidth="md"
      onClose={onClose}
      actions={
        <>
          <Button
            onClick={onClose}
            sx={kitButton.outline}
          >
            No agregar
          </Button>
          <Button
            onClick={add}
            disabled={selected.length === 0}
            sx={kitButton.primary}
          >
            {selected.length > 0
              ? `Agregar ${selected.length} ${selected.length === 1 ? 'producto' : 'productos'}`
              : 'Agregar'}
          </Button>
        </>
      }
    >
      <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          type="search"
          label="Buscar producto"
          placeholder="Nombre o marca: pollo, banana, Del Monte…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
          autoFocus
          InputLabelProps={{ shrink: true }}
        />

        {!searched && (
          <EmptyBlock
            title="Escribe al menos 2 letras"
            hint="Los productos aparecen aquí mientras escribes."
          />
        )}

        {searched && results.isFetching && (
          <Box
            sx={productGridSx}
            aria-busy
            aria-label="Buscando productos"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton
                key={i}
                variant="rounded"
                height={170}
              />
            ))}
          </Box>
        )}

        {searched && !results.isFetching && products.length === 0 && (
          <EmptyBlock
            title={`Ningún producto coincide con «${search}»`}
            hint="Prueba con menos letras o con la marca."
          />
        )}

        {!results.isFetching && products.length > 0 && (
          <Box sx={productGridSx}>
            {products.map((product) => (
              <CatalogOption
                key={product.id_product}
                product={product}
                picked={selected.some((item) => item.id_product === product.id_product)}
                alreadyAdded={existing.has((product.desc_full_product || '').toUpperCase())}
                onToggle={() => toggle(product)}
              />
            ))}
          </Box>
        )}
      </Box>
    </DialogFrame>
  );
}
