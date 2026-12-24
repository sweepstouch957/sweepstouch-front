'use client';

import type { Campaing } from '@/models/campaing';
import type { RcsCampaignSummary } from '@/services/campaing.service';
import { Box, Skeleton, Typography } from '@mui/material';
import { memo } from 'react';
import { platformLabel } from './campaign-constants';
import {
  CampaignActions,
  CampaignStatusPill,
  saleLabel,
  StoreLink,
  titleOf,
  TypeTag,
  type CampaignRowHandlers,
} from './CampaignRowParts';
import { rowNumbers } from './StoreCampaignsTable';

interface CampaignCardProps extends CampaignRowHandlers {
  campaign: Campaing;
  /** Dentro de una tienda todas las campañas son de ella: el nombre sobra. */
  showStore: boolean;
  /** Resumen RCS de la campaña, si salió con tarjetas. */
  rcs?: RcsCampaignSummary;
}

const cardSx = {
  px: 2,
  py: 1.75,
  display: 'grid',
  columnGap: 3,
  rowGap: 0.75,
  // En el teléfono todo va en una columna; con más ancho los números pasan a la derecha.
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) auto' },
  gridTemplateAreas: {
    xs: '"head" "meta" "numbers" "actions"',
    sm: '"head numbers" "meta numbers" "actions numbers"',
  },
} as const;

const lineSx = { fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="dt"
        sx={{ fontSize: 12, color: 'text.secondary' }}
      >
        {label}
      </Typography>
      <Box
        component="dd"
        sx={{ m: 0, fontSize: 13.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
        {hint && (
          <Box sx={{ fontSize: 12, fontWeight: 400, color: 'text.secondary' }}>{hint}</Box>
        )}
      </Box>
    </Box>
  );
}

/** Una campaña en el teléfono: tienda, título y estado, cuándo sale, sus tres números y qué hacer. */
function CampaignCard({ campaign, showStore, rcs, onStats, onEdit, onDelete }: CampaignCardProps) {
  const numbers = rowNumbers(campaign);
  const provider = platformLabel(campaign.platform);

  return (
    <Box
      component="article"
      sx={cardSx}
    >
      <Box sx={{ gridArea: 'head', display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 1 }}>
        {showStore && (
          <Box sx={{ flex: '1 1 100%', minWidth: 0 }}>
            <StoreLink campaign={campaign} />
          </Box>
        )}
        <Typography
          component="h3"
          sx={{
            m: 0,
            flex: 1,
            minWidth: 0,
            fontSize: 14,
            fontWeight: 700,
            overflowWrap: 'anywhere',
            color: campaign.title ? 'text.primary' : 'text.disabled',
          }}
        >
          {titleOf(campaign)}
        </Typography>
        <CampaignStatusPill status={campaign.status} />
      </Box>

      <Box sx={{ gridArea: 'meta', display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0 }}>
        <Typography sx={lineSx}>Sale: {saleLabel(campaign.startDate)}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
          <TypeTag
            campaign={campaign}
            rcs={rcs}
          />
          {provider && <Typography sx={lineSx}>Proveedor: {provider}</Typography>}
        </Box>
      </Box>

      <Box
        component="dl"
        sx={{
          gridArea: 'numbers',
          m: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          columnGap: { xs: 1.5, sm: 3 },
          alignSelf: 'start',
        }}
      >
        <Metric
          label="Audiencia"
          value={numbers.audience}
        />
        <Metric
          label="Entrega"
          value={numbers.rate}
        />
        <Metric
          label="Costo"
          value={numbers.cost}
          hint={numbers.costHint}
        />
      </Box>

      {/* -8px: el texto del primer botón queda alineado con el resto de la tarjeta. */}
      <Box sx={{ gridArea: 'actions', ml: -1 }}>
        <CampaignActions
          campaign={campaign}
          onStats={onStats}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </Box>
    </Box>
  );
}

export default memo(CampaignCard);

export function SkeletonCampaignCard() {
  return (
    <Box sx={{ px: 2, py: 1.75 }}>
      <Skeleton
        variant="text"
        width="60%"
        height={22}
      />
      <Skeleton
        variant="text"
        width="40%"
      />
      <Skeleton
        variant="rounded"
        height={40}
        sx={{ mt: 1 }}
      />
    </Box>
  );
}
