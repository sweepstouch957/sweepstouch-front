'use client';

import { useConfirm } from '@/components/base/confirm';
import type { PhoneAnalysisClass } from '@/services/customerService';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import HistoryToggleOffRoundedIcon from '@mui/icons-material/HistoryToggleOffRounded';
import PhoneDisabledRoundedIcon from '@mui/icons-material/PhoneDisabledRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import {
  alpha,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { format } from 'date-fns';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { usePhoneAnalysis, type AnalysisParams } from './use-phone-analysis';

/**
 * Diagnóstico de números antes de inactivar.
 *
 * El depurador clásico sólo mira códigos permanentes. Este mira la ventana
 * completa (90 días por defecto) y separa lo que nunca va a recibir un mensaje
 * de lo que sólo tuvo un mal día. Nada se quita hasta que se revisa acá y se confirma.
 */
type Props = {
  storeId: string;
  onClose: () => void;
};

const CLASS_META: Record<
  PhoneAnalysisClass,
  { label: string; help: string; color: 'error' | 'warning' | 'info' | 'success'; icon: React.ReactElement }
> = {
  optout: {
    label: 'Opt-out',
    help: 'El usuario mandó STOP o el carrier lo bloqueó. No se le puede volver a escribir.',
    color: 'error',
    icon: <BlockRoundedIcon sx={{ fontSize: 16 }} />,
  },
  invalid: {
    label: 'Inválidos',
    help: 'El número no existe o no puede recibir SMS. Nunca va a llegar.',
    color: 'error',
    icon: <PhoneDisabledRoundedIcon sx={{ fontSize: 16 }} />,
  },
  recurrent: {
    label: 'Reincidentes',
    help: 'Sólo errores blandos, pero repetidos en toda la ventana y sin una sola entrega.',
    color: 'warning',
    icon: <HistoryToggleOffRoundedIcon sx={{ fontSize: 16 }} />,
  },
  watch: {
    label: 'En observación',
    help: 'Falló poco o llegó a recibir algún mensaje. NO se quita.',
    color: 'info',
    icon: <VisibilityRoundedIcon sx={{ fontSize: 16 }} />,
  },
};

const CLASSES = Object.keys(CLASS_META) as PhoneAnalysisClass[];
const PURGEABLE: PhoneAnalysisClass[] = ['optout', 'invalid', 'recurrent'];
const n = (v?: number) => (v ?? 0).toLocaleString('es-US');

