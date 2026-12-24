'use client';

import { Chip } from '@mui/material';
import { useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import CampaignArtDropzone from '../CampaignArtDropzone';
import type { useCampaignArtUpload } from '../useCampaignArtUpload';
import FormSection from './FormSection';
import type { CampaignFormInputs } from './types';

/** Paso 2: el arte. Con imagen la campaña sale como MMS; sin ella, como SMS de texto. */
export default function ImageSection({
  art,
  savedImage,
  campaignType,
}: {
  /** Subida y compresión del arte al elegirlo (el resumen se ve antes de crear). */
  art: ReturnType<typeof useCampaignArtUpload>;
  savedImage?: string;
  campaignType: string;
}) {
  const { control, setValue } = useFormContext<CampaignFormInputs>();
  const file: unknown = (useWatch({ control, name: 'image' }) as any)?.[0];

  const pick = (next: File | null) => {
    void art.start(next);
    if (!next) {
      setValue('image', undefined);
      setValue('imageRemoved', true);
      return;
    }
    const dt = new DataTransfer();
    dt.items.add(next);
    setValue('image', dt.files as any, { shouldValidate: true });
    setValue('imageRemoved', false);
  };

  return (
    <FormSection
      step={2}
      title="Imagen (opcional)"
      hint="Viaja en el MMS y de ella salen los productos y el banner de la lista. Sin imagen sale como SMS."
      action={
        <Chip
          size="small"
          label={campaignType}
          sx={{ fontWeight: 800, bgcolor: 'text.primary', color: 'background.paper' }}
        />
      }
    >
      <CampaignArtDropzone
        file={file instanceof File ? file : null}
        initialUrl={savedImage}
        onError={(message) => toast.error(message)}
        upload={art.state}
        onRetry={art.retry}
        onChange={pick}
      />
    </FormSection>
  );
}
