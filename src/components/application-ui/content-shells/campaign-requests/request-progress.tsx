'use client';

import {
  kitButton,
  PanelCard,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignRequest } from '@/services/campaign-request.service';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { alpha, Box, Button, Typography, type Theme } from '@mui/material';
import { canSendDesign, REQUEST_STEPS, statusMeta } from './constants';

type StepState = 'done' | 'current' | 'todo';

const stepState = (index: number, current: number): StepState => {
  if (current < 0) return 'todo';
  if (index < current) return 'done';
  return index === current ? 'current' : 'todo';
};

/** El círculo de un paso: hecho (palomita), en curso (rosa) o pendiente (gris). */
function StepMark({ state, number }: { state: StepState; number: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 26,
        height: 26,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        fontSize: 12,
        fontWeight: 700,
        ...(state === 'current' && { bgcolor: 'primary.main', color: 'primary.contrastText' }),
        ...(state === 'done' && {
          bgcolor: (t: Theme) => alpha(t.palette.primary.main, 0.12),
          color: 'primary.main',
        }),
        ...(state === 'todo' && {
          border: '1px solid',
          borderColor: 'divider',
          color: 'text.disabled',
        }),
      }}
    >
      {state === 'done' ? <CheckRoundedIcon sx={{ fontSize: 16 }} /> : number}
    </Box>
  );
}

const STATE_WORD: Record<StepState, string> = {
  done: 'hecho',
  current: 'en curso',
  todo: 'pendiente',
};

type Props = {
  request: CampaignRequest;
  onSendDesign: () => void;
  onAskIdeas: () => void;
};

/**
 * En qué paso va la solicitud, qué falta y el botón para hacerlo. Es lo primero que
 * se lee al abrirla: nadie tiene que deducir el siguiente paso mirando los datos.
 */
export default function RequestProgress({ request, onSendDesign, onAskIdeas }: Props) {
  const status = statusMeta(request.status);
  const lastChange = request.changeRequests?.[request.changeRequests.length - 1];

  return (
    <PanelCard aria-label="Avance de la solicitud">
      <Box
        component="ol"
        sx={{
          m: 0,
          px: { xs: 1, sm: 2.25 },
          py: 1.75,
          listStyle: 'none',
          display: 'grid',
          gridTemplateColumns: `repeat(${REQUEST_STEPS.length}, minmax(0, 1fr))`,
          gap: 0.5,
          borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
        }}
      >
        {REQUEST_STEPS.map((step, index) => {
          const state = stepState(index, status.step);
          return (
            <Box
              component="li"
              key={step.label}
              aria-current={state === 'current' ? 'step' : undefined}
              aria-label={`Paso ${index + 1}, ${step.label}: ${STATE_WORD[state]}`}
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                alignItems: 'center',
                gap: { xs: 0.5, md: 1 },
                minWidth: 0,
                textAlign: { xs: 'center', md: 'left' },
              }}
            >
              <StepMark
                state={state}
                number={index + 1}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: { xs: 12, sm: 13 },
                    fontWeight: state === 'todo' ? 600 : 700,
                    color: state === 'todo' ? 'text.secondary' : 'text.primary',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {step.label}
                </Typography>
                <Typography
                  sx={{ display: { xs: 'none', md: 'block' }, fontSize: 12, color: 'text.secondary' }}
                >
                  {step.hint}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Box>

      <Box
        sx={{ px: 2.25, py: 1.75, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}
      >
        <Box sx={{ flex: '1 1 280px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
          >
            Qué sigue
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: 13.5, color: 'text.secondary', lineHeight: 1.5 }}>
            {status.nextStep}
          </Typography>
          {request.status === 'change_requested' && lastChange && (
            <Typography sx={{ mt: 0.5, fontSize: 13.5, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
              Lo que pidió: «{lastChange.description}»
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flex: { xs: '1 1 100%', sm: '0 0 auto' } }}>
          <Button
            onClick={onAskIdeas}
            sx={{ ...kitButton.outline, flex: { xs: '1 1 140px', sm: '0 0 auto' } }}
          >
            Ideas para el diseño
          </Button>
          {canSendDesign(request) && (
            <Button
              onClick={onSendDesign}
              sx={{ ...kitButton.primary, flex: { xs: '1 1 140px', sm: '0 0 auto' } }}
            >
              Enviar diseño
            </Button>
          )}
        </Box>
      </Box>
    </PanelCard>
  );
}
