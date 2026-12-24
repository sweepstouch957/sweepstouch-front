'use client';

import type { CampaignHoldStatus, Store } from '@/services/store.service';
import {
  Box,
  Button,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { kitButton, PanelCard, StatusPill } from '../../panel-kit';
import { num } from '../sweepstakes/constants';
import { panelTableSx } from '../sweepstakes/panel-table';
import { useCampaignHold } from './use-campaign-hold';

const SINCE_ID = 'campaign-hold-since';

const smallButton = { minHeight: 32, px: 1.5, fontSize: 12.5 } as const;

interface HeldTableProps {
  rows: CampaignHoldStatus['sweepstakes'];
  disabled: boolean;
  onRelease: (id: string, name: string, count: number) => void;
  onPauseAgain: (id: string) => void;
}

/** Los sorteos con números en pausa: se puede habilitar uno sin apagar la pausa. */
function HeldSweepstakesTable({ rows, disabled, onRelease, onPauseAgain }: HeldTableProps) {
  return (
    <TableContainer>
      <Table sx={{ minWidth: 480, ...panelTableSx }}>
        <TableHead>
          <TableRow>
            <TableCell>Sorteo</TableCell>
            <TableCell align="right">Números</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell
              align="right"
              aria-label="Acción"
            />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell
                component="th"
                scope="row"
                sx={{ fontWeight: 700 }}
              >
                {row.name}
              </TableCell>
              <TableCell
                align="right"
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {num(row.count)}
              </TableCell>
              <TableCell>
                <StatusPill
                  label={row.released ? 'Habilitado' : 'En pausa'}
                  tone={row.released ? 'success' : 'warning'}
                />
              </TableCell>
              <TableCell align="right">
                {row.released ? (
                  <Button
                    disabled={disabled}
                    onClick={() => onPauseAgain(row.id)}
                    sx={{ ...kitButton.outline, ...smallButton }}
                  >
                    Volver a pausar
                  </Button>
                ) : (
                  <Button
                    disabled={disabled}
                    onClick={() => onRelease(row.id, row.name, row.count)}
                    sx={{ ...kitButton.outline, ...smallButton }}
                  >
                    Habilitar
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/** Bloque "Pausar campañas a los nuevos registros" de Captación. */
export default function CampaignHoldCard({ store }: { store: Store }) {
  const hold = useCampaignHold(store);
  const busy = hold.isSaving || hold.isLoading;

  const pillLabel = !hold.active
    ? 'Apagada'
    : hold.held === undefined
      ? 'Prendida'
      : `${num(hold.held)} en pausa`;

  return (
    <PanelCard>
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={2}
        sx={{ px: 2.25, py: 2 }}
      >
        <Box sx={{ flex: '999 1 340px', minWidth: 0 }}>
          <Stack
            direction="row"
            flexWrap="wrap"
            alignItems="center"
            gap={1.25}
          >
            <Typography
              component="h2"
              sx={{ fontSize: 14.5, fontWeight: 700 }}
            >
              Pausar campañas a los nuevos registros
            </Typography>
            <StatusPill
              label={pillLabel}
              tone={hold.active ? 'warning' : 'neutral'}
            />
          </Stack>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.5, lineHeight: 1.5 }}>
            Quien se registre desde la fecha elegida no recibe campañas hasta que lo habilites. Sirve
            para un evento o una base que aún no se revisa. El mensaje de confirmación sí le llega.
          </Typography>
        </Box>

        <Box sx={{ flex: '1 1 170px', minWidth: 0 }}>
          <Typography
            component="label"
            htmlFor={SINCE_ID}
            sx={{ display: 'block', fontSize: 13, fontWeight: 700, mb: 0.75 }}
          >
            Desde
          </Typography>
          <TextField
            id={SINCE_ID}
            size="small"
            type="date"
            fullWidth
            value={hold.since}
            onChange={(e) => hold.setSince(e.target.value)}
            disabled={hold.active || hold.isSaving}
            helperText={hold.active ? 'Para cambiarla, habilita a todos y vuelve a activar.' : undefined}
          />
        </Box>

        <Button
          aria-pressed={hold.active}
          disabled={busy || !hold.since}
          onClick={hold.active ? hold.turnOff : hold.turnOn}
          sx={kitButton.outline}
        >
          {hold.active ? 'Habilitar a todos' : 'Activar pausa'}
        </Button>
      </Stack>

      {hold.active && (
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
          {hold.isLoading ? (
            <Box sx={{ px: 2.25, py: 2 }}>
              <Skeleton
                variant="rounded"
                height={72}
              />
            </Box>
          ) : hold.sweepstakes.length === 0 ? (
            <Typography sx={{ px: 2.25, py: 1.75, fontSize: 13, color: 'text.secondary' }}>
              Todavía nadie se registró desde esa fecha.
            </Typography>
          ) : (
            <HeldSweepstakesTable
              rows={hold.sweepstakes}
              disabled={hold.isSaving}
              onRelease={hold.release}
              onPauseAgain={hold.pauseAgain}
            />
          )}
        </Box>
      )}
    </PanelCard>
  );
}
