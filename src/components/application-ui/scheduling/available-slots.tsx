'use client';

import {
  EmptyBlock,
  kitButton,
  PanelCard,
  panelDivider,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Slot } from '@/services/scheduling.service';
import { Box, Button, Typography } from '@mui/material';
import { formatSlotRange, formatWeekday } from './agenda-dates';

type Props = {
  /** Sólo los horarios libres, ya ordenados por fecha. */
  slots: Slot[];
  onRemove: (slot: Slot) => void;
};

/** Las horas que marqué como disponibles y que ninguna tienda reservó todavía. */
export default function AvailableSlots({ slots, onRemove }: Props) {
  return (
    <PanelCard aria-label="Mis horarios disponibles">
      <SectionHeader
        title="Mis horarios disponibles"
        count={slots.length}
        hint="Horas en que una tienda puede agendar contigo"
      />
      {slots.length === 0 ? (
        <EmptyBlock
          title="Todavía no marcaste horarios"
          hint="Usa «Agregar horario» para decir qué día y a qué hora puedes atender."
        />
      ) : (
        // Las líneas van como sombra de cada celda: si la última fila no se llena, no queda
        // un hueco gris como pasaría pintando el fondo de la rejilla.
        <Box
          component="ul"
          sx={{
            m: 0,
            p: 0,
            listStyle: 'none',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))',
            gap: '1px',
          }}
        >
          {slots.map((slot) => (
            <Box
              key={slot._id}
              component="li"
              sx={{
                px: 2.25,
                py: 1.4,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                boxShadow: (theme) =>
                  `1px 0 0 ${panelDivider(theme)}, 0 1px 0 ${panelDivider(theme)}`,
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
                  {formatWeekday(slot.date?.split('T')[0])}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                  {formatSlotRange(slot.time)}
                </Typography>
              </Box>
              <Button
                onClick={() => onRemove(slot)}
                sx={{ ...kitButton.outline, minHeight: 34 }}
              >
                Quitar
              </Button>
            </Box>
          ))}
        </Box>
      )}
    </PanelCard>
  );
}
