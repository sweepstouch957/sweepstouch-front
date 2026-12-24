'use client';

import { ExcelCustomerDropzone, type ParsedCustomer } from '@/components/shared/ExcelCustomerDropzone';
import { customerClient, type BulkPhonesMode } from '@/services/customerService';
import {
  CheckCircleOutlineRounded,
  CloseRounded,
  DeleteSweepRounded,
  PreviewRounded,
} from '@mui/icons-material';
import {
  Alert,
  alpha,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Radio,
  RadioGroup,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { useState } from 'react';
import { useDryRunFlow } from './use-dry-run-flow';

interface BulkInactivateModalProps {
  onClose: () => void;
  storeId: string;
  storeName?: string;
}

const MODES: {
  value: BulkPhonesMode;
  color: 'error' | 'success' | 'primary';
  title: string;
  help: React.ReactNode;
}[] = [
  {
    value: 'inactivate_uploaded',
    color: 'error',
    title: 'Opción A: Inactivar los del archivo',
    help: 'Inactiva los teléfonos del archivo que existan en esta tienda. El resto queda igual.',
  },
  {
    value: 'activate_uploaded',
    color: 'success',
    title: 'Opción B: Activar los del archivo',
    help: 'Activa los teléfonos del archivo que existan en esta tienda. El resto queda igual. Quien respondió STOP no se activa.',
  },
  {
    value: 'keep_uploaded_active',
    color: 'primary',
    title: 'Opción C: Dejar activos sólo los del archivo',
    help: (
      <>
        Activa los teléfonos del archivo e <strong>INACTIVA A TODOS LOS DEMÁS</strong> clientes de
        esta tienda. Quien respondió STOP no se activa.
      </>
    ),
  },
];

function PhoneSample({ title, phones, color }: { title: string; phones: string[]; color?: string }) {
  if (!phones.length) return null;
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 1.5, maxHeight: 150, overflow: 'auto' }}>
      <Typography variant="caption"
