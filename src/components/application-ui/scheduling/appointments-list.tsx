'use client';

import {
  FilterPill,
  kitButton,
  PageHeader,
  Segmented,
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import type { RescheduleAppointmentPayload, Slot } from '@/services/scheduling.service';
import { Alert, Box, Button, CircularProgress, Skeleton, Stack } from '@mui/material';
import { format } from 'date-fns';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { formatSlotRange, formatWeekday, hasPassed } from './agenda-dates';
import {
  availableSlots,
  matchesFilter,
  summarize,
  withReschedule,
  type AgendaItem,
  type AgendaTab,
  type StatusFilter,
} from './agenda-model';
import AppointmentsTable from './appointments-table';
import AvailableSlots from './available-slots';
import EventDrawer from './event-drawer';
import SlotDialog, { type SlotFormValues } from './slot-dialog';
import {
  useAgenda,
  useCreateSlot,
  useDeleteSlot,
  useReschedule,
  useUpdateBusinessType,
} from './use-agenda';

// FullCalendar pesa: se baja recién al abrir la pestaña. El hueco reserva su altura.
const AgendaCalendar = dynamic(() => import('./agenda-calendar'), {
  ssr: false,
  loading: () => (
    <Skeleton
      variant="rounded"
      height={780}
    />
  ),
});

const TABS: { value: AgendaTab; label: string }[] = [
  { value: 'list', label: 'Citas' },
  { value: 'calendar', label: 'Calendario' },
  { value: 'slots', label: 'Mis horarios' },
];

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'confirmed', label: 'Confirmadas' },
  { value: 'pending', label: 'Por confirmar' },
];

