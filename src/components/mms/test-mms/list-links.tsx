'use client';

import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ListResult } from '@/hooks/useMmsTest';
import { Box, Stack, Typography } from '@mui/material';
import LinkDisplay from './link-display';
import { softBoxSx, withScheme } from './shared';

/** La lista de compras de la prueba y los links que lleva el mensaje. */
export default function ListLinks({ list }: { list: ListResult }) {
  return (
    <Stack
      gap={1.25}
      sx={softBoxSx}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 11.5, fontWeight: 600, color: 'text.secondary' }}>
            Lista de compras
          </Typography>
          <Typography
            sx={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 15, fontWeight: 700 }}
          >
            {list.qrCode || 'Sin lista'}
          </Typography>
        </Box>
        <StatusPill
          label={list.totalItems === 1 ? '1 producto' : `${list.totalItems} productos`}
          tone="success"
        />
      </Box>
      <LinkDisplay
        label="Link del mensaje"
        link={list.link}
        shortLink={list.shortLink}
      />
      {/* El otro link del mensaje: la portada de la tienda con la sesión de este cliente.
          Va aparte porque es el que se prueba a mano ("entra sin código"). */}
      {list.treeLink && (
        <LinkDisplay
          label="Link de acceso del cliente"
          link={withScheme(list.treeLink)}
          shortLink={list.treeLink}
        />
      )}
    </Stack>
  );
}
