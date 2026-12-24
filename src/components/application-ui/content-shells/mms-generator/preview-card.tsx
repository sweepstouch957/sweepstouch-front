'use client';

import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  EmptyBlock,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import MmsPreviewPhone from '@/components/mms/MmsPreviewPhone';
import { Box } from '@mui/material';
import type { ComponentProps } from 'react';
import type { ExtractedProduct } from './types';

type Props = {
  /** Sin tienda elegida todavía no hay nada que mostrar. */
  storeName?: string;
  products: ExtractedProduct[];
  headline: string;
  campaignCode: string;
  validDates: string;
  theme: ComponentProps<typeof MmsPreviewPhone>['theme'];
};

/** El MMS como lo va a ver el cliente en su teléfono. Cambia mientras se edita. */
export default function PreviewCard({
  storeName,
  products,
  headline,
  campaignCode,
  validDates,
  theme,
}: Props) {
  return (
    <PanelCard aria-label="Vista previa del MMS">
      <CardHead
        title="Así se ve en el teléfono"
        hint="Cambia mientras editas. El mensaje les llega a los clientes en inglés."
      />
      {storeName ? (
        <Box sx={{ px: 2, py: 2.5 }}>
          <MmsPreviewPhone
            products={products}
            headline={headline}
            campaignCode={campaignCode || 'PREVIEW'}
            storeName={storeName}
            validDates={validDates || 'This Week Only'}
            theme={theme}
          />
        </Box>
      ) : (
        <EmptyBlock
          title="Aquí verás el mensaje"
          hint="Elige una tienda y sube su flyer para ver cómo queda."
        />
      )}
    </PanelCard>
  );
}
