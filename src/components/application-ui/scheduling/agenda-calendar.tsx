'use client';

import {
  kitButton,
  PanelCard,
  panelDivider,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { FullCalendarWrapper } from '@/components/base/styles/calendar';
import type { View } from '@/models/calendar';
import type { Slot } from '@/services/scheduling.service';
import type { EventInput } from '@fullcalendar/core';
import esLocale from '@fullcalendar/core/locales/es';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { alpha, Box, Button, Typography, useMediaQuery, useTheme, type Theme } from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import { slotEndTime } from './agenda-dates';
import { isConfirmed, type AgendaItem } from './agenda-model';

const VIEWS: { value: View; label: string }[] = [
  { value: 'dayGridMonth', label: 'Mes' },
  { value: 'timeGridWeek', label: 'Semana' },
  { value: 'timeGridDay', label: 'Día' },
  { value: 'listWeek', label: 'Lista' },
];

const PLUGINS = [dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin];
const TWELVE_HOURS = { hour: 'numeric', minute: '2-digit', hour12: true } as const;

/** Los tres tipos de bloque del calendario. El rosa lleno es la cita; lo demás va en tenue. */
function eventColors(theme: Theme) {
  const pink = theme.palette.primary.main;
  return {
    appointment: {
      backgroundColor: pink,
      borderColor: pink,
      textColor: theme.palette.primary.contrastText,
    },
    free: {
      backgroundColor: alpha(pink, 0.14),
      borderColor: alpha(pink, 0.45),
      textColor: theme.palette.primary.dark,
    },
    taken: {
      backgroundColor: alpha(theme.palette.text.primary, 0.08),
      borderColor: alpha(theme.palette.text.primary, 0.16),
      textColor: theme.palette.text.secondary,
    },
  };
}

function buildEvents(slots: Slot[], items: AgendaItem[], theme: Theme): EventInput[] {
  const colors = eventColors(theme);

  const slotEvents = slots.map((slot): EventInput => {
    const day = slot.date?.split('T')[0];
    return {
      id: `slot-${slot._id}`,
      title: slot.available ? 'Disponible' : 'Reservado',
      start: `${day}T${slot.time}:00`,
      end: `${day}T${slotEndTime(slot.time)}:00`,
      allDay: false,
      extendedProps: { slot },
      ...(slot.available ? colors.free : colors.taken),
    };
  });

  // Sólo entran las citas confirmadas que ya tienen videollamada.
  const appointmentEvents = items
    .filter((item) => item.date && item.link && isConfirmed(item))
    .map((item): EventInput => {
      const allDay = !item.time && !item.scheduledAt;
      const day = item.date.split('T')[0];
      return {
        id: item.id,
        title: `${item.name} (${item.contact})`,
        start: item.scheduledAt
          ? new Date(item.scheduledAt).toISOString()
          : allDay
            ? day
            : `${day}T${item.time}:00`,
        allDay,
        extendedProps: { item },
        ...colors.appointment,
      };
    });

  return [...slotEvents, ...appointmentEvents];
}

function Legend() {
  const theme = useTheme();
  const colors = eventColors(theme);
  const entries = [
    { label: 'Cita con una tienda', color: colors.appointment },
    { label: 'Horario disponible', color: colors.free },
    { label: 'Horario ya reservado', color: colors.taken },
  ];
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5 }}>
      {entries.map(({ label, color }) => (
        <Box
          key={label}
          sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 12.5 }}
        >
          <Box
            aria-hidden
            sx={{
              width: 12,
              height: 12,
              borderRadius: '4px',
              bgcolor: color.backgroundColor,
              border: `1px solid ${color.borderColor}`,
            }}
          />
          {label}
        </Box>
      ))}
    </Box>
  );
}

type Props = {
  slots: Slot[];
  items: AgendaItem[];
  /** Se tocó un espacio vacío. `allDay` = se tocó un día entero, sin hora. */
  onPickTime: (start: Date, allDay: boolean) => void;
  onOpenItem: (item: AgendaItem) => void;
  onPickSlot: (slot: Slot) => void;
};

/** Calendario con mis horarios y las citas confirmadas. Trae su propia barra de navegación. */
export default function AgendaCalendar({ slots, items, onPickTime, onOpenItem, onPickSlot }: Props) {
  const theme = useTheme();
  // En un teléfono la semana no cabe: se abre de a un día.
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const calendarRef = useRef<FullCalendar | null>(null);
  const [view, setView] = useState<View>(isPhone ? 'timeGridDay' : 'timeGridWeek');
  const [title, setTitle] = useState('');
  const events = useMemo(() => buildEvents(slots, items, theme), [slots, items, theme]);

  const api = () => calendarRef.current?.getApi();
  const changeView = (next: View) => {
    api()?.changeView(next);
    setView(next);
  };

  return (
    <PanelCard aria-label="Calendario">
      <Box
        sx={{
          px: 2.25,
          py: 1.75,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.25,
          borderBottom: `1px solid ${panelDivider(theme)}`,
        }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Button
            onClick={() => api()?.prev()}
            sx={kitButton.outline}
          >
            Anterior
          </Button>
          <Button
            onClick={() => api()?.today()}
            sx={kitButton.outline}
          >
            Hoy
          </Button>
          <Button
            onClick={() => api()?.next()}
            sx={kitButton.outline}
          >
            Siguiente
          </Button>
          <Typography
            component="h2"
            aria-live="polite"
            sx={{
              m: 0,
              flex: '1 1 160px',
              fontSize: 14.5,
              fontWeight: 700,
              // FullCalendar lo entrega en minúscula ("enero de 2026").
              '&::first-letter': { textTransform: 'uppercase' },
            }}
          >
            {title}
          </Typography>
          <Segmented<View>
            ariaLabel="Cuánto tiempo mostrar"
            value={view}
            onChange={changeView}
            options={VIEWS}
          />
        </Box>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          Toca un espacio vacío para marcarlo como disponible. Toca una cita para ver sus detalles,
          o un horario disponible para quitarlo.
        </Typography>
        <Legend />
      </Box>

      <FullCalendarWrapper
        elevation={0}
        sx={{ border: 0, borderRadius: 0, boxShadow: 'none', bgcolor: 'transparent' }}
      >
        <FullCalendar
          ref={calendarRef}
          locale={esLocale}
          // El idioma español arranca la semana en lunes; acá se sigue usando domingo.
          firstDay={0}
          height={640}
          plugins={PLUGINS}
          initialView={view}
          headerToolbar={false}
          eventDisplay="block"
          events={events}
          selectable
          selectMirror
          select={({ start, allDay }) => onPickTime(start, allDay)}
          eventClick={({ event }) => {
            const { slot, item } = event.extendedProps;
            if (slot) onPickSlot(slot);
            else if (item) onOpenItem(item);
          }}
          // FullCalendar ya arma el título del período en español ("12 – 18 de ene de 2026").
          datesSet={({ view: current }) => setTitle(current.title)}
          slotMinTime="07:00:00"
          slotMaxTime="22:00:00"
          slotLabelFormat={TWELVE_HOURS}
          eventTimeFormat={TWELVE_HOURS}
          allDaySlot
        />
      </FullCalendarWrapper>
    </PanelCard>
  );
}
