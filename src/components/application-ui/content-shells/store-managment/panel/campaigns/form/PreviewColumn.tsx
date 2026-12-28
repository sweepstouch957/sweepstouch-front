'use client';

import { Box, Button, Typography } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { kitButton, Segmented } from '../../../panel-kit';
import MessagePreviewPanel from '../messaging/MessagePreviewPanel';
import { MixedRcsPreview } from '../MixedRcsEditor';
import type { CampaignFormInputs } from './types';
import type { MixedRcsState } from './useMixedRcs';

type PreviewTab = 'sms' | 'rcs';

const PREVIEW_TABS: { value: PreviewTab; label: string }[] = [
  { value: 'sms', label: 'SMS/MMS' },
  { value: 'rcs', label: 'RCS' },
];

/**
 * Columna derecha: primero UNA vista previa con pestañas SMS/MMS y RCS (se ve mientras se
 * escribe, sin bajar) y debajo el resumen (`children`). En el
 * teléfono la vista previa se despliega con un botón para no comerse la pantalla.
 */
export default function PreviewColumn({
  storeId,
  savedImage,
  rcs,
  store,
  children,
}: {
  storeId?: string;
  savedImage?: string;
  rcs: MixedRcsState;
  store: { name?: string; address?: string };
  children: ReactNode;
}) {
  const { control } = useFormContext<CampaignFormInputs>();
  const [content, image] = useWatch({ control, name: ['content', 'image'] });
  const [tab, setTab] = useState<PreviewTab>('sms');
  const [open, setOpen] = useState(false); // sólo móvil
  const showRcs = rcs.active && tab === 'rcs';

  return (
    <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
      <Button
        fullWidth
        onClick={() => setOpen((v) => !v)}
        sx={{ ...kitButton.outline, display: { lg: 'none' }, mb: open ? 2 : 0 }}
      >
        {open ? 'Ocultar vista previa' : 'Ver vista previa'}
      </Button>
      <Box sx={{ display: { xs: open ? 'block' : 'none', lg: 'block' } }}>
        {rcs.active && (
          <Box sx={{ mb: 1.5 }}>
            <Segmented<PreviewTab>
              ariaLabel="Vista previa por canal"
              value={tab}
              onChange={setTab}
              options={PREVIEW_TABS}
            />
          </Box>
        )}
        {showRcs ? (
          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{ mb: 0.75 }}
            >
              Lo que ve un cliente con RCS (ejemplo: Maria)
            </Typography>
            {/* Fondo blanco como Mensajes: las burbujas son grises y sobre gris no se veían. */}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 4,
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <MixedRcsPreview
                value={rcs.custom}
                smsText={content || ''}
                imageSrc={rcs.previewImage}
                storeName={store.name}
                storeAddress={store.address}
                products={rcs.products}
              />
            </Box>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{ mt: 1 }}
            >
              Si el teléfono no tiene RCS, le llega el SMS/MMS de la otra pestaña.
            </Typography>
          </Box>
        ) : (
          <MessagePreviewPanel
            storeId={storeId}
            content={content || ''}
            image={(image as any)?.[0] || savedImage}
          />
        )}
      </Box>
      <Box sx={{ mt: 2 }}>{children}</Box>
    </Box>
  );
}
