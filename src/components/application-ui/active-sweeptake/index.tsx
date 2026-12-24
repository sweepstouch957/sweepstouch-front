'use client';

import StoreSweepstakeStats from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/StoreSweepstakeStats';
import { useConfirm } from '@/components/base/confirm';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import { tint } from '@/theme/semantic';
import BarChartIcon from '@mui/icons-material/BarChart';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import ExpandLessRounded from '@mui/icons-material/ExpandLessRounded';
import PeopleIcon from '@mui/icons-material/People';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CircularProgress,
  Collapse,
  Divider,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import Link from 'next/link';
import { useState } from 'react';
import { routes } from 'src/router/routes';
import { formatSweepstakeDate, SweepstakePicker, sweepstakeId, type SwOption } from './sweepstake-picker';
import { useActiveSweepstake } from './use-active-sweepstake';

interface ActiveSweepstakeCardProps {
  storeId: string;
}

export const ActiveSweepstakeCard = ({ storeId }: ActiveSweepstakeCardProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const confirm = useConfirm();

  const [selectedSweepstakeId, setSelectedSweepstakeId] = useState('');
  const [showStats, setShowStats] = useState(false);

  const { sweepstake, currentId, isLoading, loadFailed, retry, isRetrying, reassign } =
    useActiveSweepstake(storeId);
  const { data: allSweepstakes, isLoading: loadingAll } = useSweepstakes({ status: 'in progress' });
  const options = (allSweepstakes ?? []) as SwOption[];

  const applySelection = () =>
    reassign.mutate(selectedSweepstakeId, { onSuccess: () => setSelectedSweepstakeId('') });

  /** Cambiar el sorteo saca a la tienda del actual: se confirma con los dos nombres a la vista. */
  const handleChange = () => {
    if (!selectedSweepstakeId || !sweepstake) return;
    void confirm({
      title: '¿Cambiar el sorteo de la tienda?',
      description: 'Los registros nuevos de la tienda entrarán al sorteo nuevo.',
      details: [
        ['Sorteo actual', sweepstake.name],
        ['Sorteo nuevo', options.find((o) => sweepstakeId(o) === selectedSweepstakeId)?.name ?? '—'],
      ],
      confirmLabel: 'Cambiar sorteo',
    }).then((ok) => ok && applySelection());
  };

  if (isLoading) return <CircularProgress />;

  // Fallo de carga: no se sabe si la tienda tiene sorteo, así que no se ofrece asignar otro.
  if (loadFailed) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit"
size="small"
disabled={isRetrying}
onClick={() => retry()}>
            {isRetrying ? 'Cargando…' : 'Reintentar'}
          </Button>
        }
      >
        No se pudo cargar el sorteo de esta tienda. Reintenta antes de asignar uno: puede que ya tenga
        un sorteo activo.
      </Alert>
    );
  }

  if (!sweepstake) {
    return (
      <Card sx={{ p: 3, bgcolor: (t) => tint(t, 'primary', 0.06), textAlign: 'center' }}>
        <Typography variant="h6"
fontWeight={700}
color="primary.main"
mb={2}>
          No hay un sorteo activo
        </Typography>
        <Typography variant="body1"
color="text.secondary"
mb={3}>
          Puedes asignar uno desde el menú:
        </Typography>
        {loadingAll ? (
          <CircularProgress />
        ) : options.length > 0 ? (
          <Stack spacing={2}
direction={isMobile ? 'column' : 'row'}
justifyContent="center">
            <SweepstakePicker
              options={options}
              value={selectedSweepstakeId}
              onChange={setSelectedSweepstakeId}
              placeholder="Busca un sorteo…"
              width={isMobile ? '100%' : 320}
              disabled={reassign.isPending}
            />
            <Button
              variant="contained"
              color="secondary"
              onClick={applySelection}
              disabled={!selectedSweepstakeId || reassign.isPending}
            >
              {reassign.isPending ? 'Asignando…' : 'Asignar'}
            </Button>
          </Stack>
        ) : (
          <Typography color="text.secondary">No hay sorteos disponibles</Typography>
        )}
      </Card>
    );
  }

  /** Elegir uno en el desplegable ya es señalarlo: el botón editar lo sigue. */
  const editTargetId = selectedSweepstakeId || currentId;

  return (
    <Box>
      <Card
        sx={{
          p: 2,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: 3,
        }}
      >
        <Avatar
          src={sweepstake.image}
          alt={sweepstake.name}
          variant="rounded"
          sx={{ width: isMobile ? '100%' : 120, height: isMobile ? 180 : 120, borderRadius: 3, objectFit: 'cover' }}
        />

        <Box flex={1}>
          <Typography variant="h6"
fontWeight="bold"
color="info.dark"
mb={1}>
            {sweepstake.name}
          </Typography>

          <Stack direction="row"
alignItems="center"
spacing={1}
mb={0.5}>
            <CalendarMonthIcon sx={{ color: 'primary.main' }} />
            <Typography variant="body2"
color="text.secondary">
              {formatSweepstakeDate(sweepstake.startDate)} al {formatSweepstakeDate(sweepstake.endDate)}
            </Typography>
          </Stack>

          <Stack direction="row"
alignItems="center"
spacing={1}>
            <PeopleIcon sx={{ color: 'primary.main' }} />
            <Typography variant="body2"
color="text.secondary">
              Participantes: <strong>{sweepstake.participants}</strong>
            </Typography>
          </Stack>

          <Stack direction={isMobile ? 'column' : 'row'}
spacing={2}
mt={3}
flexWrap="wrap">
            <SweepstakePicker
              options={options}
              value={selectedSweepstakeId}
              onChange={setSelectedSweepstakeId}
              excludeId={currentId}
              placeholder="Cambiar sorteo: busca por nombre o fecha"
              width={isMobile ? '100%' : 340}
              disabled={reassign.isPending}
            />

            {selectedSweepstakeId && (
              <Button variant="contained"
color="secondary"
onClick={handleChange}
disabled={reassign.isPending}>
                {reassign.isPending ? 'Cambiando…' : 'Cambiar sorteo'}
              </Button>
            )}

            {/* Editar el sorteo, no sólo cambiar cuál está asignado. Apunta al
                que está seleccionado en el desplegable si hay uno; si no, al
                activo. Así se corrige un nombre o una fecha sin salir a buscar
                el sorteo al listado. */}
            <Button
              component={Link}
              href={routes.admin.management.sweepstakes.edit(editTargetId)}
              variant="outlined"
              color="secondary"
              startIcon={<EditRoundedIcon />}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
            >
              {selectedSweepstakeId ? 'Editar el seleccionado' : 'Editar sorteo'}
            </Button>

            <Button
              variant={showStats ? 'contained' : 'outlined'}
              color="primary"
              startIcon={showStats ? <ExpandLessRounded /> : <BarChartIcon />}
              sx={{ ml: isMobile ? 0 : 'auto', textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
              onClick={() => setShowStats((v) => !v)}
            >
              {showStats ? 'Ocultar estadísticas' : 'Ver estadísticas'}
            </Button>
          </Stack>
        </Box>
      </Card>

      <Collapse in={showStats}
unmountOnExit>
        <Box mt={3}>
          <Divider sx={{ mb: 3 }} />
          <StoreSweepstakeStats storeId={storeId}
sweepstakeId={currentId} />
        </Box>
      </Collapse>
    </Box>
  );
};
