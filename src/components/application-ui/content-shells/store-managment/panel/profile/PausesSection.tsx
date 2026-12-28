'use client';

import Delete from '@mui/icons-material/Delete';
import { Box, Button, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import React, { useEffect, useRef, useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { StatusPill } from '../../panel-kit';
import { SECTION_TITLE } from './constants';
import { calendarDateLabel, pauseState } from './dates';
import { CardActions, type SectionProps } from './form-fields';
import PauseRangePopover from './PauseRangePopover';
import { cardButton, InfoRow, ProfileCard, Rows } from './profile-card';
import type { ProfileFormValues } from './profile-form';

type Pause = ProfileFormValues['pauseHistory'][number];

/** Lo que este bloque es de verdad: una bitácora. Ningún envío la consulta. */
const RECORD_ONLY_NOTE =
  'Hoy esto es sólo un registro: no detiene los envíos. Para detenerlos hay que desactivar la tienda en Datos.';

const STATE_PILL = {
  current: { label: 'En curso', tone: 'warning' },
  upcoming: { label: 'Programada', tone: 'info' },
} as const;

/** Fila de pausa: el rango, su estado y, si se pasan, los controles de edición. */
function PauseRow({
  pause,
  children,
  onRemove,
}: {
  pause: Pause;
  /** Motivo: texto en lectura, campo en edición. */
  children?: React.ReactNode;
  onRemove?: () => void;
}) {
  const state = pauseState(pause);
  const pill = state === 'past' ? null : STATE_PILL[state];
  const startLabel = calendarDateLabel(pause.startDate);

  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      spacing={1.25}
      sx={{ px: 2.25, py: 1.25 }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          flexWrap="wrap"
          useFlexGap
        >
          <Typography sx={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4 }}>
            {startLabel} → {pause.endDate ? calendarDateLabel(pause.endDate) : 'Sin fecha de fin'}
          </Typography>
          {pill && (
            <StatusPill
              label={pill.label}
              tone={pill.tone}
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
            sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' }, flexShrink: 0 }}
          >
            <Delete sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
}

function PausesEditor({ pickOnOpen }: { pickOnOpen: boolean }) {
  const { control, register } = useFormContext<ProfileFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'pauseHistory' });
  const addButton = useRef<HTMLButtonElement | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  // Se entró con "Agregar pausa": el calendario ya sale abierto.
  useEffect(() => {
    if (pickOnOpen) setAnchorEl(addButton.current);
  }, [pickOnOpen]);

  return (
    <Rows>
      <Box sx={{ px: 2.25, py: 1.25 }}>
        <Button
          ref={addButton}
          onClick={(event) => setAnchorEl(event.currentTarget)}
          sx={cardButton.outline}
        >
          Elegir fechas de la pausa
        </Button>
        {anchorEl && (
          <PauseRangePopover
            anchorEl={anchorEl}
            onClose={() => setAnchorEl(null)}
            // La pausa entra a la lista al elegir el rango; el motivo se escribe en su fila.
            onApply={(startDate, endDate) => append({ startDate, endDate, reason: '' })}
          />
        )}
      </Box>

      {fields.length === 0 && (
        <InfoRow
          label="Pausas"
          empty="Sin pausas registradas"
        />
      )}
      {fields.map((pause, index) => {
        const { ref, ...reasonField } = register(`pauseHistory.${index}.reason`);
        return (
          <PauseRow
            key={pause.id}
            pause={pause}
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
      })}
    </Rows>
  );
}

/** Pausas del servicio: bitácora de las pausas acordadas con la tienda. */
export default function PausesSection({ saved, editing, actions }: SectionProps) {
  const pauses = saved.pauseHistory;
  const [pickOnOpen, setPickOnOpen] = useState(false);

  const open = (withPicker: boolean) => () => {
    setPickOnOpen(withPicker);
    actions.onEdit();
  };

  return (
    <ProfileCard
      title={SECTION_TITLE.pausas}
      hint="Fechas en que la tienda pidió no recibir campañas."
      noteTone="warning"
      note={RECORD_ONLY_NOTE}
      action={
        <CardActions
          {...actions}
          onEdit={open(false)}
          showEdit={pauses.length > 0}
        >
          <Button
            onClick={open(true)}
            disabled={actions.locked}
            sx={cardButton.outline}
          >
            Agregar pausa
          </Button>
        </CardActions>
      }
    >
      {editing ? (
        <PausesEditor pickOnOpen={pickOnOpen} />
      ) : (
        <Rows>
          {pauses.length === 0 ? (
            <InfoRow
              label="Pausas"
              empty="Sin pausas registradas"
            />
          ) : (
            pauses.map((pause, index) => (
              <PauseRow
                key={`${pause.startDate}-${pause.endDate || 'indefinido'}-${pause.reason || ''}-${index}`}
                pause={pause}
              >
                {pause.reason && (
                  <Typography
                    sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25, overflowWrap: 'anywhere' }}
                  >
                    {pause.reason}
                  </Typography>
                )}
              </PauseRow>
            ))
          )}
        </Rows>
      )}
    </ProfileCard>
  );
}
