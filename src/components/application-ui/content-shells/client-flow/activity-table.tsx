import type { ActivityRow } from '@/services/onboarding.service';
import { SearchRounded } from '@mui/icons-material';
import {
  Button,
  InputAdornment,
  Stack,
  TableCell,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { FlowSection, FlowTable } from './flow-section';

export default function ActivityTable({
  rows,
  query,
  onQuery,
  onSelect,
}: {
  rows: ActivityRow[];
  query: string;
  onQuery: (value: string) => void;
  onSelect: (id: string) => void;
}) {
  return (
    <FlowSection
      title="Historial"
      action={
        <TextField
          size="small"
          placeholder="Buscar tienda o número"
          value={query}
          inputProps={{ 'aria-label': 'Buscar actividad' }}
          onChange={(e) => onQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      }
    >
      <FlowTable
        label="Actividad de clientes"
        headers={['Tienda', 'Cotización', 'Acción', 'Responsable', 'Fecha']}
      >
        {rows.map((row) => (
          <TableRow
            key={row.event.id}
            hover
          >
            <TableCell>
              <Button onClick={() => onSelect(row.caseId)}>{row.name || 'Sin nombre'}</Button>
            </TableCell>
            <TableCell>{row.number}</TableCell>
            <TableCell>{row.event.text}</TableCell>
            <TableCell>{row.event.actor.email || row.event.actor.role}</TableCell>
            <TableCell>{new Date(row.event.at).toLocaleString('es')}</TableCell>
          </TableRow>
        ))}
      </FlowTable>
      {!rows.length && (
        <Typography
          variant="body2"
          color="text.secondary"
        >
          No hay actividad para esta búsqueda.
        </Typography>
      )}
    </FlowSection>
  );
}
