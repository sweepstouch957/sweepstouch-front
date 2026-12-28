'use client';

import type { Prize } from '@/services/sweepstakes.service';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import { Box, Typography } from '@mui/material';
import { useFormContext } from 'react-hook-form';
import { PanelCard, SectionHeader } from '../../store-managment/panel-kit';
import { formatDate } from '../../store-managment/panel/billing/utils/billingFormatters';
import { formSchema, isEventType, STEPS, type SweepstakeFormValues } from './form-model';
import { usePreviewUrl } from './image-field';

/** Cómo le llega al cliente: la imagen y el mensaje con una tienda y un código de ejemplo. */
function PhonePreview({ image, message }: { image?: string | File; message: string }) {
  const url = usePreviewUrl(image);
  const text = message.replaceAll('#StoreName', 'Super Ejemplo').replaceAll('#Codigo', 'A1B2C3');
  return (
    <Box sx={{ p: 1.25, borderRadius: '16px', bgcolor: 'action.hover', maxWidth: 260 }}>
      {url && (
        <Box
          component="img"
          src={url}
          alt="Imagen del mensaje"
          sx={{ display: 'block', width: '100%', borderRadius: '12px', mb: 0.75 }}
        />
      )}
      <Box sx={{ p: 1.25, borderRadius: '12px', bgcolor: 'background.paper' }}>
        <Typography sx={{ fontSize: 12.5, lineHeight: 1.45, overflowWrap: 'anywhere' }}>
          {text || 'Aquí sale el mensaje.'}
        </Typography>
      </Box>
    </Box>
  );
}

/** Al lado del formulario: qué falta y cómo va quedando. */
export default function FormSummary({ prizes }: { prizes: Prize[] }) {
  const values = useFormContext<SweepstakeFormValues>().watch();
  const check = formSchema.safeParse(values);
  const missing = 'error' in check ? check.error.issues.map((i) => String(i.path[0])) : [];

  const lines: Record<string, string> = {
    data: values.startDate && values.endDate ? `${formatDate(values.startDate)} al ${formatDate(values.endDate)}` : 'Nombre y fechas',
    prizes: prizes.map((p) => p.name).join(', ') || 'Todavía sin premio',
    entry: values.maxEntries === 1 ? 'Una vez por persona' : values.maxEntries ? `Hasta ${values.maxEntries} veces por persona` : 'Sin límite de veces',
    images: values.image ? 'Con imagen principal' : 'Sin imagen principal',
  };

  return (
    <PanelCard aria-label="Así va tu sorteo">
      <SectionHeader title="Así va tu sorteo" />
      <Box sx={{ p: 2.25, display: 'grid', gap: 2 }}>
        <Box
          component="ul"
          sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.25 }}
        >
          {STEPS.map((step) => {
            const ok = !step.fields.some((f) => missing.includes(f)) && (step.key !== 'images' || !!values.image);
            return (
              <Box
                component="li"
                key={step.key}
                sx={{ display: 'flex', gap: 1 }}
              >
                {ok ? (
                  <CheckCircleRoundedIcon
                    titleAccess="Listo"
                    sx={{ fontSize: 18, color: 'success.main' }}
                  />
                ) : (
                  <RadioButtonUncheckedRoundedIcon
                    titleAccess="Falta"
                    sx={{ fontSize: 18, color: 'text.disabled' }}
                  />
                )}
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4 }}>{step.label}</Typography>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>
                    {lines[step.key]}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
        {!isEventType(values.optinType) && (
          <Box>
            <Typography sx={{ mb: 0.75, fontSize: 12.5, color: 'text.secondary' }}>
              Así le llega al cliente
            </Typography>
            <PhonePreview
              image={values.image}
              message={values.participationMessage || ''}
            />
          </Box>
        )}
      </Box>
    </PanelCard>
  );
}
