'use client';

/**
 * Los tres pasos de subir un circular, con las palabras del diseño: sólo el primero lo hace
 * la persona, los otros dos son automáticos. Cada uno lleva a donde se sigue.
 */
import { Box, Link as MuiLink, Typography } from '@mui/material';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { PANEL } from '../../../panel-kit';

const linkSx = {
  mt: 0.75,
  display: 'inline-block',
  p: 0,
  border: 0,
  bgcolor: 'transparent',
  fontFamily: 'inherit',
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
} as const;

function Step({
  when,
  title,
  text,
  now = false,
  children,
}: {
  when: string;
  title: string;
  text: string;
  /** El paso que le toca a la persona: va resaltado. */
  now?: boolean;
  children?: ReactNode;
}) {
  return (
    <Box
      component="li"
      sx={{
        p: 2,
        borderRadius: `${PANEL.radiusKpi}px`,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: now ? 'primary.main' : 'divider',
        minWidth: 0,
      }}
    >
      <Typography
        sx={{ fontSize: 12, fontWeight: 700, color: now ? 'primary.main' : 'text.secondary' }}
      >
        {when}
      </Typography>
      <Typography sx={{ mt: 0.25, fontSize: 14.5, fontWeight: 700 }}>{title}</Typography>
      <Typography sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary', lineHeight: 1.45 }}>
        {text}
      </Typography>
      {children}
    </Box>
  );
}

export default function UploadSteps({
  storeId,
  onOpenAgents,
  onOpenProducts,
}: {
  storeId: string;
  onOpenAgents: () => void;
  onOpenProducts: () => void;
}) {
  return (
    <Box
      component="ol"
      aria-label="Cómo se sube un circular"
      sx={{
        m: 0,
        p: 0,
        listStyle: 'none',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
        gap: 1.5,
      }}
    >
      <Step
        now
        when="Paso 1 · ahora"
        title="Sube el circular"
        text="El PDF de la semana. Si es el arte de una campaña, se sube al agendarla."
      >
        <MuiLink
          component={NextLink}
          href={`/admin/management/stores/edit/${storeId}?tag=campaigns&action=create`}
          underline="hover"
          sx={linkSx}
        >
          Agendar una campaña
        </MuiLink>
      </Step>
      <Step
        when="Paso 2 · automático"
        title="La IA lee los productos"
        text="Nombre, marca, tamaño, precio y foto. Esta pantalla avisa cuando termina."
      >
        <MuiLink
          component="button"
          type="button"
          underline="hover"
          onClick={onOpenAgents}
          sx={linkSx}
        >
          Ver cómo va la IA
        </MuiLink>
      </Step>
      <Step
        when="Paso 3 · automático"
        title="Sale en la lista"
        text="El día de inicio el cliente ya ve las ofertas. Lo dudoso queda en «Hoy» para decidir."
      >
        <MuiLink
          component="button"
          type="button"
          underline="hover"
          onClick={onOpenProducts}
          sx={linkSx}
        >
          Ir a «Hoy»
        </MuiLink>
      </Step>
    </Box>
  );
}