fontWeight={700}
color="text.secondary"
display="block"
mb={0.5}>
        {title}
      </Typography>
      <Stack spacing={0.5}>
        {phones.map((ph) => (
          <Typography key={ph}
variant="body2"
fontFamily="monospace"
color={color}>
            • {ph}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

/**
 * Activa o inactiva en lote a partir de un archivo de teléfonos: archivo + regla → vista
 * previa con conteos → confirmar. Se monta sólo mientras está abierto.
 */
export default function BulkInactivateModal({ onClose, storeId, storeName }: BulkInactivateModalProps) {
  const theme = useTheme();
  const [parsedData, setParsedData] = useState<ParsedCustomer[] | null>(null);
  const [mode, setMode] = useState<BulkPhonesMode>('inactivate_uploaded');

  const { step, previewResult, execResult, loading, error, runPreview, execute, back } = useDryRunFlow({
    storeId,
    run: (dryRun) =>
      customerClient.bulkInactivatePhones({
        storeId,
        phones: (parsedData ?? []).map((c) => c.phone),
        mode,
        dryRun,
      }),
    previewError: 'No se pudo obtener la vista previa.',
    applyError: 'No se pudo aplicar el cambio.',
  });

  const isActivate = mode === 'activate_uploaded';
  const isExclusive = mode === 'keep_uploaded_active';
  const color = MODES.find((m) => m.value === mode)?.color ?? 'error';

  const matched = previewResult?.matchedCount ?? 0;
  const toActivate = previewResult?.toActivateCount ?? 0;
  const toDeactivate = previewResult?.toDeactivateCount ?? 0;
  const skippedOptOut = previewResult?.skippedOptOut ?? 0;
  // Sin coincidencias no hay nada que confirmar: antes el botón decía "Inactivar 0 números".
  const nothingToDo = isExclusive ? toActivate + toDeactivate === 0 : matched === 0;
  const confirmLabel = isExclusive
    ? `Inactivar ${toDeactivate} y dejar activos ${toActivate}`
    : `${isActivate ? 'Activar' : 'Inactivar'} ${matched} números`;

  return (
    <Dialog
      open
      onClose={loading ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          background: theme.palette.background.paper,
          backgroundImage: `linear-gradient(135deg, ${alpha(theme.palette.error.main, 0.02)} 0%, transparent 60%)`,
          border: `1px solid ${alpha(theme.palette.divider, 0.5)}`,
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: `linear-gradient(135deg, ${theme.palette.error.dark} 0%, ${theme.palette.error.main} 100%)`,
            }}
          >
            <DeleteSweepRounded sx={{ color: 'common.white', fontSize: 20 }} />
          </Box>
          <Box flex={1}>
            <Typography variant="h6"
fontWeight={700}>
              Inactivar / activar por archivo
            </Typography>
            <Typography variant="caption"
color="text.secondary">
              {storeName || storeId}: cambia el estado de muchos clientes a la vez
            </Typography>
          </Box>
          <IconButton size="small"
onClick={onClose}
disabled={loading}
aria-label="Cerrar">
            <CloseRounded />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2.5, minHeight: 280 }}>
        {loading && <LinearProgress color={color}
sx={{ mb: 2.5, height: 6, borderRadius: 3 }} />}

        {/* ─── Paso 1: archivo y regla ─── */}
        {step === 'form' && (
          <Stack spacing={3}>
            <ExcelCustomerDropzone
              onExtracted={(data) => setParsedData(data.length > 0 ? data : null)}
              isLoading={loading}
            />

            {parsedData && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: 1,
                  borderColor: 'divider',
                  bgcolor: alpha(theme.palette.action.hover, 0.02),
                }}
              >
                <Typography variant="subtitle2"
fontWeight={700}
gutterBottom>
                  ¿Qué quieres hacer con los números del archivo?
                </Typography>
                <FormControl component="fieldset"
fullWidth>
                  <RadioGroup value={mode}
onChange={(e) => setMode(e.target.value as BulkPhonesMode)}>
                    {MODES.map((m) => (
                      <FormControlLabel
                        key={m.value}
                        value={m.value}
                        control={<Radio color={m.color} />}
                        label={
                          <Box sx={{ my: 0.5 }}>
                            <Typography variant="body2"
fontWeight={600}
color={`${m.color}.dark`}>
                              {m.title}
                            </Typography>
                            <Typography variant="caption"
color="text.secondary"
display="block">
                              {m.help}
                            </Typography>
                          </Box>
                        }
                        sx={{ alignItems: 'flex-start', mb: 1 }}
                      />
                    ))}
                  </RadioGroup>
                </FormControl>
                <Typography variant="caption"
color="text.secondary"
display="block"
mt={0.5}>
                  El estado es del número: activar o inactivar aquí aplica en todas las tiendas donde
                  está registrado.
                </Typography>
              </Box>
            )}

            {error && (
              <Alert severity="error"
sx={{ borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            <Stack direction="row"
spacing={1.5}
justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={onClose}
                disabled={loading}
                sx={{ borderRadius: 2, textTransform: 'none' }}
              >
                Cancelar
              </Button>
              <Button
                variant="contained"
                color={color}
                onClick={runPreview}
                disabled={loading || !parsedData}
                startIcon={loading ? <CircularProgress size={16}
color="inherit" /> : <PreviewRounded />}
                sx={{ borderRadius: 2, textTransform: 'none', px: 3 }}
              >
                {loading ? 'Analizando...' : 'Obtener vista previa'}
              </Button>
            </Stack>
          </Stack>
        )}

        {/* ─── Paso 2: vista previa ─── */}
        {step === 'preview' && previewResult && (
          <Stack spacing={2.5}>
            <Alert severity="warning"
sx={{ borderRadius: 2 }}>
              <strong>Vista previa.</strong> Aún no se ha cambiado nada. Revisa los números y
              confirma para aplicar.
            </Alert>

            <Stack direction="row"
flexWrap="wrap"
gap={1}>
              <Chip label={`${previewResult.inputCount} números en el archivo`}
variant="outlined"
size="small" />
              {isExclusive ? (
                <>
                  <Chip label={`${toActivate} quedarán activos`}
color="primary"
variant="outlined"
size="small" />
                  <Chip label={`${toDeactivate} se inactivarán`}
color="error"
variant="filled"
size="small" />
                </>
              ) : (
                <Chip
                  label={`${matched} encontrados que se ${isActivate ? 'activarán' : 'inactivarán'}`}
                  color={isActivate ? 'success' : 'error'}
                  variant="outlined"
                  size="small"
                />
              )}
              {skippedOptOut > 0 && (
                <Chip
                  label={`${skippedOptOut} con baja por STOP (no se activan)`}
                  color="error"
                  variant="outlined"
                  size="small"
                />
              )}
            </Stack>

            {nothingToDo && (
              <Alert severity="info"
sx={{ borderRadius: 2 }}>
                Ningún número del archivo coincide con clientes de esta tienda. No hay nada que aplicar.
              </Alert>
            )}

            {isExclusive ? (
              <Stack spacing={1.5}>
                <PhoneSample title="Muestra de números que quedarán activos:"
phones={previewResult.previewActivate ?? []} />
                <PhoneSample
                  title="Muestra de números que se inactivarán:"
                  phones={previewResult.previewDeactivate ?? []}
                  color="error.main"
                />
              </Stack>
            ) : (
              <PhoneSample
                title={`Muestra de números a ${isActivate ? 'activar' : 'inactivar'}:`}
                phones={(previewResult.preview ?? []).map((p) => p.phone)}
              />
            )}

            {error && (
              <Alert severity="error"
sx={{ borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            <Stack direction="row"
spacing={1.5}
justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={back}
                disabled={loading}
                sx={{ borderRadius: 2, textTransform: 'none' }}
              >
                Volver
              </Button>
              <Button
                variant="contained"
                color={color}
                onClick={execute}
                disabled={loading || nothingToDo}
                startIcon={
                  loading ? (
                    <CircularProgress size={16}
color="inherit" />
                  ) : isActivate ? (
                    <CheckCircleOutlineRounded />
                  ) : (
                    <DeleteSweepRounded />
                  )
                }
                sx={{ borderRadius: 2, textTransform: 'none', px: 3 }}
              >
                {loading ? 'Aplicando...' : confirmLabel}
              </Button>
            </Stack>
          </Stack>
        )}

        {/* ─── Paso 3: resultado ─── */}
        {step === 'done' && execResult && (
          <Stack spacing={2.5}>
            <Alert severity="success"
icon={<CheckCircleOutlineRounded />}
sx={{ borderRadius: 2 }}>
              <strong>Cambio aplicado.</strong>
            </Alert>

            <Stack direction="row"
flexWrap="wrap"
gap={1}>
              {(isActivate || isExclusive) && (
                <Chip
                  label={`${execResult.activatedCount || 0} activados`}
                  color={isActivate ? 'success' : 'primary'}
                  variant="filled"
                  size="small"
                />
              )}
              {!isActivate && (
                <Chip
                  label={`${execResult.deactivatedCount || 0} inactivados`}
                  color="error"
                  variant="filled"
                  size="small"
                />
              )}
              {(execResult.skippedOptOut ?? 0) > 0 && (
                <Chip
                  label={`${execResult.skippedOptOut} con baja por STOP sin activar`}
                  color="error"
                  variant="outlined"
                  size="small"
                />
              )}
            </Stack>

            <Stack direction="row"
spacing={1.5}
justifyContent="flex-end">
              <Button
                variant="contained"
                onClick={onClose}
                sx={{ borderRadius: 2, textTransform: 'none', px: 3 }}
              >
                Cerrar
              </Button>
            </Stack>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
