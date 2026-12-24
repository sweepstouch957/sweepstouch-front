'use client';

import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { Divider, Stack, Typography } from '@mui/material';
import { useFormContext, useWatch } from 'react-hook-form';
import { PanelCard } from '../../../panel-kit';
import { nyTime } from './nyTime';
import type { CampaignFormInputs } from './types';
import { useShortenerDomains } from './useCampaignForm';

const overline = {
  display: 'block',
  fontSize: 11,
  letterSpacing: '.06em',
  textTransform: 'uppercase',
  fontWeight: 700,
} as const;

/** Resumen de lo que va a salir + lo que falta para poder enviar. */
export default function SendSummary({
  sender,
  campaignType,
  audienceCount,
  unitCost,
  isPhoneMissing,
  isEditing,
}: {
  sender: string;
  campaignType: string;
  audienceCount: number;
  unitCost: number;
  isPhoneMissing: boolean;
  isEditing: boolean;
}) {
  const { control } = useFormContext<CampaignFormInputs>();
  const [title, content, startDate] = useWatch({
    control,
    name: ['title', 'content', 'startDate'],
  });
  const shorteners = useShortenerDomains();
  const dateOk = !!startDate && (isEditing || new Date(startDate).getTime() > Date.now() - 60_000);

  const rows: [string, string][] = [
    ['Sale desde', sender],
    ['Tipo', campaignType],
    ['Audiencia', `${audienceCount.toLocaleString()} clientes`],
    ['Inicio', startDate ? `${nyTime(startDate)} (NY)` : '—'],
  ];
  const checks: [boolean, string, string][] = [
    [!!title?.trim(), 'Título', 'Falta el título'],
    [!!content?.trim(), 'Texto del mensaje', 'Falta el texto del mensaje'],
    [dateOk, 'Fecha de envío', 'Elige una fecha futura'],
    [!shorteners.length, 'Sin links acortados', 'Quita el link acortado'],
    [!isPhoneMissing, 'Número de la tienda', 'La tienda no tiene número'],
  ];

  return (
    <PanelCard sx={{ p: 2, mb: 2 }}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={overline}
      >
        Resumen del envío
      </Typography>
      <Stack
        gap={0.75}
        sx={{ mt: 1 }}
      >
        {rows.map(([label, value]) => (
          <Stack
            key={label}
            direction="row"
            justifyContent="space-between"
            gap={2}
          >
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {label}
            </Typography>
            <Typography
              variant="body2"
              fontWeight={600}
              sx={{ textAlign: 'right' }}
            >
              {value}
            </Typography>
          </Stack>
        ))}
      </Stack>
      <Stack
        direction="row"
        alignItems="baseline"
        justifyContent="space-between"
        gap={2}
        sx={{ mt: 1.5 }}
      >
        <Typography
          variant="body2"
          fontWeight={700}
        >
          Costo estimado
        </Typography>
        <Typography sx={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          ${(unitCost * audienceCount).toFixed(2)}
        </Typography>
      </Stack>
      <Typography
        variant="caption"
        color="text.secondary"
        display="block"
        textAlign="right"
      >
        ${unitCost.toFixed(2)} por cliente × {audienceCount.toLocaleString()} · tarifa base, no cambia
        con el largo del texto
      </Typography>

      <Divider sx={{ my: 2 }} />

      <Typography
        variant="caption"
        color="text.secondary"
        sx={overline}
      >
        Antes de enviar
      </Typography>
      <Stack
        gap={0.75}
        sx={{ mt: 1 }}
      >
        {checks.map(([ok, label, missing]) => (
          <Stack
            key={label}
            direction="row"
            alignItems="center"
            gap={1}
            sx={{ color: ok ? 'text.primary' : 'error.main' }}
          >
            {ok ? (
              <CheckCircleRoundedIcon fontSize="small" />
            ) : (
              <ErrorOutlineIcon fontSize="small" />
            )}
            <Typography
              variant="body2"
              fontWeight={600}
            >
              {ok ? label : missing}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </PanelCard>
  );
}
