'use client';

import {
  SweepstakePicker,
  sweepstakeId,
  type SwOption,
} from '@/components/application-ui/active-sweeptake/sweepstake-picker';
import { useActiveSweepstake } from '@/components/application-ui/active-sweeptake/use-active-sweepstake';
import { useConfirm } from '@/components/base/confirm';
import { useSweepstakes } from '@/hooks/fetching/sweepstakes/useSweepstakes';
import CardGiftcardRoundedIcon from '@mui/icons-material/CardGiftcardRounded';
import { Alert, alpha, Avatar, Box, Button, Collapse, Skeleton, Stack, Typography } from '@mui/material';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { routes } from 'src/router/routes';
import { kitButton, PanelCard, StatusPill } from '../../panel-kit';
import { num } from './constants';

const PICKER_ID = 'store-sweepstake-pick';

const shortDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? format(date, 'd MMM yyyy', { locale: es }) : '';
};

/** "Del 1 dic 2026 al 31 dic 2026 · 3,218 participantes", con lo que haya. */
function summaryLine(start?: string, end?: string, participants?: number) {
  const from = shortDate(start);
  const to = shortDate(end);
  const dates = from && to ? `Del ${from} al ${to}` : from ? `Desde el ${from}` : '';
  const people =
    typeof participants === 'number' ? `${num(participants)} participantes` : '';
  return [dates, people].filter(Boolean).join(' · ');
}

/** Etiqueta visible + buscador + una línea de ayuda. */
function PickerField({
  label,
  help,
  children,
}: {
  label: string;
  help: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ flex: '999 1 300px', minWidth: 0 }}>
      <Typography
        component="label"
        htmlFor={PICKER_ID}
        sx={{ display: 'block', fontSize: 13, fontWeight: 700, mb: 0.75 }}
      >
        {label}
      </Typography>
      {children}
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.75 }}>{help}</Typography>
    </Box>
  );
}

interface Props {
  storeId: string;
}

/**
 * Tarjeta "Sorteo activo" del panel de tienda: qué sorteo corre, editarlo y
 * cambiarlo por otro (con confirmación). Sin sorteo, ofrece asignar uno.
 */
