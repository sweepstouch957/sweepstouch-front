'use client';

import type { Circular } from '@/services/circular';
import { Box, Typography } from '@mui/material';
import { memo } from 'react';
import { isFlyer } from '../domain/circulars';
import { productCount } from '../hooks';
import { circularLabel, fmtDate } from '../shared';

/** Una columna del comparativo: qué manda ese día, fechas, productos y tipo. */
function CompareColumn({
  circular: c,
  tag,
  storeSlug,
  storeName,
}: {
  circular: Circular | null;
  tag: string;
  storeSlug: string;
  storeName?: string;
}) {
  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        px: 1.75,
        py: 1.5,
        borderRadius: '14px',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: 'text.secondary' }}>
        {tag}
      </Typography>
      <Typography
        noWrap
        sx={{ fontSize: 14, fontWeight: 700 }}
      >
        {c ? circularLabel(c, storeSlug, storeName) : 'Nada hoy'}
      </Typography>
      {c && (
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          {fmtDate(c.startDate)} → {fmtDate(c.endDate)} · {productCount(c)} productos ·{' '}
          {isFlyer(c) ? 'flyer de campaña' : 'circular semanal'}
        </Typography>
      )}
    </Box>
  );
}

export default memo(CompareColumn);
