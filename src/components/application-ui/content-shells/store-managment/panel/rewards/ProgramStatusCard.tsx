'use client';

import { Box, Button, Stack, Typography } from '@mui/material';
import { kitButton, PanelCard, StatusPill } from '../../panel-kit';

interface Props {
  title: string;
  /** Una línea que dice qué hace el programa. */
  hint: string;
  active: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

/** Estado del programa: qué es, si está andando y el botón para activarlo o pausarlo. */
export default function ProgramStatusCard({ title, hint, active, onToggle, disabled }: Props) {
  return (
    <PanelCard
      sx={{
        flex: '1 1 340px',
        px: 2.25,
        py: 1.75,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Stack
          direction="row"
          flexWrap="wrap"
          alignItems="center"
          gap={1}
        >
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 15, fontWeight: 700 }}
          >
            {title}
          </Typography>
          <StatusPill
            label={active ? 'Activo' : 'En pausa'}
            tone={active ? 'success' : 'neutral'}
          />
        </Stack>
        <Typography sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary', lineHeight: 1.45 }}>
          {hint}
        </Typography>
      </Box>
      <Button
        aria-pressed={active}
        onClick={onToggle}
        disabled={disabled}
        sx={kitButton.outline}
      >
        {active ? 'Pausar' : 'Activar'}
      </Button>
    </PanelCard>
  );
}
