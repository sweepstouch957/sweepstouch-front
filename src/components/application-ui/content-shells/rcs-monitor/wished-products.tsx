'use client';

import {
  EmptyBlock,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AnalyticsFilters } from '@/services/analytics.service';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import { Avatar, Box, Typography } from '@mui/material';
import { categoryLabel, formatNumber } from './format';
import { desiredNotBought } from './insights';
import {
  avatarSx,
  DownloadListButton,
  listRowSx,
  LoadingBlock,
  MonitorCard,
  rowMetaSx,
  rowTitleSx,
} from './monitor-ui';
import { useWishedProducts, type MonitorStore } from './use-analytics';

type Props = { store: MonitorStore; dates: AnalyticsFilters };

/** Lo que los clientes pusieron en su lista y nadie compró: ideas para la próxima oferta. */
export default function WishedProducts({ store, dates }: Props) {
  const products = useWishedProducts(store, dates);
  const wished = desiredNotBought(products.data);

  return (
    <MonitorCard
      title="Lo quisieron pero no lo compraron"
      hint="Productos que los clientes pusieron en su lista y nadie compró. Buenos candidatos para la próxima oferta."
      action={
        <DownloadListButton
          filename={`deseados_${store?.name || 'todas'}`}
          rows={wished.map((p) => ({
            producto: p.product,
            categoria: p.category,
            precio: p.price,
            veces_seleccionado: p.timesSelected ?? 0,
          }))}
        />
      }
    >
      {products.isLoading ? (
        <LoadingBlock height={140} />
      ) : wished.length === 0 ? (
        <EmptyBlock
          title="Nada pendiente"
          hint="Todo lo que los clientes pusieron en sus listas también se está comprando."
        />
      ) : (
        wished.map((product, i) => (
          <Box
            key={`${product.product}-${i}`}
            sx={listRowSx}
          >
            <Avatar
              src={product.imageUrl}
              alt=""
              variant="rounded"
              sx={avatarSx}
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
              <Typography sx={rowMetaSx}>
                {[categoryLabel(product.category), product.price].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
            <StatusPill
              label={`En ${formatNumber(product.timesSelected ?? 0)} listas`}
              tone="warning"
              dot={false}
            />
          </Box>
        ))
      )}
    </MonitorCard>
  );
}
