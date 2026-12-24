'use client';

import { ImageViewer, useImageViewer } from '@/components/ImageViewer';
import { alpha, Box, Typography } from '@mui/material';
import { useWatch, type Control } from 'react-hook-form';
import { PanelCard } from '../../panel-kit';
import { CardTitle } from '../rewards/form-kit';
import { useObjectUrl } from '../rewards/use-object-url';
import { couponConditions, toPercent, type WelcomeCouponFormValues } from './constants';

/**
 * "Así le llega": el cupón como lo ve el cliente. Se suscribe sola a los campos
 * que pinta (`useWatch`): escribir repinta la vista previa, no el formulario.
 */
export default function CouponPreview({ control }: { control: Control<WelcomeCouponFormValues> }) {
  const [title, discount, message, image, minPurchaseAmount, validUntil, terms] = useWatch({
    control,
    name: [
      'title',
      'discountPercentage',
      'welcomeMessage',
      'image',
      'minPurchaseAmount',
      'validUntil',
      'terms',
    ],
  });
  const { isOpen, currentImage, openViewer, closeViewer } = useImageViewer();
  const fileUrl = useObjectUrl(image.file);
  const imageUrl = fileUrl || (image.file ? '' : image.url);
  const conditions = couponConditions({ minPurchaseAmount, validUntil });
  const hasCoupon = Boolean(title.trim() || discount.trim() || conditions);

  return (
    <PanelCard
      component="aside"
      aria-label="Así le llega"
      sx={{ flex: '1 1 300px', minWidth: 0, p: 2.25 }}
    >
      <CardTitle>Así le llega</CardTitle>
      {/* Marco de teléfono claro: el del diseño es negro y acá no va nada oscuro. */}
      <Box
        sx={{
          mt: 1.5,
          p: 1.25,
          borderRadius: '26px',
          bgcolor: (t) => alpha(t.palette.text.primary, 0.06),
        }}
      >
        <Box sx={{ p: 1.75, borderRadius: '18px', bgcolor: 'background.paper' }}>
          {hasCoupon && (
            <Box
              sx={{
                px: 1.75,
                py: 2.25,
                borderRadius: '14px',
                textAlign: 'center',
                bgcolor: (t) => alpha(t.palette.primary.main, 0.14),
              }}
            >
              {title.trim() && (
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    color: 'primary.dark',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {title}
                </Typography>
              )}
              {discount.trim() && (
                <Typography sx={{ mt: 0.5, fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>
                  {toPercent(discount)} OFF
                </Typography>
              )}
              {conditions && (
                <Typography sx={{ mt: 0.5, fontSize: 12, fontWeight: 700, color: 'primary.dark' }}>
                  {conditions}
                </Typography>
              )}
            </Box>
          )}

          {imageUrl && (
            <Box
              component="button"
              type="button"
              aria-label="Ver la imagen del cupón completa"
              onClick={() => openViewer(imageUrl)}
              sx={{
                display: 'block',
                width: '100%',
                mt: hasCoupon ? 1.25 : 0,
                p: 0,
                border: 0,
                bgcolor: 'transparent',
                cursor: 'zoom-in',
                borderRadius: '14px',
                overflow: 'hidden',
              }}
            >
              <Box
                component="img"
                src={imageUrl}
                alt="Imagen del cupón"
                sx={{ display: 'block', width: '100%' }}
              />
            </Box>
          )}

          <Box
            sx={{
              mt: hasCoupon || imageUrl ? 1.25 : 0,
              px: 1.75,
              py: 1.25,
              borderRadius: '18px 18px 18px 6px',
              bgcolor: (t) => alpha(t.palette.text.primary, 0.06),
              fontSize: 13.5,
              lineHeight: 1.45,
              overflowWrap: 'anywhere',
              whiteSpace: 'pre-wrap',
              color: message.trim() ? 'text.primary' : 'text.disabled',
            }}
          >
            {message.trim() ? message : 'Aquí aparece el mensaje que escribas.'}
          </Box>

          {terms.trim() && (
            <Typography sx={{ mt: 1, fontSize: 12, color: 'text.secondary', overflowWrap: 'anywhere' }}>
              {terms}
            </Typography>
          )}
        </Box>
      </Box>
      <ImageViewer
        open={isOpen}
        imageUrl={currentImage}
        onClose={closeViewer}
      />
    </PanelCard>
  );
}
