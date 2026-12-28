'use client';

import type { Prize } from '@/services/sweepstakes.service';
import { Box, Typography } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { QuillEditor } from 'src/components/base/styles/quill-editor';
import 'react-quill/dist/quill.snow.css';
import { Fold } from '../../store-managment/panel/billing/billing-ui';
import AiImage from './ai-image';
import BannerField from './banner-field';
import ColorField from './color-field';
import { DEFAULT_MAIN_COLOR, DEFAULT_SECONDARY_COLOR, type SweepstakeFormValues } from './form-model';
import ImageField from './image-field';
import Question, { TwoColumns } from './question';
import { fitImage } from './shrink-image';

const RULES_TOOLBAR = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ color: [] }, { background: [] }],
    [{ align: [] }],
    ['link', 'clean'],
  ],
};

const foldSx = { border: '1px solid', borderColor: 'divider', borderRadius: '12px', overflow: 'hidden' } as const;
const foldBodySx = { px: 2.25, pb: 2.25, display: 'grid', gap: 2.5 } as const;

/** Paso 4: imagen del mensaje, colores, y lo que casi nunca se toca, plegado. */
export default function StepImages({ prizes }: { prizes: Prize[] }) {
  const { control, watch, setValue } = useFormContext<SweepstakeFormValues>();

  const setImage = async (file: File) => {
    try {
      setValue('image', await fitImage(file), { shouldDirty: true });
    } catch {
      toast.error('No se pudo usar esa imagen. Prueba con otra de menos de 500 KB.');
    }
  };

  return (
    <>
      <Question
        label="Imagen principal"
        help="Es la que recibe el cliente en su teléfono. Si pesa más de 500 KB la achicamos sola para que llegue bien."
      >
        <ImageField
          label="Imagen principal"
          image={watch('image')}
          ratio={671 / 602}
          onFile={(file) => void setImage(file)}
          onClear={() => setValue('image', '', { shouldDirty: true })}
        />
      </Question>

      <TwoColumns>
        <ColorField
          name="mainColor"
          label="Color principal"
          help="El de los títulos y botones de la página del sorteo."
          fallback={DEFAULT_MAIN_COLOR}
        />
        <ColorField
          name="secondaryColor"
          label="Color de apoyo"
          help="Acompaña al principal."
          fallback={DEFAULT_SECONDARY_COLOR}
        />
      </TwoColumns>

      <AiImage
        prizes={prizes}
        onUse={(file) => void setImage(file)}
      />

      <Box sx={foldSx}>
        <Fold
          title="Banners de la página web"
          hint="La imagen grande de arriba cuando el cliente entra al sorteo desde internet."
        >
          <Box sx={foldBodySx}>
            <TwoColumns>
              <BannerField
                name="bannerDesktop"
                label="En computadora"
                help="Acostada, 1920 × 860."
                ratio={1920 / 860}
              />
              <BannerField
                name="bannerMobile"
                label="En teléfono"
                help="Parada, 1080 × 1200."
                ratio={1080 / 1200}
              />
            </TwoColumns>
          </Box>
        </Fold>
      </Box>

      <Box sx={foldSx}>
        <Fold
          title="Imágenes de la tablet de la tienda"
          hint="Si las dejas vacías, la tablet usa la imagen de siempre."
        >
          <Box sx={foldBodySx}>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
              Ojo: la imagen va al revés de la tablet, porque sólo ocupa el espacio que queda al lado del
              teclado. Son dos imágenes distintas, no la misma recortada.
            </Typography>
            <TwoColumns>
              <BannerField
                name="kioskBannerLandscape"
                label="Tablet acostada"
                help="Aquí la imagen va parada, 686 × 1000."
                ratio={686 / 1000}
              />
              <BannerField
                name="kioskBannerPortrait"
                label="Tablet parada"
                help="Aquí la imagen va acostada, 1536 × 464."
                ratio={1536 / 464}
              />
            </TwoColumns>
          </Box>
        </Fold>
      </Box>

      <Question
        label="Reglas del sorteo"
        help="Quién puede participar, cómo se elige al ganador y hasta cuándo se reclama el premio."
        optional
      >
        <Controller
          name="rules"
          control={control}
          render={({ field }) => (
            <QuillEditor
              value={field.value || ''}
              onChange={field.onChange}
              modules={RULES_TOOLBAR}
            />
          )}
        />
      </Question>
    </>
  );
}
