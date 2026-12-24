'use client';

import { ImageViewer, useImageViewer, ViewImageIcon } from '@/components/ImageViewer';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Box, Button, Typography, useTheme } from '@mui/material';
import type { MouseEvent } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import type { WelcomeCouponFormValues } from './constants';
import { useObjectUrl } from './use-object-url';

interface MiniPhoneProps {
  title: string;
  discount: string;
  message: string;
  imageUrl: string;
  onViewImage: () => void;
}

function MiniPhone({ title, discount, message, imageUrl, onViewImage }: MiniPhoneProps) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        width: 190,
        height: 380,
        bgcolor: theme.palette.grey[900],
        borderRadius: '32px',
        border: `5px solid ${theme.palette.grey[800]}`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 70,
          height: 18,
          bgcolor: theme.palette.grey[800],
          borderBottomLeftRadius: 10,
          borderBottomRightRadius: 10,
          zIndex: 1,
        }}
      />
      <Box sx={{ height: '100%', bgcolor: theme.palette.common.white, mt: 3, pt: 2, px: 1.5, overflowY: 'auto' }}>
        <Box
          sx={{
            alignSelf: 'flex-start',
            maxWidth: '100%',
            p: 1,
            bgcolor: theme.palette.grey[100],
            borderRadius: '12px 12px 12px 3px',
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          {title && (
            <Typography
              sx={{ fontSize: '0.6rem', fontWeight: 900, color: theme.palette.primary.main, textTransform: 'uppercase', mb: 0.5 }}
            >
              {title}
            </Typography>
          )}
          {discount && (
            <Typography sx={{ fontSize: '1rem', fontWeight: 900, color: theme.palette.grey[900], mb: 0.5 }}>
              {discount} OFF
            </Typography>
          )}
          {imageUrl && (
            <Box sx={{ position: 'relative', width: '100%', mb: 0.5 }}>
              <Box
                component="img"
                src={imageUrl}
                alt="Imagen del cupón"
                sx={{ width: '100%', borderRadius: '8px', display: 'block', cursor: 'pointer' }}
                onClick={onViewImage}
              />
              <ViewImageIcon
                onClick={(e: MouseEvent) => {
                  e.stopPropagation();
                  onViewImage();
                }}
                sx={{ position: 'absolute', bottom: 4, right: 4, transform: 'scale(0.6)' }}
              />
            </Box>
          )}
          <Typography
            sx={{
              fontSize: '0.65rem',
              color: theme.palette.grey[700],
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.2,
            }}
          >
            {message || 'Vista previa…'}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Vista previa del MMS. Se suscribe sola a los campos que pinta (`useWatch`):
 * escribir en el formulario repinta el teléfono, no el formulario entero.
 */
export default function CouponPreview({ control }: { control: Control<WelcomeCouponFormValues> }) {
  const [title, discount, message, image] = useWatch({
    control,
    name: ['title', 'discountPercentage', 'welcomeMessage', 'image'],
  });
  const { isOpen, currentImage, openViewer, closeViewer } = useImageViewer();
  const fileUrl = useObjectUrl(image.file);
  const imageUrl = fileUrl || (image.file ? '' : image.url);

  return (
    <>
      <MiniPhone
        title={title}
        discount={discount}
        message={message}
        imageUrl={imageUrl}
        onViewImage={() => openViewer(imageUrl)}
      />
      {imageUrl && (
        <Button
          variant="text"
          size="small"
          onClick={() => openViewer(imageUrl)}
          startIcon={<VisibilityIcon sx={{ fontSize: 14 }} />}
          sx={{ mt: 1, textTransform: 'none', fontWeight: 700 }}
        >
          Ver imagen completa
        </Button>
      )}
      <ImageViewer open={isOpen}
imageUrl={currentImage}
onClose={closeViewer} />
    </>
  );
}
