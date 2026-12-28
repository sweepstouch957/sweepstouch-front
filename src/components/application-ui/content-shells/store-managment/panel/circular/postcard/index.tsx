'use client';

/**
 * Postcard de la tienda (29 oct 2026): los productos y precios impresos en el
 * postcard mensual. El QR es uno por tienda y no cambia; lo que cambia cada mes
 * es esta lista. Es lo único que ve el cliente en /postal y la cajera en la tablet.
 *
 * Contenedor: queries y mutaciones acá; el formulario (PostcardForm) recibe props.
 */
import {
  kitButton,
  PanelCard,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import { Alert, Button, Chip, CircularProgress, Stack } from '@mui/material';
import { useState } from 'react';
import PostcardForm from './PostcardForm';
import {
  useDownloadPostcardQr,
  usePostcard,
  usePostcardSearch,
  useSavePostcard,
} from './use-postcard';

export default function PostcardSection({ storeSlug }: { storeSlug: string }) {
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, refetch } = usePostcard(storeSlug);
  const found = usePostcardSearch(storeSlug, search);
  const save = useSavePostcard(storeSlug);
  const qr = useDownloadPostcardQr(storeSlug);

  if (isLoading) return <CircularProgress />;
  // Sin la lista cargada no se muestra el formulario: guardar aquí borraba el postcard real.
  if (isError || !data)
    return (
      <Alert
        severity="error"
        action={<Button onClick={() => refetch()}>Reintentar</Button>}
      >
        No se pudo cargar la postal de la tienda.
      </Alert>
    );

  return (
    <PanelCard>
      <SectionHeader
        icon={<MailOutlineRoundedIcon />}
        title="Postal con precios"
        hint="Los productos y precios impresos en la postal. El QR de la tienda no cambia: esta lista se actualiza cada mes."
        count={data.items.length}
        action={
          <Button
            startIcon={<QrCode2RoundedIcon />}
            disabled={qr.isPending}
            onClick={() => qr.mutate()}
            sx={kitButton.outline}
          >
            {qr.isPending ? 'Descargando…' : 'Descargar QR'}
          </Button>
        }
      />

      {data.stats && (
        <Stack
          direction="row"
          gap={1}
          sx={{ my: 2 }}
          flexWrap="wrap"
        >
          <Chip label={`${data.stats.scans} escaneos del QR`} />
          <Chip label={`${data.stats.lists} listas armadas`} />
          <Chip label={`${data.stats.validated} validadas en caja`} />
          <Chip
            color="primary"
            label={`${data.stats.newCustomers} clientes nuevos`}
          />
        </Stack>
      )}

      <PostcardForm
        items={data.items}
        options={found.data?.items ?? []}
        searching={found.isFetching}
        saving={save.isPending}
        onSearch={setSearch}
        onSave={save.mutate}
      />
    </PanelCard>
  );
}
