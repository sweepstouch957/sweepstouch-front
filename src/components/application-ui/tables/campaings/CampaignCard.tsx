'use client';

import type { Campaing } from '@/models/campaing';
import type { RcsCampaignSummary } from '@/services/campaing.service';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import { Box, Button, IconButton, LinearProgress, Skeleton, Typography } from '@mui/material';
import { memo } from 'react';
import { kitButton } from '../../content-shells/store-managment/panel-kit';
import { deliveryPctOf, platformLabel } from './campaign-constants';
import {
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
  minWidth: 0,
  p: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
  borderRadius: '16px',
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
} as const;

const lineSx = { fontSize: 13, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

/** 44px: el mínimo cómodo para el dedo. */
const touchSx = { ...kitButton.outline, minHeight: 44 } as const;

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
        sx={{
          m: 0,
          fontSize: 15,
          fontWeight: 700,
          lineHeight: 1.35,
          fontVariantNumeric: 'tabular-nums',
          overflowWrap: 'anywhere',
        }}
      >
        {value}
        {hint && (
          <Box sx={{ fontSize: 11.5, fontWeight: 400, color: 'text.secondary' }}>{hint}</Box>
        )}
      </Box>
    </Box>
  );
}

/**
 * Una campaña en el teléfono: tienda, título y estado, cuándo sale, sus tres números
 * con la barra de entrega y los botones con palabras, del tamaño del dedo.
 */
function CampaignCard({ campaign, showStore, rcs, onStats, onEdit, onDelete }: CampaignCardProps) {
  const numbers = rowNumbers(campaign);
  const provider = platformLabel(campaign.platform);
  const title = titleOf(campaign);
  const sent = campaign.status === 'completed';
  const see = sent ? 'Ver resultados' : 'Ver detalle';
  const hasRate = numbers.rate.endsWith('%');

  return (
    <Box
      component="article"
      sx={cardSx}
    >
      {/* La tienda va sola en su renglón: la sucursal está al final del nombre y se cortaba. */}
      {showStore && <StoreLink campaign={campaign} />}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Typography
            component="h3"
            sx={{
              m: 0,
              flex: 1,
              minWidth: 0,
              fontSize: 15,
              fontWeight: showStore ? 600 : 700,
              lineHeight: 1.35,
              overflowWrap: 'anywhere',
              color: campaign.title ? 'text.primary' : 'text.disabled',
            }}
          >
            {title}
          </Typography>
          <Box sx={{ flexShrink: 0 }}>
            <CampaignStatusPill status={campaign.status} />
          </Box>
        </Box>
        <Typography sx={lineSx}>Sale: {saleLabel(campaign.startDate)}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
          <TypeTag
            campaign={campaign}
            rcs={rcs}
          />
          {provider && <Typography sx={lineSx}>Proveedor: {provider}</Typography>}
        </Box>
      </Box>

      {/* mt auto: en dos columnas los números y botones quedan a la misma altura. */}
      <Box sx={{ mt: 'auto', px: 1.5, py: 1.25, borderRadius: '12px', bgcolor: 'action.hover' }}>
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, auto))',
            justifyContent: 'space-between',
            columnGap: 1.5,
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
        {hasRate && (
          <LinearProgress
            aria-hidden
            variant="determinate"
            value={Math.min(100, deliveryPctOf(campaign))}
            sx={{ mt: 1, height: 5, borderRadius: 3 }}
          />
        )}
      </Box>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          aria-label={`${see} de ${title}`}
          onClick={() => onStats(campaign._id)}
          sx={{ ...touchSx, flex: 1, color: 'primary.main' }}
        >
          {see}
        </Button>
        {!sent && (
          <Button
            aria-label={`Editar ${title}`}
            onClick={() => onEdit(campaign._id)}
            sx={{ ...touchSx, flex: 1 }}
          >
            Editar
          </Button>
        )}
        {campaign.status === 'scheduled' && (
          <IconButton
            aria-label={`Eliminar ${title}`}
            onClick={() => onDelete(campaign)}
            sx={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: '12px',
              border: '1px solid',
              borderColor: 'divider',
              color: 'error.main',
            }}
          >
            <DeleteOutlineRounded sx={{ fontSize: 20 }} />
          </IconButton>
        )}
      </Box>
    </Box>
  );
}

export default memo(CampaignCard);

export function SkeletonCampaignCard() {
  return (
    <Box sx={cardSx}>
      <Skeleton
        variant="text"
        width="60%"
        height={26}
      />
      <Skeleton
        variant="text"
        width="40%"
      />
      <Skeleton
        variant="rounded"
        height={60}
      />
      <Skeleton
        variant="rounded"
        height={44}
      />
    </Box>
  );
}
