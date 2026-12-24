'use client';

import { panelDivider } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography, type Theme } from '@mui/material';
import {
  AdActions,
  AdPills,
  AdStore,
  AdThumb,
  adTitle,
  type AdRowsProps,
} from './ad-row-parts';
import { promoDateRange } from './constants';
import { adOrigin } from './store-ad-row';

const lineSx = { fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' } as const;

/** La lista en el teléfono: una tarjeta por anuncio, sin tabla que arrastrar de lado. */
export function AdCards({ promos, onEdit, onDelete, onPreview }: AdRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {promos.map((promo) => (
        <Box
          component="li"
          key={promo._id}
          sx={{
            px: 2,
            py: 1.75,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.75,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <AdThumb
              promo={promo}
              onPreview={onPreview}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography
                component="h3"
                sx={{ m: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}
              >
                {adTitle(promo)}
              </Typography>
              <Typography sx={lineSx}>{adOrigin(promo)}</Typography>
            </Box>
          </Box>

          <Typography sx={lineSx}>
            Tienda: <AdStore promo={promo} />
          </Typography>
          <Typography sx={lineSx}>{promoDateRange(promo.startDate, promo.endDate)}</Typography>

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <AdPills promo={promo} />
            <AdActions
              promo={promo}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
