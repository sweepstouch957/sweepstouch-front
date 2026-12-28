'use client';

import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, LinearProgress, Typography } from '@mui/material';
import { useEffect, useReducer } from 'react';
import { stepsDeadline } from './manage-model';

interface Props {
  completed: number;
  total: number;
  createdAt?: string;
}

/** Una línea: cuántos pasos van y cuánto tiempo queda para el resto. */
export default function StepsProgress({ completed, total, createdAt }: Props) {
  // El tiempo que queda avanza aunque nadie toque la página.
  const [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, []);

  const finished = completed >= total;
  const deadline = !finished && createdAt ? stepsDeadline(createdAt) : null;

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.75 }}>
      <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
        {completed} de {total} pasos listos
      </Typography>
      <LinearProgress
        variant="determinate"
        aria-label="Avance de los pasos"
        value={total ? (completed / total) * 100 : 0}
        sx={{ flex: '1 1 120px', maxWidth: 220, height: 6, borderRadius: 3 }}
      />
      {finished && (
        <StatusPill
          label="Todo listo"
          tone="success"
        />
      )}
      {deadline && (
        <>
          <StatusPill
            label={deadline.label}
            tone={deadline.tone}
          />
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{deadline.text}</Typography>
        </>
      )}
    </Box>
  );
}
