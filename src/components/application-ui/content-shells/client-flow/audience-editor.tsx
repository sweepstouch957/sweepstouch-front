import { DeleteOutlineRounded } from '@mui/icons-material';
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { StatusPill } from '../store-managment/panel-kit';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection, FlowTable } from './flow-section';
import TextField from './flow-text-field';
import { amount, date, id } from './model';
import { useOnboardingActions } from './onboarding-context';

const SUGGESTIONS = [
  'Promotoras en tienda',
  'Sorteo para nuevos registros',
  'Material POP en cajas y entrada',
  'Capacitar cajeros para invitar a registrarse',
  'Anuncio en redes del supermercado',
];
export default function AudienceEditor({ deal: d, update }: EditorProps) {
  const remote = useOnboardingActions();
  const [entry, setEntry] = useState({ date: date(), count: '', note: '' });
  const [action, setAction] = useState({ text: '', date: '' });
  const now = d.audience.at(-1)?.count || 0;
  const ready = now >= d.target || d.earlyStart;
  const max = Math.max(d.target, ...d.audience.map((x) => x.count), 1) * 1.08;
  const addAction = (text: string) =>
    update({
      audienceActions: [
        ...d.audienceActions,
        { id: id(), text, date: action.date, status: 'Pendiente' },
      ],
    });
  return (
    <Stack spacing={1.5}>
      <FlowSection
        title="Contactos en el programa"
        action={
          <StatusPill
            label={
              ready ? (d.earlyStart ? 'Inicio anticipado' : 'Meta alcanzada') : 'En crecimiento'
            }
            tone={ready ? 'success' : 'warning'}
          />
        }
      >
        <FlowActions>
          <Button
            size="small"
            variant="outlined"
            disabled={!d.storeId || remote?.busy}
            onClick={() => void remote?.syncAudience()}
          >
            Actualizar conteo desde la tienda
          </Button>
          {!d.storeId && (
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Vincula la tienda desde Ficha técnica para consultar su audiencia.
            </Typography>
          )}
        </FlowActions>
        <Stack
          direction="row"
          gap={1}
          alignItems="baseline"
        >
          <Typography variant="h1">{now.toLocaleString()}</Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            de {d.target.toLocaleString()} contactos ·{' '}
            {Math.min(100, Math.round((now / d.target) * 100))}%
          </Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={Math.min(100, (now / d.target) * 100)}
        />
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {ready
            ? 'La audiencia está lista para empezar campañas.'
            : 'Registra el conteo al menos dos veces para ver el ritmo de crecimiento.'}{' '}
          Una audiencia mayor da más alcance a cada campaña.
        </Typography>
        {d.audience.length > 1 && (
          <Box
            component="svg"
            viewBox="0 0 520 120"
            role="img"
            aria-label="Crecimiento de contactos"
            sx={{ width: '100%', maxWidth: 650, color: 'text.primary' }}
          >
            <line
              x1="8"
              x2="512"
              y1={112 - (d.target / max) * 104}
              y2={112 - (d.target / max) * 104}
              stroke="currentColor"
              strokeDasharray="4 4"
            />
            <polyline
              points={d.audience
                .map(
                  (x, i) =>
                    `${8 + (i / (d.audience.length - 1)) * 504},${112 - (x.count / max) * 104}`
                )
                .join(' ')}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </Box>
        )}
        <FlowGrid>
          <TextField
            size="small"
            label="Referencia para empezar (contactos)"
            type="number"
            inputProps={{ min: 1, step: 50 }}
            value={d.target}
            onChange={(e) => update({ target: Math.max(1, amount(e.target.value)) })}
          />
        </FlowGrid>
      </FlowSection>
      <FlowSection title="Registro de contactos">
        <FlowGrid>
          <TextField
            size="small"
            label="Fecha"
            type="date"
            inputProps={{ max: date() }}
            value={entry.date}
            onChange={(e) => setEntry({ ...entry, date: e.target.value })}
          />
          <TextField
            size="small"
            label="Total de contactos"
            type="number"
            inputProps={{ min: 0 }}
            placeholder="Ej. 640"
            value={entry.count}
            onChange={(e) => setEntry({ ...entry, count: e.target.value })}
          />
          <TextField
            size="small"
            label="Nota"
            value={entry.note}
            onChange={(e) => setEntry({ ...entry, note: e.target.value })}
          />
        </FlowGrid>
        <FlowActions>
          <Button
            variant="contained"
            disabled={entry.count === '' || !entry.date || entry.date > date()}
            onClick={() => {
              update({
                audience: [
                  ...d.audience,
                  {
                    id: id(),
                    date: entry.date,
                    count: Math.floor(amount(entry.count)),
                    note: entry.note,
                  },
                ].sort((a, b) => a.date.localeCompare(b.date)),
              });
              setEntry({ ...entry, count: '', note: '' });
            }}
          >
            Agregar registro
          </Button>
        </FlowActions>
        {d.audience.length ? (
          <FlowTable
            headers={['Fecha', 'Contactos', 'Crecimiento', 'Nota', 'Acciones']}
            label="Registro de audiencia"
          >
            {d.audience.map((x, i) => (
              <TableRow key={x.id}>
                <TableCell>{x.date}</TableCell>
                <TableCell>{x.count}</TableCell>
                <TableCell>
                  {i
                    ? `${x.count - d.audience[i - 1].count >= 0 ? '+' : ''}${
                        x.count - d.audience[i - 1].count
                      }`
                    : '—'}
                </TableCell>
                <TableCell>{x.note}</TableCell>
                <TableCell>
                  <IconButton
                    aria-label="Quitar registro"
                    onClick={() => update({ audience: d.audience.filter((y) => y.id !== x.id) })}
                  >
                    <DeleteOutlineRounded />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </FlowTable>
        ) : (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Sin registros todavía.
          </Typography>
        )}
      </FlowSection>
      <FlowSection title="Acciones para conseguir más contactos">
        {!d.audienceActions.length && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Sin acciones registradas.
          </Typography>
        )}
        {d.audienceActions.map((x) => (
          <FlowGrid key={x.id}>
            <Typography variant="body2">
              {x.text} · {x.date || 'Sin fecha'}
            </Typography>
            <TextField
              select
              label="Estado"
              size="small"
              value={x.status}
              onChange={(e) =>
                update({
                  audienceActions: d.audienceActions.map((y) =>
                    y.id === x.id ? { ...y, status: e.target.value } : y
                  ),
                })
              }
            >
              {['Pendiente', 'En curso', 'Hecha'].map((s) => (
                <MenuItem
                  key={s}
                  value={s}
                >
                  {s}
                </MenuItem>
              ))}
            </TextField>
            <Button
              color="error"
              onClick={() =>
                update({ audienceActions: d.audienceActions.filter((y) => y.id !== x.id) })
              }
            >
              Quitar acción
            </Button>
          </FlowGrid>
        ))}
        <FlowActions>
          {SUGGESTIONS.filter((text) => !d.audienceActions.some((x) => x.text === text)).map(
            (text) => (
              <Button
                key={text}
                variant="outlined"
                size="small"
                onClick={() => addAction(text)}
              >
                + {text}
              </Button>
            )
          )}
        </FlowActions>
        <FlowGrid>
          <TextField
            label="Otra acción"
            size="small"
            value={action.text}
            onChange={(e) => setAction({ ...action, text: e.target.value })}
          />
          <TextField
            label="Fecha"
            size="small"
            type="date"
            value={action.date}
            onChange={(e) => setAction({ ...action, date: e.target.value })}
          />
        </FlowGrid>
        <FlowActions>
          <Button
            disabled={!action.text.trim()}
            onClick={() => {
              addAction(action.text);
              setAction({ text: '', date: '' });
            }}
          >
            Agregar acción
          </Button>
        </FlowActions>
      </FlowSection>
      <FlowSection title="Inicio de campañas">
        {now >= d.target ? (
          <Typography variant="body2">
            La audiencia llegó a {now} contactos. Puedes pasar a Campaña desde la acción superior.
          </Typography>
        ) : (
          <>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Con {now} contactos las campañas llegarán a menos personas que con {d.target}. Si el
              cliente decide empezar antes, regístralo aquí.
            </Typography>
            <FormControlLabel
              control={
                <Checkbox
                  checked={d.earlyStart}
                  onChange={(e) => update({ earlyStart: e.target.checked })}
                />
              }
              label="El cliente decidió empezar antes y conoce las expectativas de alcance"
            />
            <TextField
              label="Nota de la decisión"
              required
              value={d.earlyNote}
              onChange={(e) => update({ earlyNote: e.target.value })}
            />
            <Typography
              variant="caption"
              color="text.secondary"
            >
              La confirmación y la nota quedan registradas para autorizar el inicio anticipado.
            </Typography>
          </>
        )}
      </FlowSection>
    </Stack>
  );
}
