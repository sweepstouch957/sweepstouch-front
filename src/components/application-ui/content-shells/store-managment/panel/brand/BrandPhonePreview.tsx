'use client';

import { Box, Typography } from '@mui/material';
import { HEX_COLOR, THEME_DEFAULTS, type BrandFormValues, type ColorName } from './brand-form';

/** Barras del código de barras de muestra (anchos en px). */
const BARCODE_BARS = [2, 1, 3, 1, 2, 2, 1, 3, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2];

/**
 * Maqueta de lo que ve el cliente con este tema: encabezado con logo, cupón con
 * el texto CTA y pie. Sólo pinta: un color a medias cae al valor por defecto.
 */
export default function BrandPhonePreview({ values }: { values: BrandFormValues }) {
  const color = (name: ColorName) =>
    HEX_COLOR.test(values[name]) ? values[name] : THEME_DEFAULTS[name];

  return (
    <Box
      sx={{
        width: 200,
        borderRadius: '28px',
        border: '5px solid',
        borderColor: 'grey.900',
        overflow: 'hidden',
        boxShadow: 8,
        bgcolor: 'common.white',
        userSelect: 'none',
      }}
    >
      <Box
        sx={{
          height: 20,
          bgcolor: 'grey.900',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box sx={{ width: 48, height: 5, bgcolor: 'grey.800', borderRadius: '3px' }} />
      </Box>

      {/* Encabezado */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${color('primaryColor')} 0%, ${color('primaryDark')} 100%)`,
          py: 1.5,
          px: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 52,
        }}
      >
        {values.logo.url ? (
          <Box
            component="img"
            src={values.logo.url}
            alt="Logo de la tienda"
            sx={{ height: 32, maxWidth: 140, objectFit: 'contain' }}
          />
        ) : (
          <Typography
            sx={{
              color: color('textOnPrimary'),
              fontWeight: 800,
              fontSize: 11,
              letterSpacing: '0.05em',
            }}
          >
            LOGO DE LA TIENDA
          </Typography>
        )}
      </Box>

      {/* Cuerpo: una línea de texto, el distintivo de acento y el cupón */}
      <Box sx={{ p: 1.5 }}>
        <Box sx={{ height: 7, width: '70%', bgcolor: 'grey.200', borderRadius: 1, mb: 1 }} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25 }}>
          <Box
            sx={{ height: 14, width: 44, bgcolor: color('accentColor'), borderRadius: '4px' }}
          />
          <Box sx={{ height: 7, flex: 1, bgcolor: 'grey.100', borderRadius: 1 }} />
        </Box>

        <Box
          sx={{
            border: '1.5px dashed',
            borderColor: 'grey.300',
            borderRadius: '8px',
            p: 1,
            mb: 1.25,
            textAlign: 'center',
          }}
        >
          <Typography
            sx={{ fontSize: 8.5, fontWeight: 800, color: 'grey.800', mb: 0.75, lineHeight: 1.3 }}
          >
            {values.ctaText || '(sin texto CTA)'}
          </Typography>
          <Box
            aria-hidden
            sx={{ display: 'flex', justifyContent: 'center', gap: '1.5px', height: 26 }}
          >
            {BARCODE_BARS.map((width, index) => (
              <Box
                // Lista fija: el índice es estable.
                // eslint-disable-next-line react/no-array-index-key
                key={index}
                sx={{ width, bgcolor: 'grey.900' }}
              />
            ))}
          </Box>
        </Box>

        <Box
          sx={{
            height: 30,
            bgcolor: color('primaryColor'),
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography sx={{ color: color('textOnPrimary'), fontSize: 9, fontWeight: 800 }}>
            BOTÓN PRINCIPAL
          </Typography>
        </Box>
      </Box>

      {/* Pie */}
      <Box sx={{ bgcolor: color('footerBg'), py: 1.25, px: 1, textAlign: 'center' }}>
        <Typography sx={{ color: 'grey.400', fontSize: 7.5, lineHeight: 1.45 }}>
          {values.footerText || '(sin texto de pie)'}
        </Typography>
      </Box>
    </Box>
  );
}
