'use client';

import ExportButton from '@/components/application-ui/buttons/export-button';
import CampaignsGrid from '@/components/application-ui/tables/campaings/campaings';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { Box, Button, Collapse, Typography } from '@mui/material';
import { useState, type FC } from 'react';
import { kitButton, PanelCard } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import type { CampaignActions } from '../../StoreContentRouter';
import { newCampaignOptions } from './new-campaign-options';
import { useLastStoreCampaign } from './quick/use-quick-campaign';
import ManageTemplatesDialog from './templates/ManageTemplatesDialog';

interface CampaignsPanelProps {
  storeId: string;
  storeName: string;
  /** Formas de crear una campaña (las resuelve el panel: tienda activa, pestaña nueva…). */
  actions: CampaignActions;
}

const CampaignsPanel: FC<CampaignsPanelProps> = ({ storeId, actions }) => {
  // Plantillas de mensaje de la tienda: también se administran desde acá, no sólo al crear.
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  // La última campaña: es la que copia "Repetir la última" y la única fila con "Duplicar".
  const { data: last } = useLastStoreCampaign(storeId, true);

  const pick = (key: keyof CampaignActions) => {
    setNewOpen(false);
    actions[key]();
  };

  return (
    <>
      <SectionActions>
        <Button
          onClick={() => setTemplatesOpen(true)}
          sx={kitButton.outline}
        >
          Plantillas
        </Button>
        <ExportButton
          eventName="campaigns:export"
          emitOnly
          variant="outlined"
          sx={kitButton.outline}
        >
          Exportar
        </ExportButton>
        <Button
          aria-expanded={newOpen}
          onClick={() => setNewOpen((o) => !o)}
          startIcon={<AddRoundedIcon />}
          sx={kitButton.primary}
        >
          Nueva campaña
        </Button>
      </SectionActions>

      <Collapse
        in={newOpen}
        unmountOnExit
      >
        <Box
          component="section"
          aria-label="Nueva campaña"
          sx={{
            p: 2,
            borderRadius: '18px',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'primary.main',
          }}
        >
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            ¿Qué quieres mandar?
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary' }}>
            El formulario se abre en una pestaña nueva; «Repetir la última» se arma aquí mismo.
          </Typography>
          <Box
            sx={{
              mt: 1.5,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(230px, 100%), 1fr))',
              gap: 1.25,
            }}
          >
            {newCampaignOptions(last).map((o) => (
              <Button
                key={o.key}
                disabled={o.disabled}
                onClick={() => pick(o.key)}
                sx={{
                  ...kitButton.outline,
                  display: 'block',
                  textAlign: 'left',
                  whiteSpace: 'normal',
                  px: 1.75,
                  py: 1.25,
                  '&:hover': { borderColor: 'primary.main', bgcolor: 'background.paper' },
                }}
              >
                <Typography
                  component="span"
                  sx={{ display: 'block', fontSize: 14, fontWeight: 700 }}
                >
                  {o.title}
                </Typography>
                <Typography
                  component="span"
                  sx={{
                    display: 'block',
                    mt: 0.25,
                    fontSize: 12.5,
                    color: 'text.secondary',
                    lineHeight: 1.45,
                  }}
                >
                  {o.hint}
                </Typography>
              </Button>
            ))}
          </Box>
        </Box>
      </Collapse>

      <CampaignsGrid
        storeId={storeId}
        duplicableId={last?._id}
        onDuplicate={actions.quick}
      />

      <PanelCard
        aria-label="Generador de MMS"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          px: 2.25,
          py: 1.5,
        }}
      >
        <Typography sx={{ flex: '1 1 280px', minWidth: 0, fontSize: 13, color: 'text.secondary' }}>
          <Box
            component="span"
            sx={{ fontWeight: 700, color: 'text.primary' }}
          >
            ¿Buscas el generador de MMS del circular?
          </Box>{' '}
          Arma la imagen del MMS con las ofertas antes de crear la campaña.
        </Typography>
        <Button
          onClick={actions.mmsGenerator}
          sx={kitButton.outline}
        >
          Abrir el generador de MMS
        </Button>
      </PanelCard>

      <ManageTemplatesDialog
        storeId={storeId}
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
      />
    </>
  );
};

export default CampaignsPanel;
