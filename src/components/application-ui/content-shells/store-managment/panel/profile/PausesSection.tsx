'use client';

import AddCircle from '@mui/icons-material/AddCircle';
import Delete from '@mui/icons-material/Delete';
import PauseCircleRounded from '@mui/icons-material/PauseCircleRounded';
import {
  alpha,
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import React, { useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { EmptyBlock, PanelCard, panelDivider, SectionHeader } from '../../panel-kit';
import { calendarDateLabel, pauseState } from './dates';
import type { SectionProps } from './form-fields';
import PauseRangePopover from './PauseRangePopover';
import type { ProfileFormValues } from './profile-form';

type Pause = ProfileFormValues['pauseHistory'][number];

/** Lo que este bloque es de verdad: una bitácora. Ningún envío la consulta. */
const RECORD_ONLY_NOTE = 'Es sólo un registro: no detiene el envío de campañas.';

const STATE_CHIP = {
  current: { label: 'En curso', tone: 'warning' },
  upcoming: { label: 'Programada', tone: 'info' },
} as const;

/** Fila de pausa: el rango, su estado y, si se pasan, los controles de edición. */
function PauseRow({
  pause,
  first,
  children,
  onRemove,
}: {
  pause: Pause;
  first: boolean;
  /** Motivo: texto en lectura, campo en edición. */
  children?: React.ReactNode;
  onRemove?: () => void;
}) {
  const theme = useTheme();
  const state = pauseState(pause);
  const chip = state === 'past' ? null : STATE_CHIP[state];
  const startLabel = calendarDateLabel(pause.startDate);

  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      spacing={1.5}
      sx={{ py: 1.5, borderTop: first ? 'none' : `1px solid ${panelDivider(theme)}` }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          flexWrap="wrap"
          useFlexGap
        >
          <Typography
            fontWeight={600}
            fontSize={13}
          >
            {startLabel} → {pause.endDate ? calendarDateLabel(pause.endDate) : 'Indefinido'}
          </Typography>
          {chip && (
            <Chip
              label={chip.label}
              size="small"
              sx={{
                height: 18,
                fontSize: 10,
                fontWeight: 700,
                color: `${chip.tone}.dark`,
                bgcolor: alpha(
                  theme.palette[chip.tone].main,
                  theme.palette.mode === 'dark' ? 0.2 : 0.12
                ),
              }}
            />
          )}
        </Stack>
        {children}
      </Box>
      {onRemove && (
        <Tooltip title="Eliminar pausa">
          <IconButton
            size="small"
            aria-label={`Eliminar pausa iniciada el ${startLabel}`}
            onClick={onRemove}
            sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' }, flexShrink: 0 }}
          >
            <Delete sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
}

function PausesEditor() {
  const { control, register } = useFormContext<ProfileFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'pauseHistory' });
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  return (
    <>
      <Button
        variant="outlined"
        fullWidth
        startIcon={<AddCircle />}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 40, mb: 1 }}
      >
        Agregar pausa
      </Button>
      {anchorEl && (
        <PauseRangePopover
          anchorEl={anchorEl}
          onClose={() => setAnchorEl(null)}
          // La pausa entra a la lista al elegir el rango; el motivo se escribe en su fila.
          onApply={(startDate, endDate) => append({ startDate, endDate, reason: '' })}
        />
      )}

      {fields.length === 0 ? (
        <Typography
          color="text.disabled"
          sx={{ fontSize: 12.5, py: 1.5 }}
        >
          Sin pausas registradas.
        </Typography>
      ) : (
        fields.map((pause, index) => {
          const { ref, ...reasonField } = register(`pauseHistory.${index}.reason`);
          return (
            <PauseRow
              key={pause.id}
              pause={pause}
              first={false}
              onRemove={() => remove(index)}
            >
              <TextField
                size="small"
                fullWidth
                label="Motivo"
                placeholder="Remodelación, pausa de invierno…"
                inputRef={ref}
                {...reasonField}
                // No controlado: la etiqueta no se entera del valor, así que va siempre arriba.
                InputLabelProps={{ shrink: true }}
                sx={{ mt: 1.25 }}
              />
            </PauseRow>
          );
        })
      )}
    </>
  );
}

/** Pausas del servicio: bitácora de las pausas acordadas con la tienda. */
export default function PausesSection({ saved, editing, action }: SectionProps) {
  const pauses = saved.pauseHistory;

  return (
    <PanelCard>
      <SectionHeader
        icon={<PauseCircleRounded sx={{ fontSize: 18, color: 'text.secondary' }} />}
        title="Pausas del servicio"
        count={pauses.length}
        hint="Sólo registro"
        action={action}
      />
      <Box sx={{ p: { xs: 2, sm: 2.25 } }}>
        {editing ? (
          <>
            <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 1.25 }}>
              {RECORD_ONLY_NOTE}
            </Typography>
            <PausesEditor />
          </>
        ) : pauses.length === 0 ? (
          <EmptyBlock
            title="Sin pausas registradas"
            hint={`Anota aquí las pausas acordadas con la tienda. ${RECORD_ONLY_NOTE}`}
          />
        ) : (
          <>
            <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.5 }}>
              {RECORD_ONLY_NOTE}
            </Typography>
            {pauses.map((pause, index) => (
              <PauseRow
                key={`${pause.startDate}-${pause.endDate || 'indefinido'}-${pause.reason || ''}-${index}`}
                pause={pause}
                first={index === 0}
              >
                {pause.reason && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontSize: 12.5, mt: 0.25, overflowWrap: 'anywhere' }}
                  >
                    {pause.reason}
                  </Typography>
                )}
              </PauseRow>
            ))}
          </>
        )}
      </Box>
    </PanelCard>
  );
}
