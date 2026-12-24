'use client';

/**
 * Campaña rápida: repite la última campaña de la tienda cambiando sólo fechas e imagen.
 *
 * Este archivo sólo compone el diálogo. Lo demás vive en `quick/`:
 *  - quick-campaign-domain.ts → fechas del texto, validación (zod) y payload (puro, con prueba)
 *  - use-quick-campaign.ts    → última campaña (query) y creación (mutation + avisos)
 *  - Quick*Step.tsx           → cada paso; leen el formulario con useFormContext/useWatch
 *
 * Cerrar el diálogo NO borra lo que se llevaba: sólo se limpia al crear la campaña.
 */
import ConfirmDialog from '@/components/base/confirm-dialog';
import { SHORT_CODE } from '@/services/store.service';
import { zodResolver } from '@hookform/resolvers/zod';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import {
  Alert,
  alpha,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Slide,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { TransitionProps } from '@mui/material/transitions';
import React, { useMemo, useState, type FormEvent } from 'react';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';
import toast from 'react-hot-toast';
import { nyTime } from './form/nyTime';
import { findShortenerDomains } from './form/shortenerLinks';
import {
  hasDateRange,
  quickCampaignSchema,
  quickDefaults,
  quickSourceNotes,
  rangeLabel,
  type QuickCampaignValues,
} from './quick/quick-campaign-domain';
import QuickDatesStep from './quick/QuickDatesStep';
import QuickImageStep from './quick/QuickImageStep';
import QuickPreviewPane from './quick/QuickPreviewPane';
import QuickStepPills, { LAST_QUICK_STEP } from './quick/QuickStepPills';
import QuickSummaryStep from './quick/QuickSummaryStep';
import { useCreateQuickCampaign, useLastStoreCampaign } from './quick/use-quick-campaign';

const SlideUp = React.forwardRef(function T(
  props: TransitionProps & { children: React.ReactElement<unknown> },
  ref: React.Ref<unknown>
) {
  return (
    <Slide
      direction="up"
      ref={ref}
      {...props}
    />
  );
});

interface Props {
  open: boolean;
  onClose: () => void;
  storeId: string;
  provider: string;
  phoneNumber: string;
  totalAudience: number;
  /** La tienda manda sus campañas por el short code 912608 (Store Info). */
  shortCode?: boolean;
  onCreated?: () => void;
}

export default function QuickCampaignDialog({
  open,
  onClose,
  storeId,
  provider,
  phoneNumber,
  totalAudience,
  shortCode,
  onCreated,
}: Props) {
  const theme = useTheme();
  const isMd = useMediaQuery(theme.breakpoints.up('md'));

  const [step, setStep] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const defaultValues = useMemo(() => quickDefaults(), []);
  const form = useForm<QuickCampaignValues>({
    defaultValues,
    resolver: zodResolver(quickCampaignSchema),
    mode: 'onChange',
  });

  const { data: last = null, isLoading, isError } = useLastStoreCampaign(storeId, open);
  const mutation = useCreateQuickCampaign({
    storeId,
    provider,
    phoneNumber,
    totalAudience,
    onCreated: () => {
      // Recién acá se limpia: la próxima campaña rápida arranca de cero.
      form.reset(quickDefaults());
      setStep(0);
      setConfirmOpen(false);
      onClose();
      onCreated?.();
    },
  });

  const baseContent = last?.content ?? '';
  const shorteners = findShortenerDomains(baseContent);
  // Por qué no se puede crear, dicho arriba en vez de un botón apagado sin explicación.
  const blocker = isError
    ? 'No se pudo cargar la última campaña de la tienda. Cierra y vuelve a abrir.'
    : !baseContent.trim()
      ? 'Esta tienda no tiene una campaña anterior con texto para reutilizar. Usa «Crear campaña».'
      : shorteners.length
        ? `El texto de la última campaña tiene un link acortado (${shorteners.join(
            ', '
          )}) que los operadores marcan como spam. Usa «Crear campaña» para corregirlo.`
        : '';
  const sender = shortCode ? `${SHORT_CODE} (short code)` : `+${phoneNumber}`;

  const goNext = async () => {
    if (step === 0 && !(await form.trigger(['startDate', 'endDate', 'year']))) return;
    setStep((s) => Math.min(s + 1, LAST_QUICK_STEP));
  };

  // Una fecha que venció mientras se armaba el resto: se vuelve al paso que la corrige.
  const onInvalid = (errors: FieldErrors<QuickCampaignValues>) => {
    setStep(0);
    toast.error(String(Object.values(errors)[0]?.message || 'Revisa las fechas.'));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (blocker || mutation.isPending) return;
    if (step < LAST_QUICK_STEP) void goNext();
    else void form.handleSubmit(() => setConfirmOpen(true), onInvalid)();
  };

  const confirmed = form.getValues();

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullScreen={!isMd}
        TransitionComponent={SlideUp}
        maxWidth="md"
        fullWidth
        PaperProps={{
          elevation: 0,
          component: 'form',
          onSubmit: handleSubmit,
          sx: {
            borderRadius: isMd ? 3 : 0,
            overflow: 'hidden',
            bgcolor: 'background.default',
            border: `1px solid ${theme.palette.divider}`,
            backgroundImage: 'none',
          },
        }}
      >
        <DialogTitle
          sx={{ px: 3, py: 2, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.5}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1.5,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: alpha(theme.palette.primary.main, 0.1),
                }}
              >
                <FlashOnRoundedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
              </Box>
              <Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  lineHeight={1.1}
                >
                  Campaña rápida
                </Typography>
                <Typography
                  variant="caption"
                  color="text.disabled"
                >
                  Repite la última campaña · sólo cambian fechas e imagen
                </Typography>
              </Box>
            </Stack>
            <QuickStepPills
              step={step}
              onGoBack={setStep}
            />
          </Stack>
        </DialogTitle>

        <DialogContent
          sx={{ p: 0, display: 'flex', overflow: 'hidden', height: isMd ? 520 : 'auto' }}
        >
          {isLoading ? (
            <Box
              display="flex"
              alignItems="center"
              justifyContent="center"
              width="100%"
            >
              <CircularProgress size={32} />
            </Box>
          ) : (
            <FormProvider {...form}>
              <Box
                sx={{
                  flex: '0 0 55%',
                  maxWidth: '55%',
                  p: 3,
                  overflowY: 'auto',
                  borderRight: 1,
                  borderColor: 'divider',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2.5,
                  ...(!isMd && { flex: '1 1 100%', maxWidth: '100%', borderRight: 'none' }),
                }}
              >
                {blocker && (
                  <Alert
                    severity="error"
                    sx={{ borderRadius: 2, py: 0.5 }}
                  >
                    {blocker}
                  </Alert>
                )}
                {step === 0 && (
                  <QuickDatesStep
                    last={last}
                    notes={quickSourceNotes(last)}
                  />
                )}
                {step === 1 && <QuickImageStep lastImage={last?.image || undefined} />}
                {step === 2 && (
                  <QuickSummaryStep
                    last={last}
                    totalAudience={totalAudience}
                    sender={sender}
                  />
                )}
              </Box>
              {isMd && <QuickPreviewPane last={last} />}
            </FormProvider>
          )}
        </DialogContent>

        <Divider />
        <DialogActions
          sx={{ px: 2.5, py: 1.5, bgcolor: 'background.paper', justifyContent: 'space-between' }}
        >
          <Button
            size="small"
            color="inherit"
            onClick={step === 0 ? onClose : () => setStep((s) => s - 1)}
          >
            {step === 0 ? 'Cerrar' : '← Atrás'}
          </Button>

          {step < LAST_QUICK_STEP ? (
            <Button
              type="submit"
              size="small"
              variant="contained"
              disableElevation
              disabled={isLoading || !!blocker}
              sx={{ px: 2.5, borderRadius: 1.5 }}
            >
              Siguiente →
            </Button>
          ) : (
            <Button
              type="submit"
              size="small"
              variant="contained"
              color="success"
              disableElevation
              startIcon={
                mutation.isPending ? (
                  <CircularProgress
                    size={13}
                    color="inherit"
                  />
                ) : (
                  <RocketLaunchRoundedIcon sx={{ fontSize: 15 }} />
                )
              }
              disabled={mutation.isPending || !!blocker}
              sx={{ px: 2.5, borderRadius: 1.5 }}
            >
              {mutation.isPending ? 'Creando…' : 'Crear campaña'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        severity="primary"
        title="¿Crear campaña?"
        details={[
          [
            'Rango en el texto',
            hasDateRange(baseContent)
              ? rangeLabel(
                  confirmed.startDate,
                  confirmed.endDate,
                  confirmed.yearOn ? confirmed.year : null
                )
              : 'El texto no trae fechas',
          ],
          ['Se envía a', `${totalAudience.toLocaleString()} clientes`],
          ['Cuándo', confirmed.startDate ? `${nyTime(confirmed.startDate)} (hora NY)` : '—'],
          ['Sale desde', sender],
        ]}
        confirmLabel={mutation.isPending ? 'Creando…' : 'Crear campaña'}
        loading={mutation.isPending}
        onConfirm={() => mutation.mutate({ last, values: form.getValues() })}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}
