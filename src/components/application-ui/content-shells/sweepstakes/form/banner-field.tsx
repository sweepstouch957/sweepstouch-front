'use client';

import { uploadCampaignImage } from '@/services/upload.service';
import { useMutation } from '@tanstack/react-query';
import { useController, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import type { SweepstakeFormValues } from './form-model';
import ImageField from './image-field';
import Question from './question';

type BannerName = 'bannerDesktop' | 'bannerMobile' | 'kioskBannerLandscape' | 'kioskBannerPortrait';

/** Un banner: se sube al elegirlo y el formulario guarda su dirección. */
export default function BannerField({
  name,
  label,
  help,
  ratio,
}: {
  name: BannerName;
  label: string;
  help: string;
  ratio: number;
}) {
  const { control } = useFormContext<SweepstakeFormValues>();
  const { field } = useController({ control, name });
  const upload = useMutation({
    mutationFn: (file: File) => uploadCampaignImage(file, 'sweepstakes'),
    onSuccess: ({ url }) => field.onChange(url),
    onError: () => toast.error('No se pudo subir la imagen. Inténtalo otra vez.'),
  });

  return (
    <Question
      label={label}
      help={help}
      optional
    >
      <ImageField
        label={label}
        image={field.value}
        ratio={ratio}
        busy={upload.isPending}
        onFile={(file) => upload.mutate(file)}
        onClear={() => field.onChange('')}
      />
    </Question>
  );
}
