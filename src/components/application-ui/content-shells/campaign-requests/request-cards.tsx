'use client';

import {
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography, type Theme } from '@mui/material';
import { campaignDates, daysLabel, requestTitle, statusMeta, storeLabel } from './constants';
import {
  DesignPreview,
  OpenRequestLink,
  softLineSx,
  type RequestRowsProps,
} from './request-row-parts';

/** "3 productos" · "1 producto" · "Sin productos". */
const productsCount = (count: number) => {
  if (!count) return 'Sin productos';
  return `${count} ${count === 1 ? 'producto' : 'productos'}`;
};

/** La lista en el teléfono: una tarjeta por solicitud, sin tabla que arrastrar de lado. */
export default function RequestCards({ requests, onOpen }: RequestRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {requests.map((request) => {
        const status = statusMeta(request.status);
        return (
          <Box
            component="li"
            key={request._id}
            onClick={() => onOpen(request)}
            sx={{
              px: 2,
              py: 1.75,
              display: 'flex',
              flexDirection: 'column',
              gap: 0.5,
              cursor: 'pointer',
              borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
              '&:last-of-type': { borderBottom: 0 },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Typography
                component="h3"
                sx={{ m: 0, flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}
              >
                {storeLabel(request)}
              </Typography>
              <StatusPill
                label={status.label}
                tone={status.tone}
              />
            </Box>

            <Typography sx={{ fontSize: 13.5, overflowWrap: 'anywhere' }}>{requestTitle(request)}</Typography>
            <Typography sx={softLineSx}>
              {[campaignDates(request) || 'Sin fechas todavía', daysLabel(request.durationDays)]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
            <Typography sx={softLineSx}>{productsCount(request.products?.length ?? 0)}</Typography>
            {request.specialNotes && (
              <Typography sx={{ ...softLineSx, color: 'text.primary' }}>
                Nota: {request.specialNotes}
              </Typography>
            )}

            <Box
              sx={{
                mt: 0.75,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 1,
              }}
            >
              <DesignPreview request={request} />
              <OpenRequestLink request={request} />
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
