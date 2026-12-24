'use client';

import { alpha, Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import type { FC, ReactNode } from 'react';

/** Mientras baja el código de una sección. */
export const PanelSkeleton: FC = () => (
  <Box p={3}>
    <Skeleton
      variant="rounded"
      height={48}
      sx={{ borderRadius: 2, mb: 2, maxWidth: 420 }}
    />
    <Skeleton
      variant="rounded"
      height={220}
      sx={{ borderRadius: 2 }}
    />
  </Box>
);

/** Mientras carga la tienda. */
export const ContentLoadingSkeleton: FC = () => (
  <Box p={3}>
    <Stack spacing={2.5}>
      <Box
        display="flex"
        alignItems="center"
        gap={2}
      >
        <Skeleton
          variant="circular"
          width={36}
          height={36}
        />
        <Box flex={1}>
          <Skeleton
            variant="text"
            width="28%"
            height={26}
            sx={{ mb: 0.5 }}
          />
          <Skeleton
            variant="text"
            width="45%"
            height={18}
          />
        </Box>
      </Box>
      <Skeleton
        variant="rounded"
        height={110}
        sx={{ borderRadius: 2 }}
      />
      <Box
        display="grid"
        gridTemplateColumns={{ xs: '1fr', sm: 'repeat(3, 1fr)' }}
        gap={2}
      >
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={76}
            sx={{ borderRadius: 2 }}
          />
        ))}
      </Box>
      <Skeleton
        variant="rounded"
        height={220}
        sx={{ borderRadius: 2 }}
      />
    </Stack>
  </Box>
);

interface NoticeProps {
  icon: ReactNode;
  tone?: 'error' | 'warning' | 'info';
  title: string;
  hint: string;
  actionLabel: string;
  onAction: () => void;
}

/**
 * Pantalla completa para cuando la sección no se puede mostrar: no cargó, no
 * existe, el rol no entra o la tienda está desactivada. Siempre dice qué pasó
 * y ofrece una salida.
 */
export const ContentNotice: FC<NoticeProps> = ({
  icon,
  tone = 'info',
  title,
  hint,
  actionLabel,
  onAction,
}) => (
  <Box
    py={8}
    px={4}
    display="flex"
    flexDirection="column"
    alignItems="center"
    justifyContent="center"
    textAlign="center"
    gap={2}
  >
    <Box
      sx={{
        width: 72,
        height: 72,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: (t) => alpha(t.palette[tone].main, 0.12),
        color: `${tone}.main`,
        mb: 1,
        '& .MuiSvgIcon-root': { fontSize: 32 },
      }}
    >
      {icon}
    </Box>
    <Box>
      <Typography
        variant="h6"
        fontWeight={600}
        gutterBottom
      >
        {title}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
      >
        {hint}
      </Typography>
    </Box>
    <Button
      variant="outlined"
      size="small"
      onClick={onAction}
      sx={{ mt: 1 }}
    >
      {actionLabel}
    </Button>
  </Box>
);