export function ActiveSweepstakeCard({ storeId }: Props) {
  const confirm = useConfirm();
  const [selectedId, setSelectedId] = useState('');
  const [swapOpen, setSwapOpen] = useState(false);

  const { sweepstake, currentId, isLoading, loadFailed, retry, isRetrying, reassign } =
    useActiveSweepstake(storeId);
  const { data: allSweepstakes, isLoading: loadingAll } = useSweepstakes({ status: 'in progress' });
  const options = (allSweepstakes ?? []) as SwOption[];

  const applySelection = () =>
    reassign.mutate(selectedId, {
      onSuccess: () => {
        setSelectedId('');
        setSwapOpen(false);
      },
    });

  /** Cambiar el sorteo saca a la tienda del actual: se confirma con los dos nombres a la vista. */
  const handleChange = () => {
    if (!selectedId || !sweepstake) return;
    void confirm({
      title: '¿Cambiar el sorteo de la tienda?',
      description: 'Los registros nuevos de la tienda entrarán al sorteo nuevo.',
      details: [
        ['Sorteo actual', sweepstake.name],
        ['Sorteo nuevo', options.find((o) => sweepstakeId(o) === selectedId)?.name ?? '—'],
      ],
      confirmLabel: 'Cambiar sorteo',
    }).then((ok) => ok && applySelection());
  };

  if (isLoading) {
    return (
      <Skeleton
        variant="rounded"
        height={104}
        sx={{ borderRadius: '18px' }}
      />
    );
  }

  // Fallo de carga: no se sabe si la tienda tiene sorteo, así que no se ofrece asignar otro.
  if (loadFailed) {
    return (
      <Alert
        severity="error"
        action={
          <Button
            color="inherit"
            size="small"
            disabled={isRetrying}
            onClick={() => retry()}
          >
            {isRetrying ? 'Cargando…' : 'Reintentar'}
          </Button>
        }
      >
        No se pudo cargar el sorteo de esta tienda. Reintenta antes de asignar uno: puede que ya
        tenga un sorteo activo.
      </Alert>
    );
  }

  if (!sweepstake) {
    return (
      <PanelCard sx={{ p: 2.25, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 1.5 }}>
        <Box sx={{ flex: '1 1 100%' }}>
          <StatusPill label="Sin sorteo" />
          <Typography
            component="h2"
            sx={{ fontSize: 15, fontWeight: 700, mt: 0.75 }}
          >
            No hay un sorteo activo
          </Typography>
        </Box>
        {loadingAll ? (
          <Skeleton
            variant="rounded"
            height={40}
            sx={{ flex: '1 1 300px' }}
          />
        ) : options.length === 0 ? (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            No hay sorteos disponibles. Crea uno en Sorteos y vuelve para asignarlo.
          </Typography>
        ) : (
          <>
            <PickerField
              label="Sorteo para esta tienda"
              help="Los clientes que se registren en la tienda entran a este sorteo."
            >
              <SweepstakePicker
                id={PICKER_ID}
                options={options}
                value={selectedId}
                onChange={setSelectedId}
                placeholder="Busca por nombre o fecha…"
                width="100%"
                disabled={reassign.isPending}
              />
            </PickerField>
            <Button
              onClick={applySelection}
              disabled={!selectedId || reassign.isPending}
              sx={kitButton.primary}
            >
              {reassign.isPending ? 'Asignando…' : 'Asignar'}
            </Button>
          </>
        )}
      </PanelCard>
    );
  }

  return (
    <Stack gap={1.5}>
      <PanelCard sx={{ p: 2.25, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Avatar
          src={sweepstake.image || undefined}
          alt=""
          variant="rounded"
          sx={{
            width: 64,
            height: 64,
            borderRadius: '14px',
            bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
            color: 'primary.main',
          }}
        >
          <CardGiftcardRoundedIcon />
        </Avatar>

        <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
          <StatusPill
            label="Sorteo activo"
            tone="success"
          />
          <Typography
            component="h2"
            sx={{ fontSize: 15, fontWeight: 700, mt: 0.5, wordBreak: 'break-word' }}
          >
            {sweepstake.name}
          </Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.25 }}>
            {summaryLine(sweepstake.startDate, sweepstake.endDate, sweepstake.participants)}
          </Typography>
        </Box>

        <Stack
          direction="row"
          flexWrap="wrap"
          gap={1.25}
        >
          <Button
            component={Link}
            href={routes.admin.management.sweepstakes.edit(currentId)}
            sx={kitButton.outline}
          >
            Editar sorteo
          </Button>
          <Button
            aria-expanded={swapOpen}
            onClick={() => setSwapOpen((open) => !open)}
            sx={kitButton.outline}
          >
            Cambiar de sorteo
          </Button>
        </Stack>
      </PanelCard>

      <Collapse
        in={swapOpen}
        unmountOnExit
      >
        <PanelCard
          sx={{
            p: 2.25,
            borderColor: 'primary.main',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            gap: 1.5,
          }}
        >
          <PickerField
            label="Sorteo nuevo para esta tienda"
            help="La tienda sale del sorteo actual y sus QR pasan al nuevo. Pide confirmación antes de cambiar."
          >
            <SweepstakePicker
              id={PICKER_ID}
              options={options}
              value={selectedId}
              onChange={setSelectedId}
              excludeId={currentId}
              placeholder="Busca por nombre o fecha…"
              width="100%"
              disabled={reassign.isPending}
            />
          </PickerField>
          {/* Corregir el nombre o la fecha del que se va a asignar, sin salir a buscarlo. */}
          {selectedId && (
            <Button
              component={Link}
              href={routes.admin.management.sweepstakes.edit(selectedId)}
              sx={kitButton.outline}
            >
              Editar el seleccionado
            </Button>
          )}
          <Button
            onClick={handleChange}
            disabled={!selectedId || reassign.isPending}
            sx={kitButton.primary}
          >
            {reassign.isPending ? 'Cambiando…' : 'Cambiar sorteo'}
          </Button>
        </PanelCard>
      </Collapse>
    </Stack>
  );
}

export default ActiveSweepstakeCard;
