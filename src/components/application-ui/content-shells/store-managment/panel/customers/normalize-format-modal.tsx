'use client';

import { customerClient } from '@/services/customerService';
import {
  AutoFixHighRounded,
  CheckCircleOutlineRounded,
  CloseRounded,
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
  IconButton,
  LinearProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { useDryRunFlow } from './use-dry-run-flow';

interface NormalizeFormatModalProps {
  onClose: () => void;
  storeId: string;
  storeName?: string;
}

/**
 * Unifica los teléfonos de la tienda a 10 dígitos (quita el +1 / 1 inicial) y fusiona los
 * duplicados que aparezcan. Se monta sólo mientras está abierto.
 */
export default function NormalizeFormatModal({ onClose, storeId, storeName }: NormalizeFormatModalProps) {
  const theme = useTheme();
  const { step, previewResult, execResult, loading, error, runPreview, execute, back } = useDryRunFlow({
    storeId,
    run: (dryRun) => customerClient.normalizePhoneFormat({ storeId, dryRun }),
    previewError: 'No se pudo obtener la vista previa.',
    applyError: 'No se pudo corregir el formato.',
  });

  const toNormalize = previewResult?.toNormalizeCount ?? 0;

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
          backgroundImage: `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.04)} 0%, transparent 60%)`,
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
              background: `linear-gradient(135deg, ${theme.palette.warning.dark} 0%, ${theme.palette.warning.main} 100%)`,
            }}
          >
            <AutoFixHighRounded sx={{ color: 'common.white', fontSize: 20 }} />
          </Box>
          <Box flex={1}>
            <Typography variant="h6"
fontWeight={700}>
              Arreglar formato de números
            </Typography>
            <Typography variant="caption"
color="text.secondary">
              {storeName || storeId}: unificar teléfonos de EE. UU. a 10 dígitos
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
        {loading && <LinearProgress color="warning"
sx={{ mb: 2.5, height: 6, borderRadius: 3 }} />}

        {/* ─── Paso 1: explicación ─── */}
        {step === 'form' && (
          <Stack spacing={2.5}>
            <Alert severity="info"
sx={{ borderRadius: 2 }}>
              Unifica todos los teléfonos de esta tienda a 10 dígitos: quita el <strong>+1</strong> o{' '}
              <strong>1</strong> del inicio (ej. <code>+15512858347</code> pasa a <code>5512858347</code>).
              Si al unificar aparecen duplicados, se fusionan en un solo cliente sin perder sus tiendas.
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
                color="warning"
                onClick={runPreview}
                disabled={loading}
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
            {/* Un solo mensaje según el resultado: antes salían juntos "se detectaron números
                con formato incorrecto" y "todos ya están normalizados". */}
            {toNormalize > 0 ? (
              <Alert severity="warning"
sx={{ borderRadius: 2 }}>
                <strong>Vista previa.</strong> Hay números con el formato sin unificar. Revisa el
                detalle y confirma para corregirlos.
              </Alert>
            ) : (
              <Alert severity="success"
sx={{ borderRadius: 2 }}>
                Todos los números de esta tienda ya están en el formato correcto. No hay nada que
                corregir.
              </Alert>
            )}

            <Stack direction="row"
flexWrap="wrap"
gap={1}>
              <Chip
                label={`${previewResult.totalCustomers} clientes totales`}
                variant="outlined"
                size="small"
              />
              <Chip
                label={`${toNormalize} números por corregir`}
                color="warning"
                variant="outlined"
                size="small"
              />
              <Chip
                label={`${previewResult.wouldMergeCount ?? 0} duplicados por fusionar`}
                color="error"
                variant="outlined"
                size="small"
              />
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
sx={{ p: 1, textAlign: 'left', fontWeight: 600 }}>Original</Box>
                      <Box component="th"
sx={{ p: 1, textAlign: 'left', fontWeight: 600 }}>Corregido</Box>
                      <Box component="th"
sx={{ p: 1, textAlign: 'left', fontWeight: 600 }}>Acción</Box>
                    </Box>
                  </Box>
                  <Box component="tbody">
                    {previewResult.preview.map((p) => (
                      <Box
                        component="tr"
                        key={p.original}
                        sx={{ '&:nth-of-type(even)': { bgcolor: alpha(theme.palette.action.hover, 0.04) } }}
                      >
                        <Box component="td"
sx={{ p: 1, fontFamily: 'monospace', color: 'text.secondary' }}>
                          {p.original}
                        </Box>
                        <Box component="td"
sx={{ p: 1, fontFamily: 'monospace', fontWeight: 700, color: 'warning.dark' }}>
                          {p.normalized}
                        </Box>
                        <Box component="td"
sx={{ p: 1 }}>
                          <Chip
                            label={p.action}
                            size="small"
                            color={p.action.includes('Fusionar') ? 'error' : 'warning'}
                            variant="outlined"
                            sx={{ fontSize: 10, height: 18 }}
                          />
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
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
                onClick={back}
                disabled={loading}
                sx={{ borderRadius: 2, textTransform: 'none' }}
              >
                Volver
              </Button>
              {toNormalize > 0 && (
                <Button
                  variant="contained"
                  color="warning"
                  onClick={execute}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={16}
color="inherit" /> : <AutoFixHighRounded />}
                  sx={{ borderRadius: 2, textTransform: 'none', px: 3 }}
                >
                  {loading ? 'Corrigiendo...' : `Corregir ${toNormalize} números`}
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
              <strong>Formato corregido.</strong>
            </Alert>

            <Stack direction="row"
flexWrap="wrap"
gap={1}>
              <Chip
                label={`${execResult.normalizedCount || 0} corregidos`}
                color="success"
                variant="filled"
                size="small"
              />
              <Chip
                label={`${execResult.mergedCount || 0} duplicados fusionados`}
                color="info"
                variant="filled"
                size="small"
              />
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
