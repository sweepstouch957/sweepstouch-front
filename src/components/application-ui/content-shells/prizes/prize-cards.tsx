'use client';

import { panelDivider } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Typography, type Theme } from '@mui/material';
import {
  DeletePrizeButton,
  prizeKey,
  PrizeName,
  PrizeThumb,
  prizeValue,
  type PrizeRowsProps,
} from './prize-row-parts';

/** La lista en el teléfono: foto, nombre y valor, sin tabla que arrastrar de lado. */
export default function PrizeCards({ prizes, onPreview, onDelete }: PrizeRowsProps) {
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {prizes.map((prize) => (
        <Box
          component="li"
          key={prizeKey(prize)}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.5,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
            '&:last-of-type': { borderBottom: 0 },
          }}
        >
          <PrizeThumb
            prize={prize}
            onPreview={onPreview}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <PrizeName prize={prize} />
            <Box sx={{ mt: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{prizeValue(prize)}</Typography>
              <DeletePrizeButton
                prize={prize}
                onDelete={onDelete}
              />
            </Box>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