/** Citas y agenda: las citas con tiendas, el calendario y las horas en que puedo atender. */
export default function AppointmentsList() {
  const agenda = useAgenda();
  const createSlot = useCreateSlot();
  const deleteSlot = useDeleteSlot();
  const reschedule = useReschedule();
  const updateBusinessType = useUpdateBusinessType();
  const confirm = useConfirm();

  const [tab, setTab] = useState<AgendaTab>('list');
  const [filter, setFilter] = useState<StatusFilter>('all');
  /** Con qué día y hora abre el diálogo de horario; `null` = cerrado. */
  const [slotDraft, setSlotDraft] = useState<SlotFormValues | null>(null);
  // La cita elegida se conserva al cerrar el panel: así no sale vacío mientras se desliza.
  const [selected, setSelected] = useState<AgendaItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const summary = useMemo(() => summarize(agenda.items, agenda.slots), [agenda.items, agenda.slots]);
  const freeSlots = useMemo(() => availableSlots(agenda.slots), [agenda.slots]);
  const visibleItems = useMemo(
    () => agenda.items.filter((item) => matchesFilter(item, filter)),
    [agenda.items, filter]
  );

  const count = (value: number) => (agenda.isLoading ? '—' : value);

  const openItem = (item: AgendaItem) => {
    setSelected(item);
    setDrawerOpen(true);
  };

  const pickCalendarTime = (start: Date, allDay: boolean) => {
    const draft = { date: format(start, 'yyyy-MM-dd'), time: allDay ? '' : format(start, 'HH:mm') };
    if (hasPassed(draft.date, draft.time)) {
      toast.error('Ese día ya pasó. Elige hoy o un día más adelante.');
      return;
    }
    setSlotDraft(draft);
  };

  const removeSlot = async (slot: Slot) => {
    if (!slot.available) {
      toast.error('Ese horario ya lo reservó una tienda y no se puede quitar.');
      return;
    }
    const accepted = await confirm({
      title: '¿Quitar este horario?',
      description:
        'Las tiendas ya no van a poder agendar una cita contigo a esa hora. Puedes volver a agregarlo cuando quieras.',
      details: [
        ['Día', formatWeekday(slot.date?.split('T')[0])],
        ['Hora', formatSlotRange(slot.time)],
      ],
      confirmLabel: 'Sí, quitar',
      cancelLabel: 'No, dejarlo',
      severity: 'error',
    });
    if (accepted) deleteSlot.mutate(slot._id);
  };

  const rescheduleSelected = async (data: RescheduleAppointmentPayload) => {
    if (!selected) return;
    const updated = await reschedule.mutateAsync({ item: selected, data });
    setSelected((current) => current && withReschedule(current, updated));
  };

  // El panel muestra su copia: si no se actualiza, la lista vuelve al valor viejo hasta cerrarlo.
  const changeBusinessType = (businessType: string) => {
    if (!selected) return;
    const { id } = selected;
    updateBusinessType.mutate(
      { id, businessType },
      {
        onSuccess: () =>
          setSelected((current) => (current?.id === id ? { ...current, businessType } : current)),
      }
    );
  };

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Tiendas"
        title="Citas y agenda"
        description="Aquí ves las citas con las tiendas y marcas las horas en que puedes atenderlas."
        actions={
          <Button
            onClick={() => setSlotDraft({ date: format(new Date(), 'yyyy-MM-dd'), time: '' })}
            sx={kitButton.primary}
          >
            Agregar horario
          </Button>
        }
      />

      <StatRow>
        <StatTile
          label="Citas de hoy"
          value={count(summary.today)}
        />
        <StatTile
          label="Confirmadas"
          value={count(summary.confirmed)}
        />
        <StatTile
          label="Por confirmar"
          value={count(summary.pending)}
        />
        <StatTile
          label="Horarios libres"
          value={count(summary.freeSlots)}
        />
      </StatRow>

      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap={1.5}
      >
        <Segmented<AgendaTab>
          ariaLabel="Partes de la agenda"
          value={tab}
          onChange={setTab}
          options={TABS}
        />
        {tab === 'list' && (
          <Box
            role="group"
            aria-label="Qué citas mostrar"
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
          >
            {FILTERS.map((option) => (
              <FilterPill
                key={option.value}
                label={option.label}
                active={filter === option.value}
                onClick={() => setFilter(option.value)}
              />
            ))}
          </Box>
        )}
      </Stack>

      {agenda.isError && (
        <Alert
          severity="error"
          sx={{ borderRadius: '12px', fontSize: 13, alignItems: 'center' }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={agenda.retry}
            >
              Reintentar
            </Button>
          }
        >
          No se pudo cargar toda la agenda. Revisa tu conexión e inténtalo de nuevo.
        </Alert>
      )}

      {agenda.isLoading ? (
        <Stack
          alignItems="center"
          sx={{ py: 6 }}
        >
          <CircularProgress
            size={28}
            aria-label="Cargando la agenda"
          />
        </Stack>
      ) : (
        <>
          {tab === 'list' && (
            <AppointmentsTable
              items={visibleItems}
              filter={filter}
              onOpen={openItem}
            />
          )}
          {tab === 'calendar' && (
            <AgendaCalendar
              slots={agenda.slots}
              items={agenda.items}
              onPickTime={pickCalendarTime}
              onOpenItem={openItem}
              onPickSlot={removeSlot}
            />
          )}
          {tab === 'slots' && (
            <AvailableSlots
              slots={freeSlots}
              onRemove={removeSlot}
            />
          )}
        </>
      )}

      {slotDraft && (
        <SlotDialog
          defaults={slotDraft}
          saving={createSlot.isPending}
          onSubmit={(values) => createSlot.mutate(values, { onSuccess: () => setSlotDraft(null) })}
          onClose={() => setSlotDraft(null)}
        />
      )}

      <EventDrawer
        open={drawerOpen}
        item={selected}
        onClose={() => setDrawerOpen(false)}
        onReschedule={rescheduleSelected}
        onBusinessTypeChange={changeBusinessType}
        savingBusinessType={updateBusinessType.isPending}
      />
    </Stack>
  );
}
