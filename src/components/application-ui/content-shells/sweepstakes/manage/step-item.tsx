'use client';

import {
  kitButton,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Box, Button, Collapse, Stack, TextField, Typography, type Theme } from '@mui/material';
import { useId, useState, type ReactNode } from 'react';
import Question, { inputSx } from '../form/question';
import type { STEPS } from './manage-model';
import type { StepPatch } from './use-manage-sweepstake';

interface Props {
  number: number;
  step: (typeof STEPS)[number];
  done: boolean;
  savedNotes?: string;
  open: boolean;
  saving: boolean;
  /** Si el paso, ya listo, se puede volver a poner pendiente. */
  canReopen?: boolean;
  onToggle: () => void;
  onSave: (body: StepPatch) => void;
  /** Lo propio de este paso: un enlace, una imagen. */
  children?: ReactNode;
}

/** Un paso: la fila siempre dice qué es, quién lo hace y cómo va; al tocarla se abre. */
export default function StepItem({
  number,
  step,
  done,
  savedNotes,
  open,
  saving,
  canReopen = false,
  onToggle,
  onSave,
  children,
}: Props) {
  const id = useId();
  const [notes, setNotes] = useState('');

  return (
    <Box
      component="li"
      sx={{
        borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
        '&:last-child': { borderBottom: 0 },
      }}
    >
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-content`}
        onClick={onToggle}
        sx={{
          width: '100%',
          px: { xs: 1.75, sm: 2.25 },
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          border: 0,
          bgcolor: 'transparent',
          color: 'text.primary',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
        }}
      >
        <Typography
          component="span"
          sx={{ width: 20, flexShrink: 0, fontSize: 14, fontWeight: 700, color: 'text.secondary' }}
        >
          {number}
        </Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="span"
            sx={{ display: 'block', fontSize: 14, fontWeight: 700 }}
          >
            {step.label}
          </Typography>
          <Typography
            component="span"
            sx={{ display: 'block', fontSize: 12.5, color: 'text.secondary' }}
          >
            Lo hace: {step.owner}
          </Typography>
        </Box>
        <StatusPill
          label={done ? 'Listo' : 'Pendiente'}
          tone={done ? 'success' : 'neutral'}
        />
        <ExpandMoreRoundedIcon
          fontSize="small"
          sx={{ color: 'text.secondary', transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </Box>

      <Collapse
        in={open}
        id={`${id}-content`}
      >
        <Stack
          gap={2}
          sx={{ pl: { xs: 1.75, sm: 6.75 }, pr: { xs: 1.75, sm: 2.25 }, pb: 2.25, maxWidth: 760 }}
        >
          <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.5 }}>
            {step.hint}
          </Typography>

          {children}

          {savedNotes && (
            <Typography sx={{ fontSize: 13, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              <strong>Nota guardada:</strong> {savedNotes}
            </Typography>
          )}

          {!done && (
            <>
              <Question
                label="Nota"
                help="Algo que el equipo deba saber. Se guarda al marcar el paso como listo."
                htmlFor={`${id}-notes`}
                optional
              >
                <TextField
                  id={`${id}-notes`}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  multiline
                  minRows={2}
                  size="small"
                  fullWidth
                  sx={inputSx}
                />
              </Question>
              <Button
                onClick={() => onSave({ done: true, notes: notes || undefined })}
                disabled={saving}
                sx={{ ...kitButton.outline, alignSelf: 'flex-start' }}
              >
                Marcar como listo
              </Button>
            </>
          )}

          {done && canReopen && (
            <Button
              onClick={() => onSave({ done: false })}
              disabled={saving}
              sx={{ ...kitButton.outline, alignSelf: 'flex-start' }}
            >
              Volver a pendiente
            </Button>
          )}
        </Stack>
      </Collapse>
    </Box>
  );
}
