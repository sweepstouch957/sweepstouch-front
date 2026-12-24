'use client';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import MixedRcsEditor from '../MixedRcsEditor';
import type { CampaignFormInputs } from './types';
import type { MixedRcsState } from './useMixedRcs';

type StoreInfo = { name?: string; address?: string };

/**
 * RCS del piloto mixto: opcional y plegado. La campaña sale igual por SMS/MMS; con esto
 * prendido, quien tiene RCS recibe además la tarjeta con botones (el SMS queda de respaldo).
 */
export default function RcsSection({ rcs, store }: { rcs: MixedRcsState; store: StoreInfo }) {
  const { setValue } = useFormContext<CampaignFormInputs>();
  // Plegado mientras esté apagado; se abre solo al prenderlo (o al cargar una plantilla RCS).
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? rcs.active;
  const toAll = rcs.custom.audience === 'all';

  return (
    <Accordion
      variant="outlined"
      disableGutters
      expanded={open}
      onChange={(_, next) => setToggled(next)}
      sx={{ borderRadius: 2, '&:before': { display: 'none' } }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Stack
          direction="row"
          alignItems="center"
          gap={1.5}
          sx={{ width: '100%', pr: 1 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              fontWeight={800}
            >
              RCS con botones{' '}
              <Typography
                component="span"
                variant="body2"
                color="text.secondary"
              >
                · opcional
              </Typography>
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {rcs.active
                ? 'Prendido: quien tenga RCS recibe la tarjeta con botones.'
                : 'Apagado: la campaña sale sólo por SMS o MMS.'}
            </Typography>
          </Box>
          {rcs.active && (
            <Chip
              size="small"
              color="primary"
              label="Activo"
              sx={{ fontWeight: 700 }}
            />
          )}
        </Stack>
      </AccordionSummary>
      <AccordionDetails>
        <FormControlLabel
          control={
            <Switch
              checked={rcs.active}
              onChange={(e) =>
                setValue('channel', e.target.checked ? 'mixed' : 'sms', { shouldDirty: true })
              }
            />
          }
          label={
            <Typography fontWeight={700}>
              {toAll ? 'RCS para toda la base' : 'RCS para los clientes con nombre'}
            </Typography>
          }
        />
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ maxWidth: 780, mt: 0.5 }}
        >
          {toAll
            ? 'Toda la base recibe el RCS con la imagen como tarjeta grande y botones; si el teléfono no tiene RCS, le llega el SMS/MMS igual. En "Personalizar" puedes volver a sólo clientes con nombre.'
            : 'Los clientes con nombre reciben un RCS con su nombre y un botón al linktree con su sesión iniciada; el resto, el SMS o MMS normal. El costo no cambia.'}
        </Typography>

        {rcs.active && (
          <>
            <Divider sx={{ my: 3 }} />
            <RcsThumbnailField rcs={rcs} />
            <RcsEditor
              rcs={rcs}
              store={store}
            />
          </>
        )}
      </AccordionDetails>
    </Accordion>
  );
}

/** Miniatura de la card RCS. El flyer sigue intacto en el MMS; sin miniatura, la card usa el flyer. */
function RcsThumbnailField({ rcs }: { rcs: MixedRcsState }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="center"
      sx={{ mb: 2 }}
    >
      <Box
        component="img"
        src={rcs.previewImage || undefined}
        alt="Imagen de la card RCS"
        sx={{
          width: 72,
          height: 72,
          objectFit: 'cover',
          borderRadius: 1.5,
          bgcolor: 'action.hover',
        }}
      />
      <Box flex={1}>
        <Typography
          variant="body2"
          fontWeight={700}
        >
          Imagen de la card RCS
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
        >
          {rcs.rcsImage
            ? 'Miniatura propia. El MMS sigue llevando el flyer.'
            : 'Opcional. Sin miniatura la card usa la imagen de campaña (el flyer).'}
        </Typography>
      </Box>
      <Button
        component="label"
        size="small"
        variant="outlined"
        disabled={rcs.uploading}
      >
        {rcs.uploading ? 'Subiendo…' : rcs.rcsImage ? 'Cambiar' : 'Subir miniatura'}
        <input
          hidden
          type="file"
          aria-label="Subir miniatura de la card RCS"
          accept="image/*"
          onChange={rcs.pickImage}
        />
      </Button>
      {rcs.rcsImage && (
        <Button
          size="small"
          color="error"
          onClick={rcs.clearImage}
        >
          Quitar
        </Button>
      )}
    </Stack>
  );
}

/** El editor necesita el texto en vivo: lo observa acá para no repintar el acordeón al escribir. */
function RcsEditor({ rcs, store }: { rcs: MixedRcsState; store: StoreInfo }) {
  const { control } = useFormContext<CampaignFormInputs>();
  const content = useWatch({ control, name: 'content' });
  return (
    <MixedRcsEditor
      value={rcs.custom}
      onChange={rcs.setCustom}
      smsText={content || ''}
      imageSrc={rcs.previewImage}
      storeName={store.name}
      storeAddress={store.address}
      products={rcs.products}
      productsLoaded={rcs.productsLoaded}
      testPhone={rcs.testPhone}
      onSendTest={rcs.sendTest}
    />
  );
}
