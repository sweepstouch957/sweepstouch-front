'use client';

import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { alpha, Box, Button, Typography } from '@mui/material';
import { useState } from 'react';
import { rcsTemplateUrl } from 'src/utils/sweepstouch-urls';

/** El link que se pega en el mensaje de la campaña para que cada cliente abra su página. */
export default function CampaignLinkCard({
  storeSlug,
  circularId,
}: {
  storeSlug: string;
  circularId: string;
}) {
  const [copied, setCopied] = useState(false);
  const link = storeSlug ? rcsTemplateUrl(storeSlug, circularId) : rcsTemplateUrl();

  const copy = () =>
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });

  return (
    <PanelCard aria-label="Link para la campaña">
      <CardHead
        title="Link para la campaña"
        hint="Pégalo en el mensaje de la campaña. La parte {customerId} se cambia sola por cada cliente al enviar."
        action={
          <Button
            onClick={copy}
            sx={kitButton.outline}
          >
            {copied ? 'Link copiado' : 'Copiar link'}
          </Button>
        }
      />
      <Box sx={{ px: 2.25, py: 1.75 }}>
        <Typography
          sx={{
            px: 1.5,
            py: 1.25,
            borderRadius: '10px',
            bgcolor: (t) => alpha(t.palette.text.primary, 0.04),
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 12,
            wordBreak: 'break-all',
          }}
        >
          {link}
        </Typography>
      </Box>
    </PanelCard>
  );
}
