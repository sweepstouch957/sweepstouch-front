'use client';

/**
 * La conversación por WhatsApp: lo que se le envió y lo que contestó el cliente.
 *
 * Sale de ShopperReply (GET /whatsapp-bot/shopper/replies?phone=). Cada fila
 * entrante trae el texto del cliente y, en el mismo documento, la respuesta
 * automática que recibió; las salientes (`broadcast_sent`) son el saludo. Por
 * eso un documento puede pintar dos globos.
 */

import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { shopperWhatsappService, type ShopperReply } from '@/services/shopper-whatsapp.service';
import { alpha, Box, CircularProgress, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { dateTimeShort } from './constants';
import { WA_META, type WaState } from './whatsapp-bot';

const noteSx = { py: 2, fontSize: 13, color: 'text.secondary', textAlign: 'center' } as const;

function Bubble({
  out,
  text,
  at,
  children,
}: {
  /** Lo envió el sistema (va a la derecha); si no, lo escribió el cliente. */
  out?: boolean;
  text: string;
  at: string;
  children?: React.ReactNode;
}) {
  return (
    <Box sx={{ display: 'flex', justifyContent: out ? 'flex-end' : 'flex-start' }}>
      <Box
        sx={{
          maxWidth: '86%',
          px: 1.5,
          py: 1,
          borderRadius: '14px',
          borderTopRightRadius: out ? 4 : 14,
          borderTopLeftRadius: out ? 14 : 4,
          bgcolor: (t) => (out ? alpha(t.palette.primary.main, 0.07) : t.palette.background.paper),
          border: '1px solid',
          borderColor: (t) => (out ? alpha(t.palette.primary.main, 0.25) : t.palette.divider),
        }}
      >
        <Typography sx={{ fontSize: 13, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
          {text || '—'}
        </Typography>
        {children}
        <Typography sx={{ mt: 0.25, fontSize: 11.5, color: 'text.secondary', textAlign: 'right' }}>
          {out ? 'Mensaje automático · ' : 'Cliente · '}
          {dateTimeShort(at)}
        </Typography>
      </Box>
    </Box>
  );
}

/** Lo que el sistema entendió de un mensaje del cliente: opción marcada, tono y resumen. */
function ReplyMeta({ m }: { m: ShopperReply }) {
  if (!m.option && m.sentiment === 'neutral' && !m.summary) return null;
  const option = m.option ? WA_META[String(m.option) as WaState] : null;
  return (
    <Stack
      direction="row"
      gap={0.5}
      flexWrap="wrap"
      sx={{ mt: 0.75 }}
    >
      {option && (
        <StatusPill
          label={option.label}
          tone={option.tone}
        />
      )}
      {m.sentiment !== 'neutral' && (
        <StatusPill
          label={m.sentiment === 'positive' ? 'Mensaje positivo' : 'Mensaje negativo'}
          tone={m.sentiment === 'positive' ? 'success' : 'error'}
        />
      )}
      {m.summary ? (
        <Typography sx={{ width: '100%', fontSize: 12, color: 'text.secondary' }}>
          En resumen: {m.summary}
        </Typography>
      ) : null}
    </Stack>
  );
}

/** Últimos 10 dígitos: así se guarda cada teléfono. */
const key10 = (p: string) => String(p || '').replace(/\D/g, '').slice(-10);

function useConversation(phone: string) {
  return useQuery({
    queryKey: ['shopper-conversation', key10(phone)],
    queryFn: () => shopperWhatsappService.replies({ phone, limit: 200 }),
    enabled: key10(phone).length === 10,
    // Las respuestas llegan mientras alguien trabaja la fila.
    refetchInterval: 1000 * 20,
  });
}

export function ConversationThread({
  phone,
  emptyHint = 'Todavía no hay mensajes de WhatsApp con este cliente.',
}: {
  phone: string;
  /** Qué mostrar cuando todavía no se le ha escrito. */
  emptyHint?: string;
}): React.JSX.Element {
  const { data, isPending, isError } = useConversation(phone);
  // Viene lo más nuevo primero; la conversación se lee de arriba abajo.
  const msgs = [...(data?.data ?? [])].reverse();

  if (key10(phone).length !== 10) {
    return <Typography sx={noteSx}>Este teléfono no sirve para WhatsApp.</Typography>;
  }

  if (isPending) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 3 }}>
        <CircularProgress
          size={22}
          aria-label="Cargando la conversación"
        />
      </Box>
    );
  }

  if (isError) {
    return (
      <Typography
        role="alert"
        sx={{ ...noteSx, color: 'error.main' }}
      >
        No se pudo cargar la conversación. Se vuelve a intentar sola en unos segundos.
      </Typography>
    );
  }

  if (!msgs.length) return <Typography sx={noteSx}>{emptyHint}</Typography>;

  return (
    <Stack
      gap={1.25}
      sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'action.hover' }}
    >
      {msgs.map((m) =>
        m.intent === 'broadcast_sent' ? (
          <Bubble
            key={m._id}
            out
            text={m.reply}
            at={m.createdAt}
          />
        ) : (
          <React.Fragment key={m._id}>
            <Bubble
              text={m.text}
              at={m.createdAt}
            >
              <ReplyMeta m={m} />
            </Bubble>
            {m.reply ? (
              <Bubble
                out
                text={m.reply}
                at={m.createdAt}
              />
            ) : null}
          </React.Fragment>
        )
      )}
    </Stack>
  );
}
