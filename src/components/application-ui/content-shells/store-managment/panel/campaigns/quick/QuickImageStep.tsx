'use client';

import { Alert, Box, Typography } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import CampaignArtDropzone from '../CampaignArtDropzone';
import type { QuickCampaignValues } from './quick-campaign-domain';

/** Paso 2: arte nuevo o el de la última campaña. */
export default function QuickImageStep({ lastImage }: { lastImage?: string }) {
  const { control } = useFormContext<QuickCampaignValues>();

  return (
    <>
      <Box>
        <Typography
          variant="subtitle2"
          fontWeight={700}
          mb={0.5}
        >
          Imagen de campaña
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Arrastra una nueva o deja la de la última campaña.
        </Typography>
      </Box>
      <Controller
        name="image"
        control={control}
        render={({ field }) => (
          <>
            {lastImage && !field.value && (
              <Alert
                severity="info"
                sx={{ borderRadius: 2, py: 0.5 }}
              >
                Se usará la imagen de la última campaña.
              </Alert>
            )}
            <CampaignArtDropzone
              file={field.value}
              initialUrl={lastImage}
              allowRemoveInitial={false}
              onChange={field.onChange}
              onError={(message) => toast.error(message)}
            />
          </>
        )}
      />
    </>
  );
}
