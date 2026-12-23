import {
  CheckCircleOutlineRounded,
  DescriptionOutlined,
  EditOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { alpha, Box, ButtonBase, Stack, Typography } from '@mui/material';
import { PanelCard } from '../store-managment/panel-kit';
import { Deal, money, status, total } from './model';

const METRICS = [
  { label: 'En proceso', tone: 'info', icon: <DescriptionOutlined /> },
  { label: 'En revisión', tone: 'warning', icon: <VisibilityOutlined /> },
  { label: 'En firma', tone: 'primary', icon: <EditOutlined /> },
  { label: 'Aceptado', tone: 'success', icon: <CheckCircleOutlineRounded /> },
] as const;

export default function SalesMetrics({
  deals,
  filter,
  onFilter,
  summary,
}: {
  deals: Deal[];
  filter: string;
  onFilter: (value: string) => void;
  summary?: Record<string, { count: number; total: number }>;
}) {
  return (
    <PanelCard
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        py: 2.1,
      }}
    >
      {METRICS.map(({ label, tone, icon }, index) => {
        const rows = deals.filter((deal) => status(deal) === label);
        return (
          <ButtonBase
            key={label}
            aria-pressed={filter === label}
            onClick={() => onFilter(filter === label ? 'Todos' : label)}
            sx={{
              justifyContent: 'flex-start',
              textAlign: 'left',
              gap: { xs: 1, md: 1.6 },
              px: { xs: 2, lg: 3 },
              py: 0.5,
              borderLeft: { xs: index % 2 ? 1 : 0, md: index ? 1 : 0 },
              borderColor: 'divider',
              bgcolor: (theme) =>
                filter === label ? alpha(theme.palette[tone].main, 0.07) : 'transparent',
            }}
          >
            <Box
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: 46,
                height: 46,
                flexShrink: 0,
                alignSelf: 'flex-start',
                borderRadius: 1.5,
                bgcolor: (theme) => alpha(theme.palette[tone].main, 0.12),
                color: `${tone}.main`,
              }}
            >
              {icon}
            </Box>
            <Stack spacing={0.4}>
              <Typography variant="subtitle2">{label}</Typography>
              <Typography
                variant="h2"
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {summary?.[label]?.count ?? rows.length}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {money(summary?.[label]?.total ?? rows.reduce((sum, deal) => sum + total(deal), 0))}
              </Typography>
            </Stack>
          </ButtonBase>
        );
      })}
    </PanelCard>
  );
}
