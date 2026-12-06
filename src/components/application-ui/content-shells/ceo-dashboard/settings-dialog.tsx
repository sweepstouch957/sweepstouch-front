'use client';

/**
 * Ajustes del tablero: las metas mensuales del CEO (se comparan contra lo real en el Resumen y
 * disparan alertas) y a quién le llega el resumen semanal por correo. Sin destinatarios no se
 * manda nada. La vista previa muestra el correo tal como saldría hoy.
 */
import {
  useCeoSettings,
  useCeoWeeklyPreview,
  useSaveCeoSettings,
  useSendCeoWeeklySummary,
} from '@/hooks/fetching/ceo/useCeo';
import type { CeoGoalKey, CeoSettings } from '@/services/ceo.service';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { dateTime } from './constants';

const GOAL_FIELDS: { key: CeoGoalKey; label: string; help: string; money: boolean }[] = [
  {
    key: 'revenue',
    label: 'Ingreso del mes',
    help: 'Lo facturado en QuickBooks (facturas menos notas de crédito).',
    money: true,
  },
  {
    key: 'cost',
    label: 'Tope de costo de Infobip',
    help: 'Lo máximo que se quiere pagar a Infobip en el mes.',
    money: true,
  },
  {
    key: 'margin',
    label: 'Margen de mensajería',
    help: 'Facturado por campañas y opt-ins menos el costo de Infobip.',
    money: true,
  },
  {
    key: 'audience',
    label: 'Audiencia activa',
    help: 'Contactos de tiendas que mandaron campaña en las últimas 4 semanas.',
    money: false,
  },
];

type FormValues = { goals: Record<CeoGoalKey, string>; recipients: string };

const toNumber = (v: string) => Number(String(v ?? '').replace(/[,$\s]/g, '')) || 0;
const toList = (v: string) =>
  String(v ?? '')
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
const errorOf = (e: any, fallback: string) => e?.response?.data?.error || fallback;

function SettingsForm({ settings, onClose }: { settings: CeoSettings; onClose: () => void }) {
  const save = useSaveCeoSettings();
  const send = useSendCeoWeeklySummary();
  const [previewing, setPreviewing] = useState(false);
  const preview = useCeoWeeklyPreview(previewing);

  const { register, handleSubmit, control } = useForm<FormValues>({
    defaultValues: {
      goals: Object.fromEntries(
        GOAL_FIELDS.map((f) => [f.key, settings.goals[f.key] ? String(settings.goals[f.key]) : ''])
      ) as Record<CeoGoalKey, string>,
      recipients: settings.weeklyRecipients.join('\n'),
    },
  });
  const recipients = toList(useWatch({ control, name: 'recipients' }));
  // "Enviar ahora" usa la lista GUARDADA: si se cambió, primero hay que guardar.
  const listSaved = recipients.join() === settings.weeklyRecipients.join();
  const busy = save.isPending || send.isPending;

  const onSubmit = handleSubmit((v) => {
    save.mutate(
      {
        goals: Object.fromEntries(
          GOAL_FIELDS.map((f) => [f.key, toNumber(v.goals[f.key]) || null])
        ) as CeoSettings['goals'],
        weeklyRecipients: toList(v.recipients),
      },
      {
        onSuccess: () => toast.success('Ajustes guardados'),
        onError: (e) => toast.error(errorOf(e, 'No se pudieron guardar los ajustes')),
      }
    );
  });

  const sendNow = () =>
    send.mutate(undefined, {
      onSuccess: (r) =>
        toast.success(
          `Resumen enviado a ${r.data.sent} ${r.data.sent === 1 ? 'destinatario' : 'destinatarios'}`
        ),
      onError: (e) => toast.error(errorOf(e, 'No se pudo enviar el resumen')),
    });

  return (
    <form onSubmit={onSubmit}>
      <DialogContent>
        <Typography
          variant="subtitle1"
          fontWeight={700}
        >
          Metas mensuales
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2 }}>
          Se comparan contra lo real de cada mes en el Resumen; una meta que no se cumple aparece
          como alerta. Deja en blanco la que no quieras medir.
        </Typography>
        <Grid
          container
          spacing={2}
        >
          {GOAL_FIELDS.map((f) => (
            <Grid
              key={f.key}
              item
              xs={12}
              sm={6}
            >
              <TextField
                fullWidth
                size="small"
                label={f.label}
                helperText={f.help}
                inputProps={{ inputMode: 'decimal' }}
                InputProps={{
                  startAdornment: f.money ? (
                    <InputAdornment position="start">$</InputAdornment>
                  ) : undefined,
                }}
                {...register(`goals.${f.key}`)}
              />
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography
          variant="subtitle1"
          fontWeight={700}
        >
          Resumen semanal por correo
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2 }}>
          Sale los lunes a las 8:00 a. m. (hora de Nueva York) con las cifras del tablero. Sin
          destinatarios no se manda nada.
          {settings.weeklySentAt ? ` Último envío automático: ${dateTime(settings.weeklySentAt)}.` : ''}
        </Typography>
        <TextField
          fullWidth
          multiline
          minRows={2}
          size="small"
          label="Destinatarios"
          placeholder="correo@empresa.com"
          helperText={`Un correo por línea o separados por coma (hasta 10). ${recipients.length} en la lista.`}
          {...register('recipients')}
        />
        <Stack
          direction="row"
          gap={1}
          flexWrap="wrap"
          sx={{ mt: 1.5 }}
        >
          <Button
            variant="outlined"
            size="small"
            onClick={() => setPreviewing((v) => !v)}
          >
            {previewing ? 'Ocultar vista previa' : 'Ver cómo llega el correo'}
          </Button>
          <Button
            variant="outlined"
            size="small"
            disabled={busy || !listSaved || !settings.weeklyRecipients.length}
            onClick={sendNow}
          >
            {send.isPending
              ? 'Enviando…'
              : `Enviar ahora a ${settings.weeklyRecipients.length} ${
                  settings.weeklyRecipients.length === 1 ? 'destinatario' : 'destinatarios'
                }`}
          </Button>
        </Stack>
        {!listSaved && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>
            Cambiaste la lista: guarda para poder enviar.
          </Typography>
        )}

        {previewing && (
          <Box sx={{ mt: 2 }}>
            {preview.isLoading && (
              <Skeleton
                variant="rounded"
                height={420}
              />
            )}
            {preview.isError && (
              <Alert severity="error">No se pudo armar la vista previa del correo.</Alert>
            )}
            {preview.data && (
              <>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.5 }}>
                  Asunto: {preview.data.data.subject}
                </Typography>
                <Box
                  component="iframe"
                  title="Vista previa del resumen semanal"
                  sandbox=""
                  srcDoc={preview.data.data.html}
                  sx={{
                    width: '100%',
                    height: 560,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 2,
                    bgcolor: '#f3f5f8',
                  }}
                />
              </>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          disabled={busy}
        >
          Cerrar
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={busy}
        >
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogActions>
    </form>
  );
}

export default function SettingsDialog({ onClose }: { onClose: () => void }) {
  const settings = useCeoSettings();
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="md"
    >
      <DialogTitle sx={{ pb: 0.5 }}>Metas y resumen semanal</DialogTitle>
      {settings.isError && (
        <DialogContent>
          <Alert severity="error">No se pudieron cargar los ajustes del tablero.</Alert>
        </DialogContent>
      )}
      {settings.isLoading && (
        <DialogContent>
          <Skeleton
            variant="rounded"
            height={320}
          />
        </DialogContent>
      )}
      {settings.data && (
        <SettingsForm
          settings={settings.data.data}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}
