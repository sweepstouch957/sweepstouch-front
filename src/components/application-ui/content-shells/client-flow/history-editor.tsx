import { Box, Button, Chip, MenuItem, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import TextField from './flow-text-field';
import { date, id, money, total } from './model';

const CATEGORIES = ['Todo', 'Visitas', 'Cotizaciones', 'Cambios de estado', 'Documentos'];
export default function HistoryEditor({ deal: d, update }: EditorProps) {
  const [filter, setFilter] = useState('Todo');
  const [visit, setVisit] = useState({
    date: date(),
    type: 'Visita comercial',
    who: '',
    notes: '',
  });
  const events = [
    {
      id: 'quote',
      category: 'Cotizaciones',
      text: `Cotización ${d.number} · ${money(total(d))}`,
      date: d.created,
    },
    ...d.history.map((text, index) => ({
      id: `state-${index}`,
      category: 'Cambios de estado',
      text,
      date: d.created,
    })),
    ...d.visits.map((v) => ({
      id: v.id,
      category: 'Visitas',
      text: `${v.type} · ${v.who} — ${v.notes}`,
      date: v.date,
    })),
    ...d.photos.map((p) => ({
      id: p.id,
      category: 'Documentos',
      text: `Foto del local: ${p.name}`,
      date: d.created,
    })),
    ...(d.signedFile
      ? [
          {
            id: 'signed',
            category: 'Documentos',
            text: `Contrato firmado: ${d.signedFile}`,
            date: d.contractDetails.signedAt || d.created,
          },
        ]
      : []),
    ...(d.invoice
      ? [
          {
            id: 'invoice',
            category: 'Documentos',
            text: `Factura ${d.billing.number}`,
            date: d.billing.date,
          },
        ]
      : []),
  ];
  return (
    <Stack spacing={1.5}>
      <FlowSection
        title={`Historial de ${d.name || d.number}`}
        hint="Todo lo ocurrido con esta tienda en un solo lugar: cotización, visitas, cambios de estado y documentos."
      >
        <FlowGrid>
          <TextField
            label="Fecha"
            type="date"
            size="small"
            value={visit.date}
            onChange={(e) => setVisit({ ...visit, date: e.target.value })}
          />
          <TextField
            label="Tipo"
            select
            size="small"
            value={visit.type}
            onChange={(e) => setVisit({ ...visit, type: e.target.value })}
          >
            {[
              'Visita comercial',
              'Visita técnica',
              'Visita de seguimiento',
              'Llamada',
              'Reunión',
            ].map((type) => (
              <MenuItem
                key={type}
                value={type}
              >
                {type}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Quién"
            size="small"
            value={visit.who}
            onChange={(e) => setVisit({ ...visit, who: e.target.value })}
          />
        </FlowGrid>
        <TextField
          label="Notas de la visita"
          multiline
          minRows={2}
          placeholder="Qué se habló, acuerdos, pendientes"
          value={visit.notes}
          onChange={(e) => setVisit({ ...visit, notes: e.target.value })}
        />
        <FlowActions>
          <Button
            variant="contained"
            disabled={!visit.date || !visit.notes.trim()}
            onClick={() => {
              update({ visits: [...d.visits, { id: id(), ...visit }] });
              setVisit({ ...visit, notes: '' });
            }}
          >
            Registrar visita
          </Button>
        </FlowActions>
      </FlowSection>
      <FlowActions>
        {CATEGORIES.map((category) => (
          <Chip
            key={category}
            clickable
            color={filter === category ? 'primary' : 'default'}
            variant={filter === category ? 'filled' : 'outlined'}
            label={`${category} · ${
              events.filter((e) => category === 'Todo' || e.category === category).length
            }`}
            onClick={() => setFilter(category)}
          />
        ))}
      </FlowActions>
      <Box
        component="ul"
        sx={{ m: 0, p: 0, listStyle: 'none' }}
      >
        {events
          .filter((e) => filter === 'Todo' || e.category === filter)
          .reverse()
          .map((event) => (
            <Box
              component="li"
              key={event.id}
              sx={{
                display: 'flex',
                gap: 1,
                alignItems: 'baseline',
                flexWrap: 'wrap',
                py: 1.2,
                borderBottom: 1,
                borderColor: 'divider',
              }}
            >
              <Chip
                size="small"
                label={event.category}
              />
              <Typography
                variant="body2"
                sx={{ flex: '1 1 200px' }}
              >
                {event.text}
              </Typography>
              <Typography
                component="time"
                variant="body2"
                color="text.secondary"
              >
                {event.date}
              </Typography>
            </Box>
          ))}
      </Box>
    </Stack>
  );
}
