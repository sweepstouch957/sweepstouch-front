'use client';

import type { Campaing } from '@/models/campaing';
import { tint, tintBorder } from '@/theme/semantic';
import { DeleteRounded, Edit, OpenInNewRounded } from '@mui/icons-material';
import {
  alpha,
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import numeral from 'numeral';
import { memo } from 'react';
import {
  CampaignStatusChip,
  deliveryPctOf,
  getRateColor,
  nyStart,
  openStore,
  platformColors,
} from './campaign-constants';
import { isMixed } from './MixedRcsSummary';

interface CampaignCardProps {
  campaign: Campaing;
  /** En el panel de una tienda todas las campañas son de ella: el nombre sobra. */
  showStore: boolean;
  onStats: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (campaign: Campaing) => void;
}

/** Tarjeta de una campaña: título, estado, métricas y fecha de envío (hora de Nueva York). */
function CampaignCard({ campaign, showStore, onStats, onEdit, onDelete }: CampaignCardProps) {
  const theme = useTheme();
  const audience = campaign?.audience ?? 0;
  const rate = deliveryPctOf(campaign);
  const rateColor = getRateColor(theme, rate);
  const start = nyStart(campaign.startDate);
  const platformColor =
    platformColors(theme)[campaign.platform || ''] ?? theme.palette.text.secondary;

  return (
    <Card
      elevation={0}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        transition: 'border-color 0.2s, background-color 0.2s',
        '&:hover': {
          borderColor: tintBorder(theme, 'primary'),
          bgcolor: tint(theme, 'primary', 0.04),
        },
      }}
    >
      {/* Barra con el color de la tasa de entrega */}
      <Box sx={{ height: 3, bgcolor: rateColor }} />

      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="flex-start"
          mb={1.25}
        >
          <Avatar
            src={campaign.store?.image}
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              flexShrink: 0,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: 'divider',
            }}
            onClick={() => openStore(campaign)}
          />
          <Box
            flex={1}
            minWidth={0}
          >
            {/* El título es lo que distingue una campaña de otra; la tienda va debajo. */}
            <Typography
              variant="subtitle2"
              fontWeight={800}
              sx={{
                fontSize: 13,
                lineHeight: 1.25,
                whiteSpace: 'normal',
                overflowWrap: 'break-word',
              }}
            >
              {campaign.title || 'Sin título'}
            </Typography>
            {showStore && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ cursor: 'pointer', display: 'block', overflowWrap: 'break-word' }}
                onClick={() => openStore(campaign)}
              >
                {campaign.store?.name || '-'}
              </Typography>
            )}
            <Stack
              direction="row"
              spacing={0.5}
              flexWrap="wrap"
              useFlexGap
              mt={0.4}
            >
              <Chip
                size="small"
                label={campaign.type}
                color={isMixed(campaign) ? 'primary' : 'default'}
                variant={isMixed(campaign) ? 'filled' : 'outlined'}
                sx={{ fontWeight: 700, height: 20, fontSize: 10 }}
              />
              <CampaignStatusChip status={campaign.status} />
              {campaign.platform && (
                <Chip
                  size="small"
                  label={campaign.platform}
                  sx={{
                    height: 20,
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    bgcolor: alpha(platformColor, 0.12),
                    color: platformColor,
                  }}
                />
              )}
            </Stack>
          </Box>
        </Stack>

        <Stack
          direction="row"
          spacing={0}
          sx={{
            bgcolor: (t) => alpha(t.palette.text.primary, 0.04),
            borderRadius: 2,
            p: 1,
            mb: 1.25,
          }}
          divider={<Box sx={{ width: '1px', bgcolor: 'divider', mx: 1 }} />}
        >
          <Metric
            label="Audiencia"
            value={audience.toLocaleString()}
          />
          <Metric
            label="Costo"
            value={numeral(campaign.cost || 0).format('$0,0.00')}
          />
          <Metric
            label="Entrega"
            value={`${rate}%`}
            color={rateColor}
          />
        </Stack>

        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          mb={1.25}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
          >
            {start?.day ?? '-'}
          </Typography>
          {start && (
            <Chip
              size="small"
              label={`${start.time} NY`}
              sx={{
                height: 18,
                fontSize: 10,
                fontWeight: 600,
                bgcolor: (t) => alpha(t.palette.info.main, 0.1),
                color: 'info.main',
              }}
            />
          )}
        </Stack>

        <Stack
          direction="row"
          spacing={0.5}
          justifyContent="flex-end"
        >
          <Tooltip title="Ver estadísticas">
            <IconButton
              size="small"
              color="info"
              aria-label="Ver estadísticas"
              onClick={() => onStats(campaign._id)}
            >
              <OpenInNewRounded sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
          {campaign.status !== 'completed' && (
            <Tooltip title="Editar">
              <IconButton
                size="small"
                color="primary"
                aria-label="Editar campaña"
                onClick={() => onEdit(campaign._id)}
              >
                <Edit sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
          {campaign.status === 'scheduled' && (
            <Tooltip title="Eliminar">
              <IconButton
                size="small"
                color="error"
                aria-label="Eliminar campaña"
                onClick={() => onDelete(campaign)}
              >
                <DeleteRounded sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Box
      flex={1}
      textAlign="center"
    >
      <Typography
        variant="caption"
        color="text.disabled"
        display="block"
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        fontWeight={color ? 800 : 700}
        fontSize={color ? 13 : 12}
        sx={{ color }}
      >
        {value}
      </Typography>
    </Box>
  );
}

export default memo(CampaignCard);

export function SkeletonCampaignCard() {
  return (
    <Card
      elevation={0}
      sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}
    >
      <Box sx={{ height: 3, bgcolor: 'action.selected' }} />
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="flex-start"
          mb={1.25}
        >
          <Skeleton
            variant="rounded"
            width={38}
            height={38}
            sx={{ borderRadius: 1.5, flexShrink: 0 }}
          />
          <Box flex={1}>
            <Skeleton
              width="70%"
              height={18}
            />
            <Stack
              direction="row"
              spacing={0.5}
              mt={0.5}
            >
              <Skeleton
                variant="rounded"
                width={44}
                height={20}
                sx={{ borderRadius: 1 }}
              />
              <Skeleton
                variant="rounded"
                width={68}
                height={20}
                sx={{ borderRadius: 1 }}
              />
            </Stack>
          </Box>
        </Stack>
        <Skeleton
          variant="rounded"
          height={52}
          sx={{ borderRadius: 2, mb: 1.25 }}
        />
        <Skeleton
          width="40%"
          height={16}
          sx={{ mb: 1.25 }}
        />
        <Stack
          direction="row"
          justifyContent="flex-end"
          spacing={0.5}
        >
          <Skeleton
            variant="circular"
            width={30}
            height={30}
          />
          <Skeleton
            variant="circular"
            width={30}
            height={30}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}
