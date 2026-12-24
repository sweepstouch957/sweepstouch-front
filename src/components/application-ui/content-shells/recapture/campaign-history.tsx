'use client';

import {
  EmptyBlock,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { formatMoment } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import type { RecaptureCampaign, RecaptureNeighbor } from '@/services/recapture.service';
import { Box, Typography, type Theme } from '@mui/material';
import { CAMPAIGN_STATUS, num, numbersOf } from './recapture-model';

type Props = {
  campaigns: RecaptureCampaign[];
  /** Para decir a qué tienda invitó cada campaña. */
  nearby: RecaptureNeighbor[];
};

/** Las invitaciones que ya se le agendaron a los números de la tienda inactiva. */
export default function CampaignHistory({ campaigns, nearby }: Props) {
  if (campaigns.length === 0) {
    return (
      <EmptyBlock
        title="Todavía no se le ha invitado a nadie"
        hint="En «Tiendas cercanas» elige una tienda activa y prepara la invitación."
      />
    );
  }

  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {campaigns.map((campaign) => {
        const target = nearby.find((neighbor) => neighbor.id === campaign.targetStoreId);
        return (
          <Box
            component="li"
            key={campaign.id}
            sx={{
              px: 2.25,
              py: 1.5,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
              '&:last-of-type': { borderBottom: 0 },
            }}
          >
            <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
              <Typography sx={{ fontSize: 13.5, fontWeight: 700, overflowWrap: 'anywhere' }}>
                {target ? `Invitación a ${target.name}` : campaign.title}
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                {formatMoment(new Date(campaign.startDate).getTime())} · para{' '}
                {numbersOf(campaign.audience)}
                {campaign.sent ? ` · ${num(campaign.sent)} enviados` : ''}
              </Typography>
            </Box>
            <StatusPill {...CAMPAIGN_STATUS[campaign.status]} />
          </Box>
        );
      })}
    </Box>
  );
}
