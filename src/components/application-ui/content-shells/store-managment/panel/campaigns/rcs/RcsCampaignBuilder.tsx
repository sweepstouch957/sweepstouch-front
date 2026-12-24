'use client';

/**
 * Editor de mensajes RCS — orquestador del wizard de 4 pasos.
 *
 * La lógica vive fuera de acá:
 *  - rcs-domain.ts       → tipos + armado puro del content v2 (testeable)
 *  - use-rcs-builder.ts  → estado del editor + validación por paso
 *  - use-rcs-submit.ts   → envío (inmediato / campaña programada), avisos y refresco
 *  - RcsSendConfirmDialog → confirmación (distingue prueba de envío real)
 *  - Step*.tsx           → cada paso del wizard
 *  - PhonePreview.tsx    → vista previa en vivo estilo Google Messages
 */
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Stack,
  Step,
  StepButton,
  StepContent,
  Stepper,
  Typography,
} from '@mui/material';
import toast from 'react-hot-toast';
import PendingList from './PendingList';
import PhonePreview from './PhonePreview';
import RcsSendConfirmDialog from './RcsSendConfirmDialog';
import StepAudience from './StepAudience';
import StepButtons from './StepButtons';
import StepMessage from './StepMessage';
import StepReview from './StepReview';
import { useRcsBuilder } from './use-rcs-builder';
import { useRcsSubmit } from './use-rcs-submit';

const STEP_TITLES = [
  'El mensaje',
  'Botones del mensaje',
  '¿A quién se lo mandamos?',
  'Revisar y enviar',
];

export default function RcsCampaignBuilder({
  storeId,
  storeSlug,
  storeName,
  phoneNumber,
  totalAudience,
  onCreate,
}: {
  storeId: string;
  storeSlug: string;
  storeName: string;
  phoneNumber: string;
  totalAudience: number;
  onCreate: () => void;
}) {
  const b = useRcsBuilder({ storeId, storeSlug, storeName, totalAudience });
  const submit = useRcsSubmit({ b, storeId, storeSlug, phoneNumber, onCreate });

  const stepBodies = [
    <StepMessage
      key={0}
      b={b}
      onCapError={(msg) => toast.error(msg)}
    />,
    <StepButtons
      key={1}
      b={b}
    />,
    <StepAudience
      key={2}
      b={b}
    />,
    <StepReview
      key={3}
      b={b}
    />,
  ];

  const navRow = (step: number) => {
    const isLast = step === 3;
    return (
      <Stack
        direction="row"
        spacing={1.5}
        mt={2}
      >
        {step > 0 && (
          <Button
            color="secondary"
            onClick={() => b.setActiveStep(step - 1)}
          >
            Atrás
          </Button>
        )}
        {isLast ? (
          <Button
            variant="contained"
            color="primary"
            disabled={submit.mutation.isPending}
            onClick={submit.requestSend}
          >
            {b.isTest
              ? 'Enviar prueba ahora'
              : b.sendsNow
                ? `Enviar ahora a ${b.audienceCount.toLocaleString()} clientes`
                : 'Crear campaña RCS'}
          </Button>
        ) : (
          <Button
            variant="contained"
            color="primary"
            onClick={() => b.tryAdvance(step)}
          >
            Continuar
          </Button>
        )}
      </Stack>
    );
  };

  return (
    <Box>
      {/* Header */}
      <Card
        variant="outlined"
        sx={{ p: 2.5, mb: 2.5 }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={2}
          flexWrap="wrap"
        >
          <Box
            flex={1}
            minWidth={220}
          >
            <Typography
              variant="h6"
              fontWeight={800}
            >
              Editor RCS
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Remitente «sweepstouch» (agente Google verificado) · {storeName}
            </Typography>
          </Box>
          <Chip
            variant="outlined"
            color="primary"
            label={`Base: ${totalAudience.toLocaleString()} clientes`}
            sx={{ fontWeight: 600 }}
          />
        </Stack>
      </Card>

      {submit.storeInactive && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
        >
          La tienda está inactiva: no se le pueden enviar ni agendar campañas.
        </Alert>
      )}

      <Box
        display="grid"
        gridTemplateColumns={{ xs: '1fr', md: '1fr 340px' }}
        gap={2.5}
        alignItems="start"
      >
        {/* Wizard */}
        <Card
          variant="outlined"
          sx={{ p: { xs: 2, sm: 2.5 } }}
        >
          <Stepper
            activeStep={b.activeStep}
            orientation="vertical"
            nonLinear
          >
            {STEP_TITLES.map((titleLabel, step) => {
              const isLast = step === 3;
              const problems = b.stepProblems[step];
              return (
                <Step
                  key={titleLabel}
                  completed={!isLast && problems.length === 0 && b.activeStep > step}
                >
                  <StepButton
                    onClick={() => b.setActiveStep(step)}
                    optional={
                      <Typography
                        variant="caption"
                        color={b.attempted[step] && problems.length ? 'error' : 'text.secondary'}
                      >
                        {b.stepSummaries[step]}
                      </Typography>
                    }
                  >
                    <Typography fontWeight={700}>{titleLabel}</Typography>
                  </StepButton>
                  <StepContent>
                    {stepBodies[step]}
                    {b.attempted[step] && (
                      <PendingList problems={isLast ? b.allProblems : problems} />
                    )}
                    {navRow(step)}
                  </StepContent>
                </Step>
              );
            })}
          </Stepper>
        </Card>

        {/* Preview */}
        <PhonePreview b={b} />
      </Box>

      <RcsSendConfirmDialog
        b={b}
        open={submit.confirmOpen}
        storeName={storeName}
        loading={submit.mutation.isPending}
        onConfirm={() => submit.mutation.mutate()}
        onClose={() => submit.setConfirmOpen(false)}
      />
    </Box>
  );
}
