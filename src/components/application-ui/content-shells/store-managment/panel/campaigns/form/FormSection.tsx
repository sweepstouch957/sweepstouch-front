'use client';

import { Avatar, Box, Card, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

/** Tarjeta numerada del formulario: el número dice en qué paso va y cuántos faltan. */
export default function FormSection({
  step,
  title,
  hint,
  action,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  /** Botón o chip a la derecha del título. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card
      component="section"
      variant="outlined"
      sx={{ p: { xs: 2, sm: 3 } }}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={1.5}
        sx={{ mb: 2.5 }}
      >
        <Avatar
          sx={{
            width: 30,
            height: 30,
            fontSize: 14,
            fontWeight: 800,
            bgcolor: 'text.primary',
            color: 'background.paper',
          }}
        >
          {step}
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="subtitle1"
            fontWeight={800}
            lineHeight={1.25}
          >
            {title}
          </Typography>
          {hint && (
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {hint}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </Card>
  );
}
