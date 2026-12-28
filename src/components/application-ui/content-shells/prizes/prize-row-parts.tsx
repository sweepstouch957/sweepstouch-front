'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { formatMoney } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import type { Prize } from '@/services/sweepstakes.service';
import CardGiftcardRoundedIcon from '@mui/icons-material/CardGiftcardRounded';
import { Box, Button, Typography } from '@mui/material';

/** Lo que reciben la tabla y las tarjetas: los mismos premios, dibujados distinto. */
export type PrizeRowsProps = {
  prizes: Prize[];
  onPreview: (prize: Prize) => void;
  onDelete: (prize: Prize) => void;
};

type PrizeProp = { prize: Prize };

export const prizeKey = (prize: Prize) => prize._id || prize.name;

const thumbSx = {
  width: 56,
  height: 56,
  p: 0,
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
} as const;

/** Foto del premio. Al tocarla se abre en grande; sin foto, un regalo. */
export function PrizeThumb({ prize, onPreview }: PrizeProp & Pick<PrizeRowsProps, 'onPreview'>) {
  if (!prize.image) {
    return (
      <Box
        sx={{ ...thumbSx, color: 'text.disabled' }}
        title="Sin foto"
      >
        <CardGiftcardRoundedIcon fontSize="small" />
      </Box>
    );
  }
  return (
    <Box
      component="button"
      type="button"
      onClick={() => onPreview(prize)}
      aria-label={`Ver la foto de «${prize.name}» en grande`}
      title="Ver en grande"
      sx={{
        ...thumbSx,
        cursor: 'zoom-in',
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Box
        component="img"
        src={prize.image}
        alt=""
        loading="lazy"
        sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
    </Box>
  );
}

export function PrizeName({ prize }: PrizeProp) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
        {prize.name}
      </Typography>
      {prize.description && (
        <Typography
          title={prize.description}
          sx={{
            fontSize: 12.5,
            color: 'text.secondary',
            lineHeight: 1.45,
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {prize.description}
        </Typography>
      )}
    </Box>
  );
}

export const prizeValue = (prize: Prize) =>
  typeof prize.value === 'number' ? formatMoney(prize.value) : 'Sin valor';

export function DeletePrizeButton({ prize, onDelete }: PrizeProp & Pick<PrizeRowsProps, 'onDelete'>) {
  return (
    <Button
      color="inherit"
      onClick={() => onDelete(prize)}
      aria-label={`Eliminar «${prize.name}»`}
      sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
    >
      Eliminar
    </Button>
  );
}
