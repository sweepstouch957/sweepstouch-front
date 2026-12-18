'use client';

import StoreSweepstakeStats from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/StoreSweepstakeStats';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import BarChartIcon from '@mui/icons-material/BarChart';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ExpandLessRounded from '@mui/icons-material/ExpandLessRounded';
import PeopleIcon from '@mui/icons-material/People';
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Card,
  CircularProgress,
  Collapse,
  Divider,
  Snackbar,
  TextField,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { routes } from 'src/router/routes';
import { tint } from '@/theme/semantic';

type SwOption = { id?: string; _id?: string; name: string; startDate?: string; endDate?: string };

const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString() : '');
const swId = (sw: SwOption) => sw.id || sw._id || '';

/** Buscador de sorteos: escribe parte del nombre (sin importar acentos/mayúsculas) o una fecha. */
function SweepstakePicker({
  options,
  value,
  onChange,
  excludeId,
  placeholder,
  width,
}: {
  options: SwOption[];
  value: string;
  onChange: (id: string) => void;
  excludeId?: string;
  placeholder: string;
  width: number | string;
}) {
  const list = (options || []).filter((o) => swId(o) && swId(o) !== excludeId);
  return (
    <Autocomplete
      size="small"
      options={list}
      value={list.find((o) => swId(o) === value) || null}
      onChange={(_, o) => onChange(o ? swId(o) : '')}
      getOptionLabel={(o) => o.name || ''}
      isOptionEqualToValue={(a, b) => swId(a) === swId(b)}
      filterOptions={(opts, { inputValue }) => {
        const words = norm(inputValue).split(/\s+/).filter(Boolean);
        if (!words.length) return opts;
        return opts.filter((o) => {
          const hay = norm(`${o.name} ${fmt(o.startDate)} ${fmt(o.endDate)}`);
          return words.every((w) => hay.includes(w));
        });
      }}
      renderOption={(props, o) => (
        <li {...props}
key={swId(o)}>
          <Box>
            <Typography variant="body2"
fontWeight={600}>{o.name}</Typography>
            {o.startDate && (
              <Typography variant="caption"
color="text.secondary">
                {fmt(o.startDate)} – {fmt(o.endDate)}
              </Typography>
            )}
          </Box>
        </li>
      )}
      noOptionsText="Ningún sorteo coincide"
      renderInput={(params) => <TextField {...params}
placeholder={placeholder} />}
      sx={{ width, bgcolor: 'background.paper' }}
    />
  );
}

interface ActiveSweepstakeCardProps {
  storeId: string;
}

export const ActiveSweepstakeCard = ({ storeId }: ActiveSweepstakeCardProps) => {
  const queryClient = useQueryClient();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [selectedSweepstakeId, setSelectedSweepstakeId] = useState('');
  const [showStats, setShowStats] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error',
  });

  const { data: sweepstake, isLoading, isError } = useQuery({
    queryKey: ['active-sweepstake', storeId],
    queryFn: () => sweepstakesClient.getSweepstakeByStoreId(storeId, true),
    enabled: !!storeId,
  });

  const { data: allSweepstakes, isLoading: loadingAll } = useSweepstakes({ status: 'in progress' });

  const { mutate: reassign, isPending } = useMutation({
    mutationFn: (newId: string) =>
      sweepstakesClient.reasignSweepstake(sweepstake?._id || '', storeId, newId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-sweepstake', storeId] });
      setSnackbar({ open: true, message: 'Sweepstake reasignado correctamente', severity: 'success' });
      setSelectedSweepstakeId('');
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Error al reasignar sweepstake', severity: 'error' });
    },
  });

  const handleReassign = () => {
    if (selectedSweepstakeId.trim()) reassign(selectedSweepstakeId.trim());
  };

  /** Elegir uno en el desplegable ya es señalarlo: el botón editar lo sigue. */
  const editTargetId = selectedSweepstakeId || sweepstake?._id || sweepstake?.id || '';

  if (isLoading) return <CircularProgress />;

  if (isError || !sweepstake) {
    return (
      <Card sx={{ p: 3, bgcolor: (t) => tint(t, 'primary', 0.06), textAlign: 'center' }}>
        <Typography variant="h6"
fontWeight={700}
color="primary.main"
mb={2}>
          No hay un sweepstake activo
        </Typography>
        <Typography variant="body1"
color="text.secondary"
mb={3}>
          Puedes asignar uno nuevo desde el menú:
        </Typography>
        {loadingAll ? (
          <CircularProgress />
        ) : allSweepstakes?.length > 0 ? (
          <Stack spacing={2}
direction={isMobile ? 'column' : 'row'}
justifyContent="center">
            <SweepstakePicker
              options={allSweepstakes as SwOption[]}
              value={selectedSweepstakeId}
              onChange={setSelectedSweepstakeId}
              placeholder="Busca un sorteo…"
              width={isMobile ? '100%' : 320}
            />
            <Button variant="contained"
color="secondary"
onClick={handleReassign}
disabled={!selectedSweepstakeId}>
              Asignar
            </Button>
          </Stack>
        ) : (
          <Typography color="text.secondary">No hay sorteos disponibles</Typography>
        )}
        <Snackbar
          open={snackbar.open}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          autoHideDuration={4000}
          message={snackbar.message}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          ContentProps={{ sx: { backgroundColor: snackbar.severity === 'success' ? 'success.main' : 'error.main' } }}
        />
      </Card>
    );
  }

  return (
    <Box>
      {/* ── Sweepstake Card ─────────────────────── */}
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
              {new Date(sweepstake.startDate).toLocaleDateString()} to{' '}
              {new Date(sweepstake.endDate).toLocaleDateString()}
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
              options={allSweepstakes as SwOption[]}
              value={selectedSweepstakeId}
              onChange={setSelectedSweepstakeId}
              excludeId={sweepstake?._id || sweepstake?.id}
              placeholder="Cambiar sweepstake: busca por nombre o fecha"
              width={isMobile ? '100%' : 340}
            />

            {selectedSweepstakeId && (
              <Button variant="contained"
color="secondary"
onClick={handleReassign}
disabled={isPending}>
                {isPending ? 'Cambiando...' : 'Guardar'}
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

        <Snackbar
          open={snackbar.open}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          autoHideDuration={4000}
          message={snackbar.message}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          ContentProps={{ sx: { backgroundColor: snackbar.severity === 'success' ? 'success.main' : 'error.main' } }}
        />
      </Card>

      {/* ── Inline Stats Panel (animated expand) ── */}
      <Collapse in={showStats}
unmountOnExit>
        <Box mt={3}>
          <Divider sx={{ mb: 3 }} />
          <StoreSweepstakeStats storeId={storeId}
sweepstakeId={sweepstake._id} />
        </Box>
      </Collapse>
    </Box>
  );
};
