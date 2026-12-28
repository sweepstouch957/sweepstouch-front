'use client';

import { alpha, Box, Typography } from '@mui/material';
import { HEX_COLOR, THEME_DEFAULTS, type BrandFormValues, type ColorName } from './brand-form';

export type PreviewView = 'form' | 'coupon';

const mockInputSx = {
  height: 38,
  borderRadius: '10px',
  border: '1px solid',
  borderColor: 'divider',
  display: 'flex',
  alignItems: 'center',
  px: 1.5,
  fontSize: 13,
  color: 'text.secondary',
} as const;

/**
 * Maqueta de lo que ve el cliente con esta marca: el formulario donde se
 * registra o el cupón que le llega. Sólo pinta: un color a medias cae al valor
 * por defecto. El marco es gris claro; los colores de adentro son los de la tienda.
 */
export default function BrandPhonePreview({
  values,
  view,
  storeName,
}: {
  values: BrandFormValues;
  view: PreviewView;
  storeName?: string;
}) {
  const color = (name: ColorName) =>
    HEX_COLOR.test(values[name]) ? values[name] : THEME_DEFAULTS[name];

  // "Mínimo" deja el encabezado en blanco con una línea del color principal.
  const filled = values.headerStyle !== 'minimal';
  const headerText = filled ? color('textOnPrimary') : color('primaryDark');

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 320,
        mx: 'auto',
        borderRadius: '28px',
        p: 1.25,
        bgcolor: (theme) => alpha(theme.palette.text.primary, 0.08),
        userSelect: 'none',
      }}
    >
      <Box sx={{ borderRadius: '20px', overflow: 'hidden', bgcolor: 'common.white' }}>
        {/* Encabezado */}
        <Box
          sx={{
            bgcolor: filled ? color('primaryColor') : 'common.white',
            color: headerText,
            px: 2,
            py: values.headerStyle === 'bold' ? 3.25 : 2,
            textAlign: values.headerStyle === 'modern' ? 'left' : 'center',
            borderBottom: filled ? 'none' : `2px solid ${color('primaryColor')}`,
          }}
        >
          {values.logo.url ? (
            <Box
              component="img"
              src={values.logo.url}
              alt="Logo de la tienda"
              sx={{ height: 34, maxWidth: 160, objectFit: 'contain' }}
            />
          ) : (
            <Typography sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.1em' }}>
              LOGO
            </Typography>
          )}
          {storeName && (
            <Typography
              sx={{ fontSize: 15, fontWeight: 700, mt: 0.5, overflowWrap: 'anywhere' }}
            >
              {storeName}
            </Typography>
          )}
        </Box>

        {view === 'form' ? (
          <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Box sx={mockInputSx}>Nombre</Box>
            <Box sx={mockInputSx}>Teléfono</Box>
            <Box
              sx={{
                height: 42,
                borderRadius: '10px',
                bgcolor: color('primaryColor'),
                color: color('textOnPrimary'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13.5,
                fontWeight: 700,
              }}
            >
              Participar
            </Box>
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                color: color('accentColor'),
                textAlign: 'center',
              }}
            >
              Ver ofertas de la semana
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1,
              textAlign: 'center',
            }}
          >
            <Typography sx={{ fontSize: 20, fontWeight: 800, color: color('primaryDark') }}>
              $10 OFF
            </Typography>
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: 'grey.800',
                overflowWrap: 'anywhere',
              }}
            >
              {values.ctaText || '(sin frase)'}
            </Typography>
            <Box
              sx={{
                px: 2.25,
                py: 1.25,
                borderRadius: '10px',
                border: `2px dashed ${color('accentColor')}`,
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: 'grey.900',
              }}
            >
              CÓDIGO
            </Box>
          </Box>
        )}

        {/* Pie */}
        <Box
          sx={{
            bgcolor: color('footerBg'),
            color: 'common.white',
            px: 2,
            py: 1.5,
            fontSize: 12,
            textAlign: 'center',
            overflowWrap: 'anywhere',
          }}
        >
          {values.footerText || '(sin texto al pie)'}
        </Box>
      </Box>
    </Box>
  );
}
