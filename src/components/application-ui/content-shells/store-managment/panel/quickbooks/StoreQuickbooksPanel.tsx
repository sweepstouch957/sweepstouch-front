'use client';

import QboStoreBillingCard from '@/components/qbo/QboStoreBillingCard';
import { useQboStoreDetail } from '@hooks/fetching/qbo/useQbo';
import SyncRoundedIcon from '@mui/icons-material/SyncRounded';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import LinkCustomerCard from './LinkCustomerCard';
import SyncFromQboDialog from './SyncFromQboDialog';

type Props = { storeId: string; storeName?: string };

type LinkState = 'loading' | 'error' | 'linked' | 'unlinked';

const LINK_CHIP: Record<
  LinkState,
  { label: string; color: 'success' | 'warning' | 'default'; variant: 'filled' | 'outlined' }
> = {
  loading: { label: 'Consultando…', color: 'default', variant: 'outlined' },
  error: { label: 'No se pudo consultar', color: 'warning', variant: 'outlined' },
  linked: { label: 'Vinculada', color: 'success', variant: 'filled' },
  unlinked: { label: 'Sin vincular', color: 'default', variant: 'outlined' },
};

/**
 * Pestaña QuickBooks del panel de tienda.
 *
 * Orden deliberado: primero el vínculo, después lo que QuickBooks dice que debe,
 * y solo al final el botón que reemplaza la facturación local. Sincronizar sin
 * haber mirado las facturas es cómo se borra el historial equivocado.
 */
export function StoreQuickbooksPanel({ storeId, storeName }: Props) {
  const detail = useQboStoreDetail(storeId);
  const [syncOpen, setSyncOpen] = useState(false);

  // "Sin vincular" sólo cuando QuickBooks respondió que no lo está: cargando o con error
  // no se sabe, y decirlo sería mentir.
  const state: LinkState = detail.isLoading
    ? 'loading'
    : detail.isError || !detail.data
      ? 'error'
      : detail.data.linked
        ? 'linked'
        : 'unlinked';
  const chip = LINK_CHIP[state];
  const linked = state === 'linked' ? true : state === 'unlinked' ? false : undefined;

  return (
    <Stack spacing={3}
p={3}>
      <Box>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          <Typography variant="h5"
fontWeight={700}>
            QuickBooks
          </Typography>
          <Chip size="small"
label={chip.label}
color={chip.color}
variant={chip.variant} />
        </Stack>
        <Typography variant="body2"
color="text.secondary">
          Vincula la tienda con su cliente en los libros del contador y revisa su cartera real.
        </Typography>
      </Box>

      {state === 'error' && (
        <Alert
          severity="warning"
          action={
            <Button color="inherit"
size="small"
onClick={() => void detail.refetch()}>
              Reintentar
            </Button>
          }
        >
          No se pudo consultar QuickBooks, así que no sabemos si esta tienda está vinculada ni
          cuánto debe. Puede ser que la conexión con QuickBooks haya vencido.
        </Alert>
      )}

      {/* 1 — Vínculo */}
      <LinkCustomerCard storeId={storeId}
storeName={storeName}
linked={linked} />

      {/* 2 — Lo que QuickBooks dice */}
      {state === 'loading' && <Skeleton variant="rounded"
height={220}
sx={{ borderRadius: 2 }} />}
      {state === 'linked' && <QboStoreBillingCard storeId={storeId} />}
      {state === 'unlinked' && (
        <Alert severity="info">Vincula la tienda para ver sus facturas y pagos en QuickBooks.</Alert>
      )}

      {/* 3 — Reemplazo destructivo, al final y solo si hay vínculo */}
      {state === 'linked' && (
        <Card sx={{ border: 1, borderColor: 'error.main' }}>
          <CardContent>
            <Typography variant="h6"
fontWeight={600}
gutterBottom>
              Reemplazar facturación local
            </Typography>
            <Typography variant="body2"
color="text.secondary"
sx={{ mb: 2 }}>
              Borra las facturas y pagos de esta tienda en Sweepstouch y los reemplaza por los de
              QuickBooks. Úsalo cuando los libros del contador sean la versión buena y la de
              Sweepstouch esté incompleta o duplicada.
            </Typography>

            <Alert severity="warning"
sx={{ mb: 2 }}>
              <AlertTitle>Revisa antes</AlertTitle>
              Si el cliente está duplicado en QuickBooks, la mitad de su deuda vive en el otro
              registro y aquí se perdería. El contador debe fusionarlos primero.
            </Alert>

            <Button
              variant="outlined"
              color="error"
              startIcon={<SyncRoundedIcon />}
              onClick={() => setSyncOpen(true)}
            >
              Revisar y reemplazar
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Se monta al abrir: cada vez pide una revisión nueva, nunca una guardada. */}
      {syncOpen && <SyncFromQboDialog storeId={storeId}
onClose={() => setSyncOpen(false)} />}
    </Stack>
  );
}

export default StoreQuickbooksPanel;
