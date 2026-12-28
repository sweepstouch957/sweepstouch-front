'use client';

/**
 * «Enviarme una prueba»: el mismo camino que una campaña. Arma la lista de compras del
 * cliente elegido y le manda el mensaje con su link, con los productos de lo que esté mandando.
 *
 * De dónde salen los productos = flyer (arte de campaña) o circular PDF. Antes sólo miraba el
 * circular PDF y una tienda con flyer activo pero sin PDF quedaba con el botón apagado
 * (19 oct 2026). El flyer activo va primero: es lo que el cliente ve hoy ("flyer gana").
 */
import {
  EmptyBlock,
  kitButton,
  PanelCard,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import TestMmsShoppingListModal from '@/components/mms/TestMmsShoppingListModal';
import { Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { type PanelProps } from '../shared';
import SourceSelect from './SourceSelect';
import { useMessageSource } from './use-message-source';

export default function MessagesSection({
  storeId,
  storeSlug,
  storeName,
  provider,
  infobipSenderId,
  address,
}: PanelProps) {
  const [open, setOpen] = useState(false);
  const { isLoading, sources, picked, active, setPickedId, full, loadingProducts, count } =
    useMessageSource(storeSlug);

  return (
    <PanelCard>
      <SectionHeader
        title="Enviarme una prueba"
        hint="Arma la lista de un cliente y le manda el mensaje con su link, igual que en una campaña"
      />
      {isLoading ? (
        <Box sx={{ p: 2.25 }}>
          <Skeleton
            variant="rounded"
            height={40}
          />
        </Box>
      ) : !sources.length ? (
        <EmptyBlock
          title="Sin flyer ni circular con productos"
          hint="Agenda una campaña con arte o sube el PDF en la pestaña Subir."
        />
      ) : (
        <Box sx={{ p: 2.25, display: 'grid', gap: 1.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            alignItems={{ md: 'center' }}
            gap={1.5}
          >
            <SourceSelect
              sources={sources}
              value={picked?.c._id || ''}
              onChange={setPickedId}
            />
            <Button
              disabled={!active || loadingProducts || !count}
              onClick={() => setOpen(true)}
              sx={kitButton.primary}
            >
              {loadingProducts ? 'Cargando productos…' : 'Enviar la prueba'}
            </Button>
          </Stack>
          {active && !loadingProducts && !count && (
            <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: 'warning.dark' }}>
              Este {picked?.kind.toLowerCase()} todavía no tiene productos cargados: espera a que
              la IA termine de leerlo o elige otro.
            </Typography>
          )}
        </Box>
      )}
      <TestMmsShoppingListModal
        open={open}
        onClose={() => setOpen(false)}
        storeId={storeId}
        storeSlug={storeSlug}
        storeName={storeName || storeSlug}
        products={(full?.products ?? []) as any[]}
        headline={full?.headline || active?.headline || ''}
        circularId={active?._id}
        // Si el circular es PDF pero ya tiene portada renderizada, ESA va como adjunto del MMS.
        circularFileUrl={active?.previewImageUrl || active?.fileUrl}
        storeProvider={provider}
        storeInfobipSenderId={infobipSenderId}
        storeAddress={address}
      />
    </PanelCard>
  );
}
