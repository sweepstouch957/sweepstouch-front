'use client';

/**
 * Ficha de la persona, en el panel lateral.
 *
 * Arriba quién es y cómo se le habla; después lo que contestó por WhatsApp y
 * TODO lo suyo (pedidos y listas) en tarjetas, cada una con lo que se puede
 * hacer sin salir de acá. Los productos se piden sólo de la tarjeta abierta:
 * una persona con seis pedidos no dispara seis consultas al elegirla.
 */

import {
  kitButton,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import CloseRounded from '@mui/icons-material/CloseRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import PersonAddAlt1Rounded from '@mui/icons-material/PersonAddAlt1Rounded';
import StorefrontRounded from '@mui/icons-material/StorefrontRounded';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { Box, Button, Stack, TextField, Typography, type Theme } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { prettyPhone, splitStoreTitle, waitingLabel } from './constants';
import { ContactActions } from './contact-actions';
import { ContactEditForm } from './contact-edit-form';
import { ConversationThread } from './conversation-thread';
import { unifyRequests, type PersonRow } from './matrix-model';
import { RequestCard } from './request-card';
import { IconAction, Initial } from './ui';
import { WA_META, type WaState } from './whatsapp-bot';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const sectionSx = {
  p: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
  borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
} as const;

const sectionTitleSx = { m: 0, fontSize: 14, fontWeight: 700 } as const;

interface Props {
  person: PersonRow | null;
  attended: boolean;
  /** Nota de esta persona (queda guardada en este navegador). */
  note?: string;
  onNote: (text: string) => void;
  onAttend: () => void;
  /** Se llama después de cada cambio, para refrescar la pantalla. */
  onChanged: () => void;
  onClose: () => void;
  /** Qué pasó con el WhatsApp automático: sin enviar, sin respuesta, 1, 2, 3 o texto. */
  waState?: WaState;
  /** Envía el WhatsApp automático a esta persona. */
  onSendBot?: () => void;
}

export function PersonDetail({
  person,
  attended,
  note,
  onNote,
  onAttend,
  onChanged,
  onClose,
  waState,
  onSendBot,
}: Props): React.JSX.Element | null {
  const [open, setOpen] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  // Nombre guardado en esta sesión: los pedidos traen una copia del nombre de cuando se hicieron.
  const [savedName, setSavedName] = useState<string | null>(null);

  // Al cambiar de persona se abre lo más urgente que tiene, que es lo que se va a mirar.
  useEffect(() => {
    setOpen(person?.lead._id ?? '');
    setDraft(note ?? '');
    setEditing(false);
    setSavedName(null);
    // La nota se carga con la persona; se guarda al salir del campo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person]);

  if (!person) return null;

  const displayName = savedName ?? (person.name === 'Sin nombre' ? '' : person.name);
  const customerId = person.rows.find((r) => /^[a-f0-9]{24}$/i.test(r.customerId || ''))?.customerId;
  const requests = unifyRequests(person.rows);
  const paired = requests.filter((r) => r.fromList).length;
  const looseLists = requests.filter((r) => r.main.kind === 'list').length;
  const ordersCount = requests.length - looseLists;
  const { title, address } = splitStoreTitle(person.storeName);
  const messaged = !!waState && waState !== 'unsent';

  return (
    <Stack sx={{ height: '100%', minHeight: 0, overflowY: 'auto', bgcolor: 'background.paper' }}>
      <Box sx={sectionSx}>
        <Stack
          direction="row"
          alignItems="flex-start"
          gap={1.25}
        >
          <Initial
            name={displayName}
            size={44}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              component="h2"
              sx={{ m: 0, fontSize: 16, fontWeight: 700, color: displayName ? 'text.primary' : 'text.disabled' }}
              noWrap
            >
              {displayName || 'Sin nombre'}
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              {person.phone ? prettyPhone(person.phone) : 'Sin teléfono'}
            </Typography>
          </Box>
          {customerId && displayName && !editing && (
            <IconAction
              label="Corregir su nombre o su correo"
              onClick={() => setEditing(true)}
            >
              <EditRounded sx={{ fontSize: 17 }} />
            </IconAction>
          )}
          <IconAction
            label="Cerrar la ficha"
            onClick={onClose}
          >
            <CloseRounded sx={{ fontSize: 18 }} />
          </IconAction>
        </Stack>

        {customerId && !displayName && !editing && (
          <Button
            startIcon={<PersonAddAlt1Rounded sx={{ fontSize: 18 }} />}
            onClick={() => setEditing(true)}
            sx={kitButton.outline}
          >
            Agregar su nombre
          </Button>
        )}
        {editing && customerId && (
          <Box sx={{ p: 1.5, borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
            <ContactEditForm
              customerId={customerId}
              name={displayName}
              onCancel={() => setEditing(false)}
              onSaved={(fullName) => {
                setSavedName(fullName);
                setEditing(false);
                onChanged();
              }}
            />
          </Box>
        )}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          <StatusPill
            label={person.queue === 'done' ? 'Sin pendientes' : `Hace ${waitingLabel(person.waitMinutes)}`}
          />
          <StatusPill
            label={[
              ordersCount ? count(ordersCount, 'pedido', 'pedidos') : '',
              looseLists ? count(looseLists, 'lista', 'listas') : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          />
          {attended && (
            <StatusPill
              label="Atendida"
              tone="success"
            />
          )}
        </Box>

        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{ px: 1.25, py: 1, borderRadius: '12px', bgcolor: 'action.hover' }}
        >
          <StorefrontRounded sx={{ fontSize: 18, color: 'text.secondary' }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{ fontSize: 13, fontWeight: 650 }}
              noWrap
            >
              {title}
            </Typography>
            {address && (
              <Typography
                sx={{ fontSize: 12, color: 'text.secondary' }}
                noWrap
              >
                {address}
              </Typography>
            )}
          </Box>
        </Stack>

        <ContactActions phone={person.phone} />

        <TextField
          size="small"
          fullWidth
          multiline
          minRows={1}
          maxRows={4}
          label="Nota"
          placeholder="Por ejemplo: no contesta, llamar mañana"
          helperText="Se guarda solo en esta computadora."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => onNote(draft)}
          inputProps={{ maxLength: 500 }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } }}
        />

        <Button
          fullWidth
          onClick={onAttend}
          sx={attended ? kitButton.outline : kitButton.primary}
        >
          {attended ? 'Ya está atendida · Quitar la marca' : 'Marcar como atendida'}
        </Button>
      </Box>

      {/* Lo que se le envió y lo que contestó. Va antes de los pedidos porque
          decide cómo se encara la llamada. */}
      {person.phone && (
        <Box sx={sectionSx}>
          <Stack
            direction="row"
            alignItems="center"
            gap={1}
            flexWrap="wrap"
          >
            <Typography
              component="h3"
              sx={{ ...sectionTitleSx, flex: 1, minWidth: 0 }}
            >
              Conversación por WhatsApp
            </Typography>
            {messaged && (
              <StatusPill
                label={WA_META[waState].label}
                tone={WA_META[waState].tone}
              />
            )}
          </Stack>

          <ConversationThread
            phone={person.phone}
            emptyHint="Todavía no hay mensajes con este número. Envíale el WhatsApp automático y su respuesta aparecerá aquí."
          />

          {onSendBot && (
            <Button
              startIcon={<WhatsApp sx={{ color: 'success.main' }} />}
              onClick={onSendBot}
              sx={kitButton.outline}
            >
              {messaged ? 'Volver a enviarle el WhatsApp automático' : 'Enviarle el WhatsApp automático'}
            </Button>
          )}
        </Box>
      )}

      <Box sx={{ ...sectionSx, borderBottom: 0 }}>
        <Typography
          component="h3"
          sx={sectionTitleSx}
        >
          Sus pedidos y listas
        </Typography>
        {requests.map((request) => (
          <RequestCard
            key={request.key}
            row={request.main}
            fromList={request.fromList}
            expanded={open === request.main._id || (!!request.fromList && open === request.fromList._id)}
            onToggle={() => setOpen((cur) => (cur === request.main._id ? '' : request.main._id))}
            onChanged={onChanged}
          />
        ))}
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          {requests.length === 1
            ? 'Es lo único que tiene en este período.'
            : `Tiene ${requests.length} pedidos o listas en este período${
                paired
                  ? `; ${paired === 1 ? '1 pedido salió' : `${paired} pedidos salieron`} de una lista suya`
                  : ''
              }.`}
        </Typography>
      </Box>
    </Stack>
  );
}
