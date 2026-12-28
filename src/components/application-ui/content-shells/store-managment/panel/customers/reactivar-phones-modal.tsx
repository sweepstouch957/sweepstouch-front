'use client';

import { customerClient } from '@/services/customerService';
import {
  CheckCircleOutlineRounded,
  CloseRounded,
  PreviewRounded,
  SettingsBackupRestoreRounded,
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
  IconButton,
  LinearProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { useDryRunFlow } from './use-dry-run-flow';

interface ReactivarPhonesModalProps {
  onClose: () => void;
  storeId: string;
  storeName?: string;
}

/**
 * Reactiva los inactivos RECUPERABLES de la tienda (apagado, sin cobertura, SMS que no
 * llegó). Quien respondió STOP nunca entra: el backend lo excluye y aquí se dice cuántos
 * quedaron fuera. Se monta sólo mientras está abierto.
 */
export default function ReactivarPhonesModal({ onClose, storeId, storeName }: ReactivarPhonesModalProps) {
  const theme = useTheme();
  const { step, previewResult, execResult, loading, error, runPreview, execute, back } = useDryRunFlow({
    storeId,
    run: (dryRun) => customerClient.reactivarPhones({ storeId, dryRun }),
    previewError: 'No se pudo obtener la vista previa.',
    applyError: 'No se pudo completar la reactivación.',
  });

  const recoverable = previewResult?.recoverableCount ?? 0;
  const skippedOptOut = previewResult?.skippedOptOut ?? 0;
  const skippedManual = previewResult?.skippedManual ?? 0;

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
          backgroundImage: `linear-gradient(135deg, ${alpha(theme.palette.success.main, 0.04)} 0%, transparent 60%)`,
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
              background: `linear-gradient(135deg, ${theme.palette.success.dark} 0%, ${theme.palette.success.main} 100%)`,
            }}
          >
            <SettingsBackupRestoreRounded sx={{ color: 'common.white', fontSize: 20 }} />
          </Box>
          <Box flex={1}>
            <Typography variant="h6"
fontWeight={700}>
              Reactivar números apagados
            </Typography>
            <Typography variant="caption"
color="text.secondary">
              {storeName || storeId}: recuperar inactivos por errores temporales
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

      <DialogContent sx={{ pt: 2.5 }}>
        {loading && <LinearProgress color="success"
sx={{ mb: 2.5, height: 6, borderRadius: 3 }} />}

        {/* ─── Paso 1: explicación ─── */}
        {step === 'form' && (
          <Stack spacing={2.5}>
            <Alert severity="info"
sx={{ borderRadius: 2 }}>
              Busca los teléfonos de esta tienda que quedaron inactivos por un error recuperable
              (apagado, sin cobertura, un mensaje que no llegó). Primero verás una{' '}
              <strong>vista previa</strong>.
            </Alert>
            <Alert severity="warning"
sx={{ borderRadius: 2 }}>
              <strong>Nunca se reactiva a quien respondió STOP</strong> ni los números que no
              existen o fueron dados de baja por la operadora. Tampoco los que alguien apagó a
              mano desde el directorio.
            </Alert>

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
                color="success"
                onClick={runPreview}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={16}
color="inherit" /> : <PreviewRounded />}
                sx={{ borderRadius: 2, textTransform: 'none', px: 3 }}
              >
                {loading ? 'Buscando...' : 'Obtener vista previa'}
              </Button>
            </Stack>
          </Stack>
        )}

        {/* ─── Paso 2: vista previa ─── */}
        {step === 'preview' && previewResult && (
          <Stack spacing={2.5}>
            <Alert severity="warning"
sx={{ borderRadius: 2 }}>
              <strong>Vista previa.</strong> Aún no se ha reactivado nada. Al confirmar, estos
              números vuelven a recibir campañas en todas sus tiendas.
            </Alert>

            <Stack direction="row"
flexWrap="wrap"
gap={1}>
              <Chip
                label={`${previewResult.totalInactives} inactivos en la tienda`}
                variant="outlined"
                size="small"
              />
              <Chip
                label={`${recoverable} números recuperables`}
                color="success"
                variant="outlined"
                size="small"
              />
              {skippedOptOut > 0 && (
                <Chip
                  label={`${skippedOptOut} con baja por STOP (no se tocan)`}
                  color="error"
                  variant="outlined"
                  size="small"
                />
              )}
              {skippedManual > 0 && (
                <Chip
                  label={`${skippedManual} apagados a mano (no se tocan)`}
                  variant="outlined"
                  size="small"
                />
              )}
            </Stack>

            {previewResult.preview && previewResult.preview.length > 0 && (
              <Box
                sx={{
                  maxHeight: 240,
                  overflow: 'auto',
                  borderRadius: 2,
                  border: `1px solid ${alpha(theme.palette.divider, 0.3)}`,
                }}
              >
                <Box component="table"
sx={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                  <Box component="thead">
                    <Box component="tr"
sx={{ bgcolor: alpha(theme.palette.primary.main, 0.06) }}>
                      <Box component="th"
sx={{ p: 1, textAlign: 'left', fontWeight: 600 }}>Teléfono</Box>
                      <Box component="th"
sx={{ p: 1, textAlign: 'left', fontWeight: 600 }}>Motivo de la inactivación</Box>
                    </Box>
                  </Box>
                  <Box component="tbody">
                    {previewResult.preview.map((p) => (
                      <Box
                        component="tr"
                        key={p.phone}
                        sx={{ '&:nth-of-type(even)': { bgcolor: alpha(theme.palette.action.hover, 0.04) } }}
                      >
                        <Box component="td"
sx={{ p: 1, fontFamily: 'monospace' }}>{p.phone}</Box>
                        <Box component="td"
sx={{ p: 1, color: 'text.secondary', fontSize: 11 }}>
                          {p.comment || p.reason}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            )}

            {recoverable === 0 && (
              <Alert severity="success"
sx={{ borderRadius: 2 }}>
                No hay nada que reactivar: ningún inactivo de esta tienda es recuperable.
              </Alert>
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
              {recoverable > 0 && (
                <Button
                  variant="contained"
                  color="success"
                  onClick={execute}
                  disabled={loading}
                  startIcon={
                    loading ? <CircularProgress size={16}
color="inherit" /> : <SettingsBackupRestoreRounded />
                  }
                  sx={{ borderRadius: 2, textTransform: 'none', px: 3 }}
                >
                  {loading ? 'Reactivando...' : `Reactivar ${recoverable} número${recoverable !== 1 ? 's' : ''}`}
                </Button>
              )}
            </Stack>
          </Stack>
        )}

        {/* ─── Paso 3: resultado ─── */}
        {step === 'done' && execResult && (
          <Stack spacing={2.5}>
            <Alert severity="success"
icon={<CheckCircleOutlineRounded />}
sx={{ borderRadius: 2 }}>
              <strong>Reactivación completada.</strong>
            </Alert>

            <Stack direction="row"
flexWrap="wrap"
gap={1}>
              <Chip label={`${execResult.totalInactives} revisados`}
variant="outlined"
size="small" />
              <Chip
                label={`${execResult.recoveredCount || 0} reactivados`}
                color="success"
                variant="filled"
                size="small"
              />
              {(execResult.skippedOptOut ?? 0) > 0 && (
                <Chip
                  label={`${execResult.skippedOptOut} con baja por STOP sin tocar`}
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
