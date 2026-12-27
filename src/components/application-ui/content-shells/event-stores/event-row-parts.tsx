'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { routes } from '@/router/routes';
import type { EventStoreRow } from '@/services/sweepstakes.service';
import { Box, Button, Link as MuiLink, Stack, Typography } from '@mui/material';
import NextLink from 'next/link';
import {
  count,
  eventStatus,
  registrationKind,
  registrationLink,
  rolesSummary,
  sweepstakePageLink,
  tabletLink,
} from './constants';
import RowMenu, { type RowMenuItem } from './row-menu';

/** Lo que reciben la tabla y las tarjetas: los mismos eventos, dibujados distinto. */
export type EventRowsProps = {
  rows: EventStoreRow[];
  downloadingId: string | null;
  onCopy: (link: string) => void;
  onDownload: (row: EventStoreRow) => void;
  onLinkParent: (row: EventStoreRow) => void;
};

type RowProp = { row: EventStoreRow };

export const secondLineSx = { fontSize: 12, color: 'text.secondary', lineHeight: 1.45 } as const;

const storeHref = (id: string) => `/admin/management/stores/edit/${id}`;
const eventName = (row: EventStoreRow) => row.sweepstake?.name || row.store.name;

/** Nombre del sorteo, cómo va y qué se le pregunta a la gente. */
export function EventTitle({ row }: RowProp) {
  const { sweepstake } = row;
  if (!sweepstake) {
    return <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>Sin sorteo asignado</Typography>;
  }
  const status = eventStatus(sweepstake.status);
  return (
    <Stack
      gap={0.5}
      alignItems="flex-start"
    >
      <MuiLink
        component={NextLink}
        href={routes.admin.management.sweepstakes.edit(sweepstake._id)}
        underline="hover"
        color="text.primary"
        sx={{ fontSize: 13.5, fontWeight: 700, overflowWrap: 'anywhere' }}
      >
        {sweepstake.name}
      </MuiLink>
      <StatusPill
        label={status.label}
        tone={status.tone}
      />
      {sweepstake.optinType && (
        <Typography sx={secondLineSx}>{registrationKind(sweepstake.optinType)}</Typography>
      )}
    </Stack>
  );
}

/** La tienda del evento, su dirección y qué dueño lo ve en su panel. */
export function EventStoreInfo({ row }: RowProp) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <MuiLink
        component={NextLink}
        href={storeHref(row.store._id)}
        underline="hover"
        color="text.primary"
        sx={{ fontSize: 13, fontWeight: 600, overflowWrap: 'anywhere' }}
      >
        {row.store.name}
      </MuiLink>
      {row.store.address && <Typography sx={secondLineSx}>{row.store.address}</Typography>}
      <Typography sx={secondLineSx}>
        {row.parentStore ? (
          <>
            Tienda dueña:{' '}
            <MuiLink
              component={NextLink}
              href={storeHref(row.parentStore._id)}
              underline="hover"
              color="text.primary"
            >
              {row.parentStore.name}
            </MuiLink>
          </>
        ) : (
          'Sin tienda dueña'
        )}
      </Typography>
    </Box>
  );
}

/** Cuántos se registraron, cuántos eran nuevos y, en ferias NSA, quiénes son. */
export function EventParticipants({ row }: RowProp) {
  const roles = rolesSummary(row);
  return (
    <>
      <Typography sx={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
        {count(row.participants)} {row.participants === 1 ? 'participante' : 'participantes'}
      </Typography>
      <Typography sx={secondLineSx}>
        {count(row.newUsers)} {row.newUsers === 1 ? 'cliente nuevo' : 'clientes nuevos'} ·{' '}
        {count(row.existingUsers)} ya eran clientes
      </Typography>
      {roles && <Typography sx={secondLineSx}>{roles}</Typography>}
    </>
  );
}

/** Los enlaces que no se usan todos los días; el de la tablet va aparte, a la vista. */
function shareItems(row: EventStoreRow, onCopy: (link: string) => void): RowMenuItem[] {
  const registration = registrationLink(row);
  const page = sweepstakePageLink(row);
  const qr = row.store.genericQr?.secureUrl;
  return [
    {
      label: 'Copiar enlace para registrarse',
      hint: registration
        ? 'Abre el registro en el teléfono de la persona. Es el mismo del código QR.'
        : 'Falta el enlace del sorteo.',
      disabled: !registration,
      onClick: () => onCopy(registration),
    },
    {
      label: 'Copiar enlace para redes y WhatsApp',
      hint: page ? 'La página del sorteo, donde la gente se anota sola.' : 'Falta asignarle un sorteo.',
      disabled: !page,
      onClick: () => onCopy(page),
    },
    qr
      ? {
          label: 'Ver el código QR para imprimir',
          hint: 'Se abre en otra pestaña.',
          href: qr,
          newTab: true,
        }
      : {
          label: 'Ver el código QR para imprimir',
          hint: 'Esta tienda no tiene código QR.',
          disabled: true,
          onClick: () => undefined,
        },
  ];
}

function changeItems(row: EventStoreRow, onLinkParent: EventRowsProps['onLinkParent']): RowMenuItem[] {
  return [
    ...(row.sweepstake
      ? [
          {
            label: 'Cambiar el sorteo',
            hint: 'Nombre, fechas y premios.',
            href: routes.admin.management.sweepstakes.edit(row.sweepstake._id),
          },
        ]
      : []),
    {
      label: 'Cambiar la tienda',
      hint: 'Nombre, dirección y teléfono.',
      href: storeHref(row.store._id),
    },
    {
      label: row.parentStore ? 'Cambiar la tienda dueña' : 'Elegir la tienda dueña',
      hint: 'El dueño ve el evento en su propio panel.',
      onClick: () => onLinkParent(row),
    },
  ];
}

/** Todo lo que se puede hacer con un evento, con texto que dice lo que hace. */
export function EventActions({
  row,
  downloadingId,
  onCopy,
  onDownload,
  onLinkParent,
}: RowProp & Omit<EventRowsProps, 'rows'>) {
  const tablet = tabletLink(row);
  const downloading = downloadingId === row.store._id;
  const name = eventName(row);

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={0.25}
      sx={{ ml: -1 }}
    >
      {row.sweepstake && (
        <Button
          component={NextLink}
          href={routes.admin.management.sweepstakes.stats(row.sweepstake._id)}
          aria-label={`Ver participantes de «${name}»`}
          sx={rowActionSx}
        >
          Ver participantes
        </Button>
      )}
      {/* Soporte técnico configura las tablets con este enlace: va a la vista. */}
      <Button
        disabled={!tablet}
        onClick={() => onCopy(tablet)}
        aria-label={`Copiar enlace para la tablet de «${name}»`}
        sx={rowActionSx}
      >
        Copiar enlace para la tablet
      </Button>
      <Button
        color="inherit"
        disabled={downloading}
        onClick={() => onDownload(row)}
        aria-label={`Descargar lista de «${name}»`}
        sx={{ ...rowActionSx, color: 'text.secondary' }}
      >
        {downloading ? 'Descargando…' : 'Descargar lista'}
      </Button>
      <RowMenu
        label="Compartir"
        ariaLabel={`Compartir «${name}»`}
        items={shareItems(row, onCopy)}
      />
      <RowMenu
        label="Cambiar"
        ariaLabel={`Cambiar datos de «${name}»`}
        items={changeItems(row, onLinkParent)}
      />
    </Stack>
  );
}
