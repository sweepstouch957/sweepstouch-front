'use client';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import ProductListField from '../ProductListField';
import type { CampaignFormInputs } from './types';

/** Lo que se usa de vez en cuando: plegado para no estorbar el flujo de todos los días. */
export default function ExtrasSection({
  storeSlug,
  defaultExpanded,
}: {
  storeSlug?: string;
  defaultExpanded: boolean;
}) {
  const { control, register } = useFormContext<CampaignFormInputs>();
  const { ref: noteRef, ...note } = register('description');
  return (
    <Accordion
      variant="outlined"
      disableGutters
      defaultExpanded={defaultExpanded}
      sx={{ borderRadius: 2, '&:before': { display: 'none' } }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Stack>
          <Typography
            variant="subtitle2"
            fontWeight={800}
          >
            Más opciones
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Lista de productos en texto y nota interna.
          </Typography>
        </Stack>
      </AccordionSummary>
      <AccordionDetails>
        <Stack gap={3}>
          <div>
            <Typography
              variant="subtitle2"
              fontWeight={700}
            >
              Lista de productos
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 1.5 }}
            >
              Pega la lista que manda la tienda (marca, nombre, tamaño, precio, REG., AT THE
              COUNTER). Si la pegas, manda sobre lo que lea la IA del arte: el arte sólo aporta las
              fotos.
            </Typography>
            <Controller
              name="productList"
              control={control}
              render={({ field }) => (
                <ProductListField
                  value={field.value || ''}
                  onChange={field.onChange}
                  storeSlug={storeSlug}
                />
              )}
            />
          </div>
          <TextField
            {...note}
            inputRef={noteRef}
            label="Nota interna"
            placeholder="No se envía al cliente"
            fullWidth
            multiline
            rows={2}
            InputLabelProps={{ shrink: true }}
          />
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
