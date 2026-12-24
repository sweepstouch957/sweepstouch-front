'use client';

import {
  EmptyBlock,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useShowMore } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type {
  AnalyticsFilters,
  CampaignAnalytics,
  ProductDetail,
} from '@/services/analytics.service';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Avatar, Box, Collapse, Typography, type Theme } from '@mui/material';
import { useState } from 'react';
import CampaignProducts from './campaign-products';
import { formatNumber, shortDay, storeNameFromSlug } from './format';
import {
  avatarSx,
  ErrorBlock,
  LoadingBlock,
  MonitorCard,
  rowMetaSx,
  rowTitleSx,
  ShowRestButton,
} from './monitor-ui';
import { useCampaignBreakdown } from './use-analytics';

/** Campañas: una fila por campaña de cada tienda; al tocarla se ven sus productos. */
export default function CampaignsTab({ filters }: { filters: AnalyticsFilters }) {
  const { campaigns, campaignProducts } = useCampaignBreakdown(filters);
  const rows = campaigns.data ?? [];
  const list = useShowMore(rows);
  const [openId, setOpenId] = useState<string | null>(null);

  const productsOf = (campaign: CampaignAnalytics): ProductDetail[] =>
    campaignProducts?.byCampaign?.[campaign.circularId]?.products ||
    campaignProducts?.byCampaign?.[campaign.storeSlug]?.products ||
    [];

  return (
    <MonitorCard
      title="Resultados por campaña"
      hint="Cada fila es una campaña de una tienda. Tócala para ver qué productos se compraron."
      badge={rows.length > 1 ? <StatusPill label={`${rows.length} campañas`} /> : undefined}
    >
      {campaigns.isLoading ? (
        <LoadingBlock height={240} />
      ) : campaigns.isError ? (
        <ErrorBlock />
      ) : rows.length === 0 ? (
        <EmptyBlock
          title="No hay campañas en este período"
          hint="Prueba con un período más largo o quita el filtro de tienda."
        />
      ) : (
        <>
          {list.visible.map((campaign) => (
            <CampaignRow
              key={campaign.circularId}
              campaign={campaign}
              open={openId === campaign.circularId}
              onToggle={() =>
                setOpenId((current) =>
                  current === campaign.circularId ? null : campaign.circularId
                )
              }
              products={productsOf(campaign)}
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

/** Qué tan bien convirtió: verde desde 60%, amarillo desde 30%, rojo por debajo. */
const rateTone = (rate: number) => (rate >= 60 ? 'success' : rate >= 30 ? 'warning' : 'error');

function CampaignRow({
  campaign,
  open,
  onToggle,
  products,
}: {
  campaign: CampaignAnalytics;
  open: boolean;
  onToggle: () => void;
  products: ProductDetail[];
}) {
  const name = storeNameFromSlug(campaign.storeSlug);
  const dates = campaign.firstScan
    ? [campaign.firstScan, campaign.lastScan].filter(Boolean).map(shortDay).join(' – ')
    : 'Sin fecha';

  return (
    <Box
      sx={{
        borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
        '&:last-child': { borderBottom: 0 },
      }}
    >
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        sx={{
          width: '100%',
          px: 2.25,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          border: 0,
          bgcolor: 'transparent',
          color: 'text.primary',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
          '&:focus-visible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: -2,
          },
        }}
      >
        <Avatar
          variant="rounded"
          sx={{ ...avatarSx, display: { xs: 'none', sm: 'flex' } }}
        >
          {name.charAt(0)}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 1,
              rowGap: 0.5,
            }}
          >
            <Typography sx={rowTitleSx}>{name}</Typography>
            <StatusPill
              label={`${campaign.conversionRate}% compró`}
              tone={rateTone(campaign.conversionRate)}
            />
            <Typography sx={rowMetaSx}>{dates}</Typography>
          </Box>
          <Typography sx={{ ...rowMetaSx, mt: 0.25 }}>
            {formatNumber(campaign.totalScans)} códigos escaneados ·{' '}
            {formatNumber(campaign.uniqueCustomers)} clientes ·{' '}
            {formatNumber(campaign.confirmedPurchases)} compras ·{' '}
            {formatNumber(campaign.totalPoints)} puntos
          </Typography>
        </Box>
        <ExpandMoreRoundedIcon
          fontSize="small"
          sx={{ color: 'text.secondary', transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </Box>
      <Collapse
        in={open}
        unmountOnExit
      >
        <CampaignProducts products={products} />
      </Collapse>
    </Box>
  );
}
