'use client';

import { Box, Button, Tab, Tabs, Typography } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import MessagePreviewPanel from '../messaging/MessagePreviewPanel';
import { MixedRcsPreview } from '../MixedRcsEditor';
import type { CampaignFormInputs } from './types';
import type { MixedRcsState } from './useMixedRcs';

const tabSx = { textTransform: 'none', fontWeight: 700, minHeight: 40 } as const;

/**
 * Columna derecha: resumen (`children`) + UNA vista previa con pestañas SMS/MMS y RCS. En el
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
  const [tab, setTab] = useState<'sms' | 'rcs'>('sms');
  const [open, setOpen] = useState(false); // sólo móvil
  const showRcs = rcs.active && tab === 'rcs';

  return (
    <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
      {children}
      <Button
        fullWidth
        variant="outlined"
        onClick={() => setOpen((v) => !v)}
        sx={{ display: { lg: 'none' }, minHeight: 44, mb: open ? 2 : 0 }}
      >
        {open ? 'Ocultar vista previa' : 'Ver vista previa'}
      </Button>
      <Box sx={{ display: { xs: open ? 'block' : 'none', lg: 'block' } }}>
        {rcs.active && (
          <Tabs
            value={tab}
            onChange={(_e, v) => setTab(v)}
            variant="fullWidth"
            sx={{ mb: 1.5, minHeight: 40 }}
          >
            <Tab
              value="sms"
              label="SMS/MMS"
              sx={tabSx}
            />
            <Tab
              value="rcs"
              label="RCS"
              sx={tabSx}
            />
          </Tabs>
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
    </Box>
  );
}
