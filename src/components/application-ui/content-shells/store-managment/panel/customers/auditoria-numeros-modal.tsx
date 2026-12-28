'use client';

/**
 * Depuración SIN campaña.
 *
 * El depurador clásico necesita logs de entrega; una base importada que nunca recibió un
 * SMS no los tiene. Acá se le pregunta a la operadora (Infobip Number Lookup) qué números
 * existen: válidos quedan marcados, muertos se inactivan. Cada consulta se paga, por eso
 * primero se muestra cuántos son y cuánto cuesta.
 */
import type { PhoneAuditJob, PhoneAuditScope } from '@/services/customerService';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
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
  FormControlLabel,
  LinearProgress,
  Radio,
  RadioGroup,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { useState } from 'react';
import { usePhoneAudit } from './use-phone-audit';

type Props = {
  storeId: string;
  storeName?: string;
  onClose: () => void;
};

const n = (v: number) => v.toLocaleString('es-US');
const usd = (v: number) => `$${v.toFixed(2)}`;

const JOB_STATUS_LABEL: Record<PhoneAuditJob['status'], string> = {
  running: 'Consultando a la operadora…',
  done: 'Validación terminada',
  cancelled: 'Detenida (lo revisado queda guardado)',
  failed: 'Falló',
};

const top4 = (map?: Record<string, number>) =>
  Object.entries(map || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Box sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider', minWidth: 0 }}>
      <Typography variant="body2"
color="text.secondary"
noWrap>
        {label}
      </Typography>
      <Typography
        sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}
        color={color || 'text.primary'}
      >
        {value}
      </Typography>
    </Box>
  );
}

/** Se monta sólo mientras está abierto. Cerrarlo NO detiene la validación: corre en el servidor. */
export default function AuditoriaNumerosModal({ storeId, storeName, onClose }: Props) {
  const theme = useTheme();
  const [scope, setScope] = useState<PhoneAuditScope>('unverified');
  const {
    estimate,
    estimating,
    estimateError,
    retryEstimate,
    job,
    running,
    start,
    starting,
    cancel,
    cancelling,
  } = usePhoneAudit(storeId, scope);

  const pct = job && job.total ? Math.min(100, Math.round((job.done / job.total) * 100)) : 0;
  const validPct = job && job.done ? Math.round((job.valid / job.done) * 100) : 0;
  const topReasons = top4(job?.reasons);
  const topNetworks = top4(job?.networks);

  return (
    <Dialog open
onClose={onClose}
maxWidth="sm"
fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'primary.main',
            }}
          >
            <VerifiedUserRoundedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="h6"
fontWeight={800}
lineHeight={1.2}>
              Validar con la operadora
            </Typography>
            <Typography variant="body2"
