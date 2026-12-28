'use client';

import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Customer } from '@/services/customerService';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import ListLinks from './list-links';
import { numbersLabel, recipientLabel, type MmsSend } from './shared';

type Props = {
  mmsSend: MmsSend;
  selected: Customer[];
  /** A cuántos números sí salió. */
  sentCount: number;
};

/** Último paso de la prueba: a quién le salió y los links para revisarla. */
export default function SentStep({ mmsSend, selected, sentCount }: Props) {
  const list = mmsSend.listResult;
  if (!list) return null;

  return (
    <Stack
      alignItems="center"
      gap={2}
      sx={{ py: 1 }}
    >
      <CheckCircleRoundedIcon sx={{ fontSize: 44, color: 'success.main' }} />
      <Box sx={{ textAlign: 'center' }}>
        <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
          Se envió a <strong>{numbersLabel(sentCount)}</strong>: cada uno con su lista y su link.
        </Typography>
        <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 0.5 }}>
          {selected.map((customer) => (
            <Chip
              key={customer.phoneNumber}
              size="small"
              label={recipientLabel(customer)}
            />
          ))}
        </Box>
      </Box>

      {mmsSend.error && (
        <Alert
          severity="warning"
          sx={{ ...alertSx, width: '100%' }}
        >
          {mmsSend.error}
        </Alert>
      )}

      <Box sx={{ width: '100%' }}>
        <ListLinks list={list} />
      </Box>

      <Button
        onClick={() => window.open(list.shortLink || list.link, '_blank')}
        sx={kitButton.outline}
      >
        Abrir el link del mensaje
      </Button>
    </Stack>
  );
}
