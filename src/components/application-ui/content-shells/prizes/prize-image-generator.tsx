'use client';

import {
  Fold,
  noteSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { downloadImageWithDerivedExtension } from '@/services/download.service';
import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import ImageDialog from './image-dialog';
import type { PrizeFormValues } from './prize-form';
import { DEFAULT_COLORS, type PrizeColors } from './prize-image-prompt';
import { usePrizeImage } from './use-prize-image';

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <Box
      component="label"
      sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 13, cursor: 'pointer' }}
    >
      <Box
        component="input"
        type="color"
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        sx={{
          width: 44,
          height: 36,
          p: 0.5,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '10px',
          bgcolor: 'background.paper',
          cursor: 'pointer',
        }}
      />
      {label}
    </Box>
  );
}

/** Ayuda para quien no tiene foto: la crea con lo escrito en el formulario. */
export default function PrizeImageGenerator({ getValues }: { getValues: () => PrizeFormValues }) {
  const [colors, setColors] = useState<PrizeColors>(DEFAULT_COLORS);
  const [zoomed, setZoomed] = useState(false);
  const { imageUrl, generating, generate } = usePrizeImage();

  return (
    <PanelCard aria-label="Crear una foto">
      <Fold
        title="¿No tienes foto? Crea una"
        hint="La computadora la dibuja con el nombre y la descripción que escribiste."
      >
        <Stack
          gap={1.75}
          sx={{ px: 2.25, pb: 2.25 }}
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <ColorField
              label="Color principal"
              value={colors.main}
              onChange={(main) => setColors({ ...colors, main })}
            />
            <ColorField
              label="Segundo color"
              value={colors.secondary}
              onChange={(secondary) => setColors({ ...colors, secondary })}
            />
          </Box>

          <Button
            onClick={() => void generate(getValues(), colors)}
            disabled={generating}
            startIcon={generating ? <CircularProgress size={16} /> : undefined}
            sx={{ ...kitButton.outline, alignSelf: 'flex-start' }}
          >
            {generating ? 'Creando la imagen…' : imageUrl ? 'Crear otra imagen' : 'Crear imagen'}
          </Button>

          {imageUrl && (
            <>
              <Box
                component="img"
                src={imageUrl}
                alt="Imagen creada para el premio"
                sx={{
                  width: '100%',
                  height: 200,
                  objectFit: 'contain',
                  borderRadius: '12px',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Button
                  onClick={() => setZoomed(true)}
                  sx={kitButton.outline}
                >
                  Ver en grande
                </Button>
                <Button
                  onClick={() => void downloadImageWithDerivedExtension(imageUrl, 'prize-image')}
                  sx={kitButton.outline}
                >
                  Descargar imagen
                </Button>
              </Box>
            </>
          )}

          <Typography sx={noteSx}>
            Esta imagen no se pone sola en el premio: descárgala y después súbela con «Elegir foto».
          </Typography>
        </Stack>
      </Fold>

      {zoomed && (
        <ImageDialog
          title="Imagen creada para el premio"
          src={imageUrl}
          onClose={() => setZoomed(false)}
        />
      )}
    </PanelCard>
  );
}