/** Se monta sólo mientras está abierto: cada apertura empieza sin análisis. */
export default function AnalisisNumerosModal({ storeId, onClose }: Props) {
  const theme = useTheme();
  const confirm = useConfirm();

  const { register, handleSubmit } = useForm<AnalysisParams>({
    defaultValues: { windowDays: 90, minFailures: 3 },
  });
  // Sin reglas acá: el backend acota los valores y devuelve los que usó de verdad.
  const { ref: windowRef, ...windowField } = register('windowDays', { valueAsNumber: true });
  const { ref: failsRef, ...failsField } = register('minFailures', { valueAsNumber: true });

  // Qué clases se ven y se quitan. El análisis trae todas; los chips filtran en pantalla.
  const [selected, setSelected] = useState<PhoneAnalysisClass[]>(PURGEABLE);
  const toggleClass = (c: PhoneAnalysisClass) =>
    setSelected((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const { analyze, remove, result, applied, analyzing, removing, error } = usePhoneAnalysis(storeId);

  // La tabla sigue a los chips: antes se apagaba una clase y sus filas seguían ahí.
  const rows = (result?.rows ?? []).filter((r) => selected.includes(r.class));
  // "En observación" nunca se quita: no se inactiva algo que aún puede recibir.
  const selectedPurgeable = selected.filter((c) => c !== 'watch');
  const toPurge = selectedPurgeable.reduce((acc, c) => acc + (result?.totals?.[c] ?? 0), 0);
  const selectedTotal = selected.reduce((acc, c) => acc + (result?.totals?.[c] ?? 0), 0);

  // Un clic ya no quita nada: se confirma con el número exacto. Si falla, el error queda en
  // el diálogo de confirmación; si sale bien, el análisis se descarta (ya no describe la base).
  const confirmRemove = () =>
    void confirm({
      title: `¿Quitar ${n(toPurge)} números de esta tienda?`,
      description:
        'Dejan de recibir las campañas de esta tienda. En sus otras tiendas siguen igual; los que se queden sin ninguna tienda pasan a inactivos.',
      details: selectedPurgeable.map((c) => [CLASS_META[c].label, n(result?.totals?.[c])] as const),
      confirmLabel: `Quitar ${n(toPurge)}`,
      severity: 'error',
      action: () => remove(selectedPurgeable),
    });

  return (
    <Dialog
      open
      onClose={analyzing || removing ? undefined : onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
        Analizar números
        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
        >
          Revisa qué números no van a recibir nunca un mensaje. Los que saques se quitan de
          la audiencia de <b>esta tienda</b>; en sus otras tiendas siguen igual.
        </Typography>
      </DialogTitle>
      <Divider />

      <DialogContent sx={{ pt: 2.5 }}>
        {/* ── Parámetros ── */}
        <Stack
          component="form"
          onSubmit={handleSubmit(analyze)}
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          mb={2}
        >
          <TextField
            label="Ventana (días)"
            type="number"
            size="small"
            inputRef={windowRef}
            {...windowField}
            helperText="90 = últimos 3 meses"
            sx={{ width: 180 }}
          />
          <TextField
            label="Fallos mínimos"
            type="number"
            size="small"
            inputRef={failsRef}
            {...failsField}
            helperText="Para contar como reincidente"
            sx={{ width: 180 }}
          />
          <Box flex={1} />
          <Button
            type="submit"
            variant="outlined"
            disabled={analyzing || removing}
            startIcon={analyzing ? <CircularProgress size={14} /> : undefined}
            sx={{ alignSelf: 'flex-start', borderRadius: 1.5, textTransform: 'none' }}
          >
            {analyzing ? 'Analizando…' : 'Analizar'}
          </Button>
        </Stack>

        {analyzing && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2, borderRadius: 2 }}
          >
            {error}
          </Alert>
        )}

        {applied && (
          <Alert
            severity="success"
            sx={{ mb: 2, borderRadius: 2 }}
          >
            {n(applied.updated)} de {n(applied.matched)} números quitados de esta tienda.
            {(applied.deactivated ?? 0) > 0 && (
              <>
                {' '}
                {n(applied.deactivated)} quedaron sin ninguna tienda y se marcaron inactivos.
              </>
            )}{' '}
            Vuelve a analizar para ver cómo quedó la base.
          </Alert>
        )}

        {result?.note && (
          <Alert
            severity="info"
            sx={{ mb: 2, borderRadius: 2 }}
          >
            {result.note}
          </Alert>
        )}

        {/* ── Filtros por clase ── */}
        {result && (
          <>
            <Typography
              variant="caption"
              fontWeight={700}
              color="text.secondary"
              display="block"
              mb={1}
            >
              QUÉ INCLUIR · análisis de los últimos {result.windowDays} días, {result.minFailures}{' '}
              fallos mínimos
            </Typography>
            <Stack
              direction="row"
              spacing={1}
              flexWrap="wrap"
              useFlexGap
              mb={2}
            >
              {CLASSES.map((c) => {
                const meta = CLASS_META[c];
                const active = selected.includes(c);
                return (
                  <Tooltip
                    key={c}
                    title={meta.help}
                    arrow
                  >
                    <Chip
                      icon={meta.icon}
                      label={`${meta.label} · ${n(result.totals?.[c])}`}
                      onClick={() => toggleClass(c)}
                      variant={active ? 'filled' : 'outlined'}
                      color={active ? meta.color : 'default'}
                      sx={{ fontWeight: 700, borderRadius: 1.5, cursor: 'pointer' }}
                    />
                  </Tooltip>
                );
              })}
            </Stack>

            {selected.includes('watch') && (
              <Alert
                severity="info"
                sx={{ mb: 2, borderRadius: 2 }}
              >
                Los de <b>observación</b> se muestran para revisarlos, pero no se tocan:
                todavía pueden recibir mensajes.
              </Alert>
            )}

            {/* ── Listado ── */}
            <Box sx={{ maxHeight: 340, overflow: 'auto', borderRadius: 2, border: `1px solid ${alpha(theme.palette.divider, 0.6)}` }}>
              <Table
                size="small"
                stickyHeader
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Número</TableCell>
                    <TableCell>Clase</TableCell>
                    <TableCell align="right">Fallos</TableCell>
                    <TableCell align="right">Entregas</TableCell>
                    <TableCell>Último fallo</TableCell>
                    <TableCell>Motivo</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        align="center"
                        sx={{ py: 4, color: 'text.disabled' }}
                      >
                        Sin números en las clases seleccionadas.
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((r) => {
                      const meta = CLASS_META[r.class];
                      return (
                        <TableRow
                          key={r.phone}
                          hover
                        >
                          <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{r.phone}</TableCell>
                          <TableCell>
                            <Chip
                              label={meta.label}
                              size="small"
                              color={meta.color}
                              variant="outlined"
                              sx={{ height: 20, fontSize: 10, fontWeight: 700 }}
                            />
                          </TableCell>
                          <TableCell align="right">{r.failures}</TableCell>
                          <TableCell align="right">{r.deliveries}</TableCell>
                          <TableCell sx={{ fontSize: 11.5 }}>
                            {r.lastFailAt ? format(new Date(r.lastFailAt), 'dd/MM/yyyy') : '—'}
                            {r.spanDays > 0 && (
                              <Typography
                                variant="caption"
                                color="text.disabled"
                                display="block"
                              >
                                {r.spanDays} días fallando
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ fontSize: 11.5 }}>{r.mainReason}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </Box>

            {selectedTotal > rows.length && (
              <Typography
                variant="caption"
                color="text.secondary"
                mt={1}
                display="block"
              >
                Mostrando {n(rows.length)} de {n(selectedTotal)}. Al quitar se quitan todos los de
                las clases elegidas, no sólo los visibles.
              </Typography>
            )}
          </>
        )}
      </DialogContent>

      <Divider />
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          disabled={removing}
          variant="outlined"
          sx={{ borderRadius: 1.5, textTransform: 'none' }}
        >
          Cerrar
        </Button>
        <Button
          onClick={confirmRemove}
          disabled={!result || analyzing || removing || toPurge === 0}
          variant="contained"
          color="error"
          disableElevation
          sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700 }}
        >
          Quitar de la tienda ({n(toPurge)})
        </Button>
      </DialogActions>
    </Dialog>
  );
}
