'use client';

import { alpha, Box, Button, ButtonBase, Typography } from '@mui/material';
import { kitButton, PANEL, PanelCard } from '../../panel-kit';

/** Las herramientas de limpieza. Cada una abre su ventana, que sigue los pasos 2 a 4. */
export type CleanupTool = 'bulk' | 'bulkDate' | 'depurar' | 'analisis' | 'auditoria' | 'normalize';

type Tone = 'neutral' | 'warning' | 'success';

const STEPS = [
  'Elige qué limpiar',
  'Mira a quién afecta',
  'Confirma con el número exacto',
  'Resultado',
];

// Cada tarjeta dice qué apaga y qué no: varias se parecen y no hacen lo mismo.
const TOOLS: { key: CleanupTool; title: string; hint: string; tag: string; tone: Tone }[] = [
  {
    key: 'bulk',
    title: 'Con un archivo',
    hint: 'Sube una lista de teléfonos para apagarlos, encenderlos o dejar encendidos sólo esos.',
    tag: 'Excel o CSV',
    tone: 'neutral',
  },
  {
    key: 'bulkDate',
    title: 'Por fecha u origen',
    hint: 'Apaga los que entraron antes de una fecha. Puedes conservar los que metió Sweepstouch.',
    tag: 'Sin archivo',
    tone: 'neutral',
  },
  {
    key: 'depurar',
    title: 'Por errores de entrega',
    hint: 'Apaga los que rebotaron o se dieron de baja en las campañas de las fechas que elijas.',
    tag: 'Usa el historial de envíos',
    tone: 'neutral',
  },
  {
    key: 'analisis',
    title: 'Analizar números',
    hint: 'Separa a quien respondió STOP, los números que no existen y los que fallan una y otra vez, y los quita de esta tienda.',
    tag: 'Sólo afecta a esta tienda',
    tone: 'neutral',
  },
  {
    key: 'auditoria',
    title: 'Validar con la operadora',
    hint: 'Pregunta a la operadora si cada número existe, sin mandar una campaña.',
    tag: 'Tiene costo: se muestra antes de empezar',
    tone: 'warning',
  },
  {
    key: 'normalize',
    title: 'Arreglar formato',
    hint: 'Corrige números mal escritos y une los repetidos. No apaga a nadie.',
    tag: 'No apaga números',
    tone: 'success',
  },
];

const TAG_COLOR: Record<Tone, string> = {
  neutral: 'text.secondary',
  warning: 'warning.dark',
  success: 'success.dark',
};

/** Los cuatro pasos de toda limpieza. Acá se hace el primero; el resto, en la ventana. */
function Steps() {
  return (
    <Box
      component="ol"
      aria-label="Pasos de una limpieza"
      sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 1 }}
    >
      {STEPS.map((label, i) => {
        const current = i === 0;
        return (
          <Box
            key={label}
            component="li"
            aria-current={current ? 'step' : undefined}
            sx={{
              px: 1.5,
              py: 0.6,
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: current ? 700 : 600,
              border: '1px solid',
              borderColor: current ? 'transparent' : 'divider',
              color: current ? 'primary.main' : 'text.secondary',
              bgcolor: current ? (t) => alpha(t.palette.primary.main, 0.12) : 'background.paper',
            }}
          >
            {i + 1} · {label}
          </Box>
        );
      })}
    </Box>
  );
}

type Props = {
  onPick: (tool: CleanupTool) => void;
  onReactivate: () => void;
};

/** Pestaña Limpieza de la base: elegir cómo limpiar y, aparte, recuperar apagados por error. */
export default function CleanupTab({ onPick, onReactivate }: Props) {
  return (
    <>
      <Steps />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
          gap: 1.5,
        }}
      >
        {TOOLS.map((tool) => (
          <ButtonBase
            key={tool.key}
            onClick={() => onPick(tool.key)}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              justifyContent: 'flex-start',
              gap: 0.5,
              textAlign: 'left',
              px: 2,
              py: 1.75,
              borderRadius: `${PANEL.radiusKpi}px`,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              fontFamily: 'inherit',
              transition: 'border-color .15s',
              '&:hover': { borderColor: 'primary.main' },
              '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }}
          >
            <Typography
              component="span"
              sx={{ fontSize: 14, fontWeight: 700 }}
            >
              {tool.title}
            </Typography>
            <Typography
              component="span"
              sx={{ flex: 1, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.45 }}
            >
              {tool.hint}
            </Typography>
            <Typography
              component="span"
              sx={{ mt: 0.5, fontSize: 12, fontWeight: 700, color: TAG_COLOR[tool.tone] }}
            >
              {tool.tag}
            </Typography>
          </ButtonBase>
        ))}
      </Box>

      <PanelCard
        aria-label="Reactivar números apagados"
        sx={{
          px: 2.25,
          py: 2,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.75,
          borderColor: (t) => alpha(t.palette.error.main, 0.35),
        }}
      >
        <Box sx={{ flex: '999 1 320px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            Reactivar números apagados
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
            Vuelve a encender números apagados por error. Quien respondió STOP nunca se reactiva
            desde aquí: por ley no se le puede volver a escribir.
          </Typography>
        </Box>
        <Button
          onClick={onReactivate}
          sx={{
            ...kitButton.outline,
            fontWeight: 700,
            color: 'error.dark',
            borderColor: (t) => alpha(t.palette.error.main, 0.35),
            bgcolor: (t) => alpha(t.palette.error.main, 0.08),
            '&:hover': {
              borderColor: 'error.main',
              bgcolor: (t) => alpha(t.palette.error.main, 0.14),
            },
          }}
        >
          Revisar recuperables
        </Button>
      </PanelCard>
    </>
  );
}
