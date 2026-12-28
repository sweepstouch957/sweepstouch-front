'use client';

import {
  AddRounded,
  BarChartRounded,
  CloudDoneOutlined,
  GridViewRounded,
  GroupsOutlined,
  HistoryRounded,
  NotificationsNoneRounded,
  ReceiptLongOutlined,
} from '@mui/icons-material';
import {
  alpha,
  Avatar,
  Box,
  Button,
  Chip,
  Popover,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { PanelCard } from '../store-managment/panel-kit';

const PAGES = [
  { label: 'Ventas', value: 'Cotizaciones', title: 'Panel de ventas', icon: <GridViewRounded /> },
  {
    label: 'Facturas',
    value: 'Facturas',
    title: 'Facturas generadas',
    icon: <ReceiptLongOutlined />,
  },
  { label: 'Clientes', value: 'Directorio', title: 'Clientes', icon: <GroupsOutlined /> },
  { label: 'Actividad', value: 'Historial', title: 'Actividad', icon: <HistoryRounded /> },
  {
    label: 'Reportes',
    value: 'Reporte de campañas',
    title: 'Reporte de campañas',
    icon: <BarChartRounded />,
  },
];

export function SalesNavigation({
  view,
  onView,
  notices,
  onNoticeClick,
}: {
  view: string;
  onView: (view: string) => void;
  notices: string[];
  onNoticeClick?: (index: number) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <Box
      component="header"
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={{ xs: 1.5, lg: 3 }}
        flexWrap="wrap"
        sx={{ px: { xs: 2, md: 4 }, minHeight: (theme) => theme.spacing(7.6) }}
      >
        <Box
          role="img"
          aria-label="Sweepstouch"
          sx={{
            width: { xs: 175, md: 225 },
            aspectRatio: '2047 / 245',
            flexShrink: 0,
            bgcolor: 'primary.main',
            mask: 'url(/client-flow/brand.webp) center / contain no-repeat',
            WebkitMask: 'url(/client-flow/brand.webp) center / contain no-repeat',
          }}
        />
        <Tabs
          value={view}
          onChange={(_, value) => onView(value)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Navegación de ventas"
          sx={{
            order: { xs: 3, md: 0 },
            width: { xs: '100%', md: 'auto' },
            minHeight: (theme) => theme.spacing(7.6),
            '& .MuiTab-root': {
              minHeight: (theme) => theme.spacing(7.6),
              px: { xs: 1, lg: 1.5 },
              minWidth: 0,
            },
          }}
        >
          {PAGES.map((p) => (
            <Tab
              key={p.value}
              value={p.value}
              label={p.label}
              icon={p.icon}
              iconPosition="start"
            />
          ))}
        </Tabs>
        <Stack
          direction="row"
          gap={2}
          alignItems="center"
          sx={{ ml: 'auto', py: 1 }}
        >
          <Button
            variant="outlined"
            size="small"
            color="inherit"
            startIcon={<NotificationsNoneRounded />}
            onClick={(event) => setAnchor(event.currentTarget)}
            endIcon={
              notices.length ? (
                <Chip
                  size="small"
                  color="primary"
                  label={notices.length}
                />
              ) : undefined
            }
          >
            Avisos
          </Button>
          <Stack
            direction="row"
            gap={0.75}
            alignItems="center"
            sx={{ color: 'text.secondary', display: { xs: 'none', lg: 'flex' } }}
          >
            <CloudDoneOutlined fontSize="small" />
            <Typography variant="body2">Flujo de clientes</Typography>
          </Stack>
          <Avatar
            sx={{
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
              color: 'text.primary',
              width: 38,
              height: 38,
            }}
          >
            <Typography variant="subtitle2">ST</Typography>
          </Avatar>
        </Stack>
      </Stack>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack
          spacing={1}
          sx={{ p: 2, maxWidth: 360 }}
        >
          <Typography variant="subtitle2">Avisos internos</Typography>
          {notices.length ? (
            notices.slice(0, 10).map((notice, index) => (
              <Button
                key={`${notice}-${index}`}
                color="inherit"
                size="small"
                sx={{ textAlign: 'left', justifyContent: 'flex-start' }}
                onClick={() => {
                  onNoticeClick?.(index);
                  setAnchor(null);
                }}
              >
                {notice}
              </Button>
            ))
          ) : (
            <Typography
              variant="body2"
              color="text.secondary"
            >
              No tienes avisos pendientes.
            </Typography>
          )}
        </Stack>
      </Popover>
    </Box>
  );
}

export function SalesHero({
  view,
  onCreate,
  disabled,
}: {
  view: string;
  onCreate: () => void;
  disabled?: boolean;
}) {
  return (
    <PanelCard
      hero
      sx={{
        position: 'relative',
        border: 0,
        minHeight: { xs: 174, md: 206 },
        display: 'flex',
        justifyContent: 'center',
        flexDirection: 'column',
        alignItems: 'flex-start',
        px: { xs: 2.5, md: 5 },
        py: 3.4,
        background: (theme) =>
          `linear-gradient(110deg, ${alpha(theme.palette.primary.main, 0.09)}, ${alpha(
            theme.palette.primary.main,
            0.3
          )}), ${theme.palette.common.white}`,
      }}
    >
      <Box
        component="img"
        src="/client-flow/sales-banner.svg"
        alt=""
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: { xs: '-20%', sm: '-5%', md: 0 },
          bottom: 0,
          height: '100%',
          width: 'auto',
          maxWidth: 'none',
          pointerEvents: 'none',
          opacity: { xs: 0.5, md: 1 },
        }}
      />
      <Stack
        spacing={2}
        sx={{ position: 'relative', zIndex: 1 }}
      >
        <Typography
          component="h1"
          variant="h1"
          sx={{
            color: 'common.black',
            letterSpacing: '-0.055em',
            lineHeight: 1.1,
            fontSize: (theme) =>
              `clamp(${theme.typography.h2.fontSize}, 4vw, calc(${theme.typography.h1.fontSize} * 1.4))`,
          }}
        >
          {PAGES.find((p) => p.value === view)?.title || 'Panel de ventas'}
        </Typography>
        <Button
          variant="contained"
          size="large"
          startIcon={<AddRounded />}
          onClick={onCreate}
          disabled={disabled}
          sx={{ alignSelf: 'flex-start', px: 2.5 }}
        >
          Nueva cotización
        </Button>
      </Stack>
    </PanelCard>
  );
}
