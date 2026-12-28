'use client';

import type { Prize } from '@/services/sweepstakes.service';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { Box, Button, CircularProgress } from '@mui/material';
import { useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { kitButton } from '../../store-managment/panel-kit';
import { Fold } from '../../store-managment/panel/billing/billing-ui';
import type { SweepstakeFormValues } from './form-model';
import { useAiImage } from './use-ai-image';

/** Para quien no tiene diseño: la IA propone una imagen y se usa con un botón. */
export default function AiImage({ prizes, onUse }: { prizes: Prize[]; onUse: (file: File) => void }) {
  const { getValues } = useFormContext<SweepstakeFormValues>();
  const ai = useAiImage();

  const use = async () => {
    try {
      onUse(await ai.asFile());
    } catch {
      // Sin permiso para leerla desde aquí: se abre para guardarla a mano.
      window.open(ai.url, '_blank', 'noopener,noreferrer');
      toast('Guarda la imagen que se abrió y súbela aquí.');
    }
  };

  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', overflow: 'hidden' }}>
      <Fold
        title="¿No tienes imagen?"
        hint="La inteligencia artificial propone una con el nombre, los premios y los colores del sorteo."
      >
        <Box sx={{ px: 2.25, pb: 2, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.25 }}>
          {ai.url && (
            <Box
              component="img"
              src={ai.url}
              alt="Imagen propuesta"
              sx={{ maxWidth: '100%', maxHeight: 220, borderRadius: '12px' }}
            />
          )}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button
              disabled={ai.busy}
              startIcon={
                ai.busy ? (
                  <CircularProgress
                    size={16}
                    color="inherit"
                  />
                ) : (
                  <AutoAwesomeRoundedIcon fontSize="small" />
                )
              }
              onClick={() => void ai.generate(getValues(), prizes)}
              sx={kitButton.outline}
            >
              {ai.busy ? 'Haciendo la imagen…' : ai.url ? 'Hacer otra' : 'Hacer una imagen'}
            </Button>
            {ai.url && !ai.busy && (
              <Button
                onClick={() => void use()}
                sx={kitButton.outline}
              >
                Usar esta imagen
              </Button>
            )}
          </Box>
        </Box>
      </Fold>
    </Box>
  );
}
