'use client';

import { routes } from '@/router/routes';
import type { Sweepstakes } from '@/services/sweepstakes.service';
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LocalPlayOutlinedIcon from '@mui/icons-material/LocalPlayOutlined';
import { alpha, Avatar, Box, IconButton, Link, Tooltip, Typography } from '@mui/material';
import NextLink from 'next/link';
import { StatusPill } from '../../store-managment/panel-kit';
import { formatDate } from '../../store-managment/panel/billing/utils/billingFormatters';
import { endingSoon, statusOf, stepsDone, TOTAL_STEPS } from './list-model';

export const manageHref = (s: Sweepstakes) => `/admin/management/sweepstakes/${s.id}/checklist`;
const statsHref = (s: Sweepstakes) => routes.admin.management.sweepstakes.stats(s.id);

/** Imagen, nombre y fechas. El nombre lleva a editarlo. */
export function SweepstakeName({ item }: { item: Sweepstakes }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
      <Avatar
        src={item.image || undefined}
        alt=""
        variant="rounded"
        sx={{ width: 48, height: 48, borderRadius: '12px', bgcolor: 'action.hover', color: 'text.secondary' }}
      >
        <LocalPlayOutlinedIcon fontSize="small" />
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Link
          component={NextLink}
          href={manageHref(item)}
          underline="hover"
          color="text.primary"
          sx={{
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {item.name || 'Sin nombre'}
        </Link>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          {formatDate(item.startDate)} al {formatDate(item.endDate)}
        </Typography>
      </Box>
    </Box>
  );
}

export function SweepstakeStatus({ item }: { item: Sweepstakes }) {
  const { label, tone } = statusOf(item);
  const soon = endingSoon(item);
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
      <StatusPill
        label={label}
        tone={tone}
      />
      {soon && <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: 'warning.dark' }}>{soon}</Typography>}
    </Box>
  );
}

/** Los pasos de preparación que ya están listos. */
export function StepsProgress({ item }: { item: Sweepstakes }) {
  const done = stepsDone(item);
  const complete = done === TOTAL_STEPS;
  return (
    <Box sx={{ minWidth: 96, maxWidth: 140 }}>
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', whiteSpace: 'nowrap' }}>
        {complete ? 'Todo listo' : `${done} de ${TOTAL_STEPS} listos`}
      </Typography>
      <Box
        aria-hidden
        sx={{ mt: 0.5, height: 4, borderRadius: 2, overflow: 'hidden', bgcolor: (t) => alpha(t.palette.text.primary, 0.08) }}
      >
        <Box
          sx={{
            width: `${(done / TOTAL_STEPS) * 100}%`,
            height: '100%',
            bgcolor: complete ? 'success.main' : 'primary.main',
          }}
        />
      </Box>
    </Box>
  );
}

export function SweepstakeActions({ item }: { item: Sweepstakes }) {
  const action = (label: string, href: string, icon: React.ReactNode) => (
    <Tooltip title={label}>
      <IconButton
        component={NextLink}
        href={href}
        aria-label={`${label}: ${item.name}`}
        sx={{ width: 40, height: 40, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
      >
        {icon}
      </IconButton>
    </Tooltip>
  );
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
      {action('Ver resultados', statsHref(item), <BarChartRoundedIcon fontSize="small" />)}
      {action('Editar sorteo', manageHref(item), <EditRoundedIcon fontSize="small" />)}
    </Box>
  );
}
