import { DeleteOutlineRounded } from '@mui/icons-material';
import {
  Button,
  IconButton,
  MenuItem,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import { StatusPill } from '../store-managment/panel-kit';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection, FlowTable } from './flow-section';
import TextField from './flow-text-field';
import { amount, date, id } from './model';

export default function InstallationEditor({ deal: d, update }: EditorProps) {
  const n = d.installation;
  const rows = n.items.length
    ? n.items
    : d.items.map((i) => ({ id: i.id, name: i.name, quoted: i.qty, installed: i.qty, note: '' }));
  const locked = d.installed;
  const differences = rows.filter((i) => i.installed !== i.quoted);
  const patch = (value: Partial<typeof n>) =>
    update({ installation: { ...n, items: rows, ...value } });
  return (
    <Stack spacing={1.5}>
      <FlowSection
        title="Instalación"
        action={
          <StatusPill
            label={locked ? 'Instalación confirmada' : n.status}
            tone={locked ? 'success' : 'warning'}
          />
        }
      >
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Cobro: {d.payment}.{' '}
          {d.payment === 'Al completar la instalación'
            ? 'La factura espera esta confirmación.'
            : 'El cobro no depende de la instalación.'}
        </Typography>
      </FlowSection>
      <FlowSection title="Coordinación con el equipo de campo">
        <FlowGrid>
          <TextField
            label="Fecha programada"
            type="date"
            size="small"
            disabled={locked}
            value={d.installDate}
            onChange={(e) => update({ installDate: e.target.value })}
          />
          <TextField
            label="Técnico / equipo de campo"
            size="small"
            disabled={locked}
            value={d.technician}
            onChange={(e) => update({ technician: e.target.value })}
          />
          <TextField
            select
            label="Contacto en tienda"
            size="small"
            disabled={locked}
            value={n.contact}
            onChange={(e) => patch({ contact: e.target.value })}
          >
            <MenuItem value="">Elegir…</MenuItem>
            {d.contacts.map((c) => (
              <MenuItem
                key={c.id}
                value={c.id}
              >
                {c.name || c.role}
              </MenuItem>
            ))}
          </TextField>
        </FlowGrid>
        <TextField
          label="Indicaciones para campo"
          multiline
          minRows={2}
          disabled={locked}
          value={n.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Cajas del perfil: {d.registers} en total, {d.operating} operativas.
        </Typography>
        <FlowActions>
          <Button
            variant="outlined"
            disabled={locked || !d.installDate || !d.technician}
            onClick={() => patch({ status: 'Programada' })}
          >
            Marcar como programada
          </Button>
        </FlowActions>
      </FlowSection>
      <FlowSection title="Lo que se instaló en realidad">
        <FlowTable
          label="Equipos instalados"
          headers={['Equipo', 'Cotizado', 'Instalado', 'Diferencia', 'Nota de campo', 'Acciones']}
        >
          {rows.map((i) => (
            <TableRow key={i.id}>
              <TableCell>
                {i.quoted === 0 ? (
                  <TextField
                    size="small"
                    label="Equipo adicional"
                    disabled={locked}
                    value={i.name}
                    onChange={(e) =>
                      patch({
                        items: rows.map((x) =>
                          x.id === i.id ? { ...x, name: e.target.value } : x
                        ),
                      })
                    }
                  />
                ) : (
                  i.name
                )}
              </TableCell>
              <TableCell>{i.quoted}</TableCell>
              <TableCell>
                <TextField
                  size="small"
                  type="number"
                  label="Instalado"
                  disabled={locked}
                  inputProps={{ min: 0 }}
                  value={i.installed}
                  onChange={(e) =>
                    patch({
                      items: rows.map((x) =>
                        x.id === i.id ? { ...x, installed: Math.floor(amount(e.target.value)) } : x
                      ),
                    })
                  }
                />
              </TableCell>
              <TableCell
                sx={{ color: i.installed !== i.quoted ? 'primary.main' : 'text.secondary' }}
              >
                {i.installed - i.quoted || '—'}
              </TableCell>
              <TableCell>
                <TextField
                  size="small"
                  label="Nota de campo"
                  disabled={locked}
                  value={i.note}
                  onChange={(e) =>
                    patch({
                      items: rows.map((x) => (x.id === i.id ? { ...x, note: e.target.value } : x)),
                    })
                  }
                />
              </TableCell>
              <TableCell>
                {!i.quoted && (
                  <IconButton
                    aria-label="Quitar equipo adicional"
                    disabled={locked}
                    onClick={() => patch({ items: rows.filter((x) => x.id !== i.id) })}
                  >
                    <DeleteOutlineRounded />
                  </IconButton>
                )}
              </TableCell>
            </TableRow>
          ))}
        </FlowTable>
        <FlowActions>
          <Button
            size="small"
            disabled={locked}
            onClick={() =>
              patch({ items: [...rows, { id: id(), name: '', quoted: 0, installed: 1, note: '' }] })
            }
          >
            + Equipo adicional
          </Button>
        </FlowActions>
        <FlowGrid>
          <TextField
            size="small"
            label="Fecha de instalación"
            type="date"
            disabled={locked}
            value={n.doneDate}
            onChange={(e) => patch({ doneDate: e.target.value })}
          />
        </FlowGrid>
        <FlowActions>
          <Button
            variant="contained"
            disabled={locked || !d.installDate || !d.technician || !n.doneDate}
            onClick={() =>
              update({
                installation: {
                  ...n,
                  items: rows,
                  status: differences.length ? 'Instalada' : 'Instalación confirmada',
                  doneDate: n.doneDate || date(),
                },
                installed: !differences.length,
              })
            }
          >
            Registrar instalación
          </Button>
        </FlowActions>
      </FlowSection>
      {!!differences.length && (
        <FlowSection
          title="Confirmar diferencias con ventas"
          hint={`${differences.length} equipos difieren de lo cotizado.`}
        >
          <TextField
            label="Motivo de la diferencia"
            required
            multiline
            minRows={2}
            disabled={locked}
            value={n.differenceReason}
            onChange={(e) => patch({ differenceReason: e.target.value })}
          />
          <FlowActions>
            <Button
              variant="contained"
              disabled={locked || n.status !== 'Instalada' || !n.differenceReason.trim()}
              onClick={() =>
                update({
                  installed: true,
                  installation: { ...n, items: rows, status: 'Instalación confirmada' },
                })
              }
            >
              Confirmar diferencias
            </Button>
          </FlowActions>
        </FlowSection>
      )}
      <FlowSection title="Facturación pendiente de configuración">
        <Typography
          variant="body2"
          color="text.secondary"
        >
          La instalación se guarda en el expediente. La emisión y los avisos de facturación se
          integrarán posteriormente.
        </Typography>
      </FlowSection>
    </Stack>
  );
}
