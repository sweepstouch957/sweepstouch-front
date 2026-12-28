'use client';

import {
  EmptyBlock,
  FilterPill,
  panelDivider,
  Segmented,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useShowMore } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { AnalyticsFilters } from '@/services/analytics.service';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import { Avatar, Box, InputBase, Typography, type Theme } from '@mui/material';
import { useMemo, useState } from 'react';
import { categoryLabel, formatNumber } from './format';
import { filterProducts, rankProducts, totalsByCategory, type RankedProduct } from './insights';
import {
  avatarSx,
  inputSx,
  listRowSx,
  LoadingBlock,
  MonitorCard,
  rowMetaSx,
  rowTitleSx,
  ShareBar,
  ShowRestButton,
} from './monitor-ui';
import { useCampaignBreakdown, useProducts, type MonitorStore } from './use-analytics';
import WishedProducts from './wished-products';

type Props = { store: MonitorStore; filters: AnalyticsFilters; dates: AnalyticsFilters };

/** Productos: qué se vende, qué ponen en sus listas y qué se quedó sin comprar. */
export default function ProductsTab({ store, filters, dates }: Props) {
  return (
    <>
      <RankingCard filters={filters} />
      <WishedProducts
        store={store}
        dates={dates}
      />
    </>
  );
}

type Source = 'purchased' | 'selected';

function RankingCard({ filters }: { filters: AnalyticsFilters }) {
  const products = useProducts(filters);
  const { campaignProducts, loadingProducts } = useCampaignBreakdown(filters);
  const [source, setSource] = useState<Source>('purchased');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  const purchased = useMemo(
    () => rankProducts(products.data?.purchased, campaignProducts?.purchased, 'timesPurchased'),
    [products.data, campaignProducts]
  );
  const selected = useMemo(
    () => rankProducts(products.data?.selected, campaignProducts?.selected, 'timesSelected'),
    [products.data, campaignProducts]
  );
  const active = source === 'purchased' ? purchased : selected;
  const categories = useMemo(() => totalsByCategory(active), [active]);
  const filtered = filterProducts(active, search, category);
  const list = useShowMore(filtered);
  const max = Math.max(...filtered.map((p) => p.quantity), 1);
  const units = active.reduce((sum, p) => sum + p.quantity, 0);
  const loading = products.isLoading || loadingProducts;
  const empty = purchased.length === 0 && selected.length === 0;

  return (
    <MonitorCard
      title="Productos más movidos"
      hint={
        loading || empty
          ? 'Lo que más compran los clientes y lo que más ponen en sus listas.'
          : `${formatNumber(units)} unidades en ${formatNumber(active.length)} productos distintos.`
      }
      action={
        <Segmented
          value={source}
          onChange={setSource}
          options={[
            { value: 'purchased', label: `Comprados (${purchased.length})` },
            { value: 'selected', label: `En listas (${selected.length})` },
          ]}
          ariaLabel="Qué productos ver"
        />
      }
    >
      {loading ? (
        <LoadingBlock height={280} />
      ) : empty ? (
        <EmptyBlock
          title="Todavía no hay productos"
          hint="Aparecen cuando las campañas tienen compras confirmadas o listas armadas."
        />
      ) : (
        <>
          <Box
            sx={{
              px: 2,
              py: 1.5,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            }}
          >
            <InputBase
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto…"
              inputProps={{ 'aria-label': 'Buscar producto' }}
              sx={{ ...inputSx, flex: '1 1 220px' }}
            />
            <Box
              role="group"
              aria-label="Filtrar por categoría"
              sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
            >
              {categories.map((item) => (
                <FilterPill
                  key={item.category}
                  label={`${categoryLabel(item.category)} (${formatNumber(item.quantity)})`}
                  active={item.category === category}
                  onClick={() => setCategory(item.category === category ? null : item.category)}
                />
              ))}
            </Box>
          </Box>

          {filtered.length === 0 && (
            <EmptyBlock
              title="Ningún producto coincide"
              hint="Prueba con otra palabra o quita la categoría elegida."
            />
          )}
          {list.visible.map((product, i) => (
            <ProductRow
              key={`${product.product}-${i}`}
              rank={i + 1}
              product={product}
              max={max}
              showOffer={source === 'purchased'}
              unit={source === 'purchased' ? 'comprados' : 'en listas'}
            />
          ))}
          <ShowRestButton
            hidden={list.hidden}
            onClick={list.showMore}
          />
        </>
      )}
    </MonitorCard>
  );
}

function ProductRow({
  rank,
  product,
  max,
  showOffer,
  unit,
}: {
  rank: number;
  product: RankedProduct;
  max: number;
  showOffer: boolean;
  unit: string;
}) {
  return (
    <Box sx={listRowSx}>
      <Typography
        sx={{
          width: 22,
          flexShrink: 0,
          fontSize: 12.5,
          fontWeight: 700,
          textAlign: 'center',
          color: rank <= 3 ? 'primary.main' : 'text.secondary',
        }}
      >
        {rank}
      </Typography>
      <Avatar
        src={product.imageUrl}
        alt=""
        variant="rounded"
        sx={{ ...avatarSx, width: 40, height: 40 }}
      >
        <Inventory2RoundedIcon sx={{ fontSize: 18 }} />
      </Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          noWrap
          sx={rowTitleSx}
        >
          {product.product}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75, mt: 0.25 }}>
          {showOffer && (
            <StatusPill
              label={product.matched ? 'En oferta' : 'Precio normal'}
              tone={product.matched ? 'success' : 'neutral'}
              dot={false}
            />
          )}
          <Typography sx={rowMetaSx}>
            {[
              categoryLabel(product.category),
              product.price,
              `${formatNumber(product.uniqueCustomers)} clientes`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Typography>
        </Box>
        <Box sx={{ mt: 0.75 }}>
          <ShareBar
            value={product.quantity}
            max={max}
          />
        </Box>
      </Box>
      <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
        <Typography sx={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          {formatNumber(product.quantity)}
        </Typography>
        <Typography sx={rowMetaSx}>{unit}</Typography>
      </Box>
    </Box>
  );
}
