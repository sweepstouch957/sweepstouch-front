import { DeleteOutlineRounded } from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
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
import { amount, Campaign, date, id } from './model';
import { useOnboardingActions } from './onboarding-context';

export const CAMPAIGN_TYPES = ['Promoción', 'Sorteo', 'Oferta semanal', 'Otro'];
export const responseRate = (c: Campaign) =>
  (c.sent || 0) > 0 ? (c.responses || 0) / c.sent : null;
export const percent = (value: number | null) =>
  value === null ? '—' : `${(value * 100).toFixed(1)}%`;
export default function CampaignEditor({ deal: d, update }: EditorProps) {
  const remote = useOnboardingActions();
  const [campaignId, setCampaignId] = useState('');
  const p = d.campaignPlan;
  const patch = (value: Partial<typeof p>) => update({ campaignPlan: { ...p, ...value } });
  const patchCampaign = (campaign: Campaign, value: Partial<Campaign>) =>
    update({ campaigns: d.campaigns.map((x) => (x.id === campaign.id ? { ...x, ...value } : x)) });
  const best = [...d.campaigns]
    .filter((c) => responseRate(c) !== null)
    .sort((a, b) => responseRate(b) - responseRate(a))[0];
  const subject = `Nuevo cliente para creación de grupo de campañas – ${d.name || d.number}`;
  const body = `Hola ${
    p.contactName || 'equipo de Campañas'
  },\n\nSe envía nuevo cliente para creación de grupo de campañas en WhatsApp.\n\nSupermercado: ${
    d.name
  }\nDirección: ${[d.address, d.city, d.state, d.zip]
    .filter(Boolean)
    .join(', ')}\n\nContactos:\n${d.contacts
    .map((c) => `${c.role}: ${c.name} – ${c.phone} – ${c.email}`)
    .join(
      '\n'
    )}\n\nPor favor crear el grupo de WhatsApp con el cliente para coordinar sus campañas.\n\nGracias,\nEquipo Sweepstouch`;
  return (
    <Stack spacing={1.5}>
      <FlowSection title="Coordinar el inicio con el cliente">
        <FlowGrid>
          <TextField
            size="small"
            label="Fecha de inicio acordada"
            disabled={d.step === 7}
            type="date"
            value={p.date}
            onChange={(e) => patch({ date: e.target.value })}
          />
          <TextField
            size="small"
            label="Primera campaña planeada"
            disabled={d.step === 7}
            placeholder="Ej. Sorteo de bienvenida"
            value={p.first}
            onChange={(e) => patch({ first: e.target.value })}
          />
        </FlowGrid>
        <TextField
          label="Notas de coordinación"
          disabled={d.step === 7}
          multiline
          minRows={2}
          value={p.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
        <FlowActions>
          {d.started ? (
            <StatusPill
              label="Campañas en marcha"
              tone="success"
            />
          ) : (
            <Button
              variant="contained"
              disabled={!p.date || !p.first.trim()}
              onClick={() => update({ started: true })}
            >
              Registrar inicio de campañas
            </Button>
          )}
        </FlowActions>
      </FlowSection>
      <FlowSection title="Grupo de WhatsApp de campañas">
        <FlowGrid>
          <TextField
            size="small"
            label="Nombre para el saludo del correo"
            disabled={d.step === 7}
            value={p.contactName}
            onChange={(e) => patch({ contactName: e.target.value })}
          />
          <TextField
            size="small"
            label="Correo de Campaña"
            disabled={d.step === 7}
            type="email"
            value={p.email}
            onChange={(e) => patch({ email: e.target.value })}
          />
          <TextField
            size="small"
            label="Grupo de WhatsApp"
            value={d.whatsapp}
            onChange={(e) => update({ whatsapp: e.target.value })}
          />
        </FlowGrid>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          El grupo se registra como dato del cliente. Los avisos por WhatsApp se configurarán
          posteriormente.
        </Typography>
      </FlowSection>
      <FlowSection title="Correo para Campaña">
        <Typography variant="body2">
          Para: <b>{p.email || 'Escribe el correo arriba'}</b>
        </Typography>
        <Typography variant="body2">
          Asunto: <b>{subject}</b>
        </Typography>
        <Box
          component="pre"
          sx={{
            m: 0,
            p: 1.2,
            bgcolor: 'background.default',
            borderRadius: 1,
            whiteSpace: 'pre-wrap',
            fontFamily: 'inherit',
            typography: 'body2',
          }}
        >
          {body}
        </Box>
        <FlowActions>
          <Button
            variant="contained"
            disabled={!remote?.config?.email || remote.busy}
            onClick={() => void remote?.email('campaign')}
          >
            Enviar correo a Campaña
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigator.clipboard.writeText(`${subject}\n\n${body}`).catch(() => {})}
          >
            Copiar correo
          </Button>
          <Button
            disabled={!/^\S+@\S+\.\S+$/.test(p.email) || p.notified}
            onClick={() =>
              update({
                campaignPlan: { ...p, notified: true },
              })
            }
          >
            {p.notified ? 'Área notificada' : 'Avisar al área internamente'}
          </Button>
        </FlowActions>
      </FlowSection>
      <FlowSection
        title="Campañas y resultados"
        hint="Registra cada promoción o sorteo con sus resultados. La tasa de respuesta permite comparar qué funcionó mejor."
      >
        <FlowGrid>
          <TextField
            label="ID de campaña existente"
            size="small"
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
          />
          <Button
            variant="outlined"
            disabled={!d.storeId || !/^[a-f\d]{24}$/i.test(campaignId) || remote?.busy}
            onClick={() => void remote?.syncCampaign(campaignId)}
          >
            Vincular y actualizar mensajes enviados
          </Button>
        </FlowGrid>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Los enviados se consultan desde la campaña vinculada; respuestas y nuevos contactos pueden
          registrarse manualmente.
        </Typography>
        {d.campaigns.length ? (
          <FlowTable
            label="Resultados de campañas"
            headers={[
              'Campaña',
              'Tipo',
              'Fecha',
              'Enviados',
              'Respuestas',
              'Nuevos contactos',
              'Tasa',
              'Acciones',
            ]}
          >
            {d.campaigns.map((c) => (
              <TableRow
                key={c.id}
                selected={best?.id === c.id}
              >
                <TableCell>
                  <TextField
                    size="small"
                    label="Campaña"
                    value={c.name}
                    onChange={(e) => patchCampaign(c, { name: e.target.value })}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    select
                    label="Tipo"
                    value={c.type}
                    onChange={(e) => patchCampaign(c, { type: e.target.value })}
                  >
                    {CAMPAIGN_TYPES.map((type) => (
                      <MenuItem
                        key={type}
                        value={type}
                      >
                        {type}
                      </MenuItem>
                    ))}
                  </TextField>
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="date"
                    label="Fecha"
                    value={c.date}
                    onChange={(e) => patchCampaign(c, { date: e.target.value })}
                  />
                </TableCell>
                {(['sent', 'responses', 'result'] as const).map((key, i) => (
                  <TableCell key={key}>
                    <TextField
                      size="small"
                      type="number"
                      label={['Enviados', 'Respuestas', 'Nuevos contactos'][i]}
                      inputProps={{ min: 0 }}
                      value={c[key] || 0}
                      onChange={(e) =>
                        patchCampaign(c, { [key]: Math.floor(amount(e.target.value)) })
                      }
                    />
                  </TableCell>
                ))}
                <TableCell>{percent(responseRate(c))}</TableCell>
                <TableCell>
                  <IconButton
                    aria-label="Quitar campaña"
                    onClick={() => update({ campaigns: d.campaigns.filter((x) => x.id !== c.id) })}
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
            Sin campañas registradas.
          </Typography>
        )}
        <FlowActions>
          {CAMPAIGN_TYPES.slice(0, 3).map((type) => (
            <Button
              key={type}
              variant="outlined"
              size="small"
              onClick={() =>
                update({
                  campaigns: [
                    ...d.campaigns,
                    { id: id(), name: '', type, date: date(), result: 0, sent: 0, responses: 0 },
                  ],
                })
              }
            >
              + {type}
            </Button>
          ))}
        </FlowActions>
        {best && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Mejor resultado hasta ahora: <b>{best.name || best.type}</b> con{' '}
            {percent(responseRate(best))} de respuesta y {best.result} contactos nuevos.
          </Typography>
        )}
      </FlowSection>
    </Stack>
  );
}