color="text.secondary">
              {storeName || 'Tienda'} · se pregunta número por número, sin mandar mensajes
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {!job && (
          <>
            <Typography variant="body2"
color="text.secondary"
sx={{ mb: 2 }}>
              Le pregunta a la operadora qué números existen de verdad, sin mandar ningún mensaje.
              Los que no existen se inactivan; los válidos quedan marcados. Así la primera
              campaña sale con alto porcentaje de entrega.
            </Typography>

            <RadioGroup value={scope}
onChange={(e) => setScope(e.target.value as PhoneAuditScope)}>
              <FormControlLabel
                value="unverified"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2"
fontWeight={600}>
                      Sólo los nunca validados
                    </Typography>
                    <Typography variant="body2"
color="text.secondary">
                      Activos que nunca se consultaron a la operadora ni pasaron por la depuración
                      por errores de entrega.
                    </Typography>
                  </Box>
                }
                sx={{ alignItems: 'flex-start', mb: 1 }}
              />
              <FormControlLabel
                value="all"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2"
fontWeight={600}>
                      Todos los activos
                    </Typography>
                    <Typography variant="body2"
color="text.secondary">
                      Vuelve a consultar también los ya validados (se paga de nuevo).
                    </Typography>
                  </Box>
                }
                sx={{ alignItems: 'flex-start' }}
              />
            </RadioGroup>

            {estimateError ? (
              <Alert
                severity="error"
                sx={{ mt: 2 }}
                action={
                  <Button color="inherit"
size="small"
onClick={retryEstimate}>
                    Reintentar
                  </Button>
                }
              >
                {estimateError}
              </Alert>
            ) : !estimate ? (
              <Stack alignItems="center"
py={3}>
                <CircularProgress size={28} />
              </Stack>
            ) : (
              <Box
                display="grid"
                gridTemplateColumns={{ xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }}
                gap={1.5}
                mt={2}
              >
                <Stat label="A revisar"
value={n(estimate.total)} />
                <Stat
                  label="Estructura inválida"
                  value={n(estimate.structureInvalid)}
                  color={estimate.structureInvalid ? 'error.main' : undefined}
                />
                <Stat label="Consultas a la operadora"
value={n(estimate.toLookup)} />
                <Stat label="Costo estimado"
value={usd(estimate.estCostUsd)}
color="warning.main" />
              </Box>
            )}

            {estimate && (estimate.validated > 0 || estimate.invalidated > 0) && (
              <Typography variant="body2"
color="text.secondary"
sx={{ mt: 1.5 }}>
                Ya validados en esta tienda: {n(estimate.validated)} válidos ·{' '}
                {n(estimate.invalidated)} inválidos.
              </Typography>
            )}
            {estimate && (
              <Typography variant="body2"
color="text.secondary"
sx={{ mt: 0.5 }}>
                Referencia {usd(estimate.costPerLookupUsd)} por consulta. "Estructura inválida" =
                no parece un teléfono de EE. UU. (555, toll-free, dígitos repetidos); se
                inactivan gratis. Que la estructura esté bien no dice si el número existe: eso
                lo responde la operadora.
              </Typography>
            )}
            {estimate && (estimate.sampleInvalid?.length > 0 || estimate.sampleLookup?.length > 0) && (
              <Stack direction={{ xs: 'column', sm: 'row' }}
gap={2}
mt={1.5}>
                {estimate.sampleInvalid?.length > 0 && (
                  <Box flex={1}>
                    <Typography variant="body2"
fontWeight={600}>
                      Ejemplos con estructura inválida
                    </Typography>
                    <Typography variant="body2"
color="error.main"
sx={{ fontFamily: 'monospace' }}>
                      {estimate.sampleInvalid.join(' · ')}
                    </Typography>
                  </Box>
                )}
                {estimate.sampleLookup?.length > 0 && (
                  <Box flex={1}>
                    <Typography variant="body2"
fontWeight={600}>
                      Ejemplos que van a consulta
                    </Typography>
                    <Typography variant="body2"
color="text.secondary"
sx={{ fontFamily: 'monospace' }}>
                      {estimate.sampleLookup.join(' · ')}
                    </Typography>
                  </Box>
                )}
              </Stack>
            )}
          </>
        )}

        {job && (
          <>
            <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={1}>
              <Typography variant="body2"
fontWeight={600}>
                {JOB_STATUS_LABEL[job.status] ?? job.status}
              </Typography>
              <Chip
                size="small"
                label={`${n(job.done)} / ${n(job.total)}`}
                color={running ? 'info' : job.status === 'done' ? 'success' : 'default'}
              />
            </Stack>
            <LinearProgress variant="determinate"
value={pct}
sx={{ height: 8, borderRadius: 1, mb: 2 }} />
            {running && (
              <Alert severity="info"
sx={{ mb: 2 }}>
                Puedes cerrar esta ventana: la validación sigue corriendo en el servidor. Vuelve a
                abrir «Validar con la operadora» para ver el avance o detenerla.
              </Alert>
            )}
            {job.error && (
              <Alert severity="error"
sx={{ mb: 2 }}>
                {job.error}
              </Alert>
            )}

            <Box display="grid"
gridTemplateColumns={{ xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }}
gap={1.5}>
              <Stat label="Válidos"
value={n(job.valid)}
color="success.main" />
              <Stat label="Inactivados"
value={n(job.invalid)}
color="error.main" />
              <Stat label="Sin veredicto"
value={n(job.unknown)} />
              <Stat label="Entrega esperada"
value={job.done ? `${validPct}%` : '—'}
color="primary.main" />
            </Box>

            {(topReasons.length > 0 || topNetworks.length > 0) && (
              <Stack direction={{ xs: 'column', sm: 'row' }}
gap={2}
mt={2}>
                {topReasons.length > 0 && (
                  <Box flex={1}>
                    <Typography variant="body2"
fontWeight={600}
gutterBottom>
                      Por qué se inactivaron
                    </Typography>
                    {topReasons.map(([k, v]) => (
                      <Typography key={k}
variant="body2"
color="text.secondary">
                        {n(v)} · {k}
                      </Typography>
                    ))}
                    {job.structureInvalid > 0 && (
                      <Typography variant="body2"
color="text.secondary">
                        {n(job.structureInvalid)} · estructura inválida
                      </Typography>
                    )}
                  </Box>
                )}
                {topNetworks.length > 0 && (
                  <Box flex={1}>
                    <Typography variant="body2"
fontWeight={600}
gutterBottom>
                      Operadoras
                    </Typography>
                    {topNetworks.map(([k, v]) => (
                      <Typography key={k}
variant="body2"
color="text.secondary">
                        {n(v)} · {k}
                      </Typography>
                    ))}
                  </Box>
                )}
              </Stack>
            )}
            {!running && job.unknown > 0 && (
              <Typography variant="body2"
color="text.secondary"
sx={{ mt: 1.5 }}>
                "Sin veredicto" = la operadora respondió con un error temporal (apagado, sin
                cobertura). Siguen activos; volver a correr "Sólo los nunca validados" los
                reintenta.
              </Typography>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        {!job && (
          <>
            <Button onClick={onClose}
color="inherit">
              Cancelar
            </Button>
            <Button
              variant="contained"
              onClick={start}
              disabled={starting || estimating || !estimate || estimate.total === 0}
            >
              {starting
                ? 'Iniciando…'
                : estimate && estimate.total > 0
                  ? `Validar ${n(estimate.total)} números (${usd(estimate.estCostUsd)})`
                  : 'Nada para validar'}
            </Button>
          </>
        )}
        {job && running && (
          <Button onClick={cancel}
color="error"
disabled={cancelling}>
            {cancelling ? 'Deteniendo…' : 'Detener'}
          </Button>
        )}
        {job && (
          <Button variant={running ? 'outlined' : 'contained'}
onClick={onClose}>
            {running ? 'Cerrar (sigue en segundo plano)' : 'Cerrar'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
