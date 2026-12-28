'use client';

import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import { useSecretSaleQr } from '@/hooks/fetching/secret-sales/useSecretSales';
import { downloadRemoteFile } from '@/services/download.service';
import { secretSaleService } from '@/services/secret-sale.service';
import { Alert, alpha, Box, Button, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import toast from 'react-hot-toast';

interface Props {
  storeId: string;
  storeName?: string;
}

const quietButtonSx = {
  minHeight: 40,
  px: 1.25,
  borderRadius: '12px',
  fontSize: 13.5,
  fontWeight: 600,
  textTransform: 'none',
  color: 'text.secondary',
} as const;

/**
 * El código QR que se imprime y se pega en la tienda.
 *
 * Se genera **una sola vez por tienda** y después sale de la base: el destino es
 * `<linktree>/secret-sales?slug=<slug>` y no depende del volante publicado. Lo que
 * cambia cada semana es la oferta que hay detrás, no el cartel de la caja — por
 * eso aquí no hay botón de "generar": llega hecho.
 */
export function QrCard({ storeId, storeName }: Props) {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const { data, isPending, error, refetch } = useSecretSaleQr(storeId);

  const regenerate = useMutation({
    mutationFn: () => secretSaleService.qr(storeId, true),
    onSuccess: (fresh) => {
      qc.setQueryData(['secret-sale-qr', storeId], fresh);
      toast.success('Listo: se rehízo la imagen del código QR');
    },
    onError: () => toast.error('No se pudo rehacer la imagen. Inténtalo de nuevo.'),
  });

  const copy = async () => {
    if (!data?.link) return;
    await navigator.clipboard.writeText(data.link);
    toast.success('Enlace copiado');
  };

  const askRegenerate = () => {
    // Rehacer cambia la imagen: el código impreso que hay pegado en la tienda
    // sigue funcionando (el enlace no cambia), pero no es una acción de rutina.
    void confirm({
      title: '¿Rehacer la imagen del código QR?',
      description:
        'El código impreso que ya está en la tienda sigue funcionando: el enlace no cambia, sólo la imagen.',
      severity: 'primary',
      confirmLabel: 'Sí, rehacer',
      cancelLabel: 'No, dejarla',
    }).then((ok) => ok && regenerate.mutate());
  };

  // 409 del backend: la tienda todavía no tiene slug, así que no tiene enlace público.
  const noSlug = (error as any)?.response?.data?.error === 'STORE_WITHOUT_SLUG';
  const loading = isPending || regenerate.isPending;

  return (
    <PanelCard aria-label="Código QR de la tienda">
      <CardHead
        title="Código QR de la tienda"
        hint="Se imprime una sola vez y se pega en la caja. Cuando subes un volante nuevo, el mismo código muestra la oferta nueva: no hay que volver a imprimirlo."
      />

      {noSlug ? (
        <Alert
          severity="info"
          sx={{ m: 2, borderRadius: '12px', fontSize: 13 }}
        >
          Esta tienda todavía no tiene su enlace público, por eso no se puede crear el código QR.
          Completa el nombre corto de la tienda (el «slug») en sus datos y el código aparece solo.
        </Alert>
      ) : (
        <Box sx={{ p: 2.25, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 2.5 }}>
          <Box
            sx={{
              position: 'relative',
              flex: '0 1 240px',
              width: '100%',
              maxWidth: 240,
              aspectRatio: '1 / 1',
              mx: { xs: 'auto', sm: 0 },
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.12 : 0.06),
            }}
          >
            {loading ? (
              <Skeleton
                variant="rounded"
                width="86%"
                height="86%"
              />
            ) : data?.qrUrl ? (
              <Image
                src={data.qrUrl}
                alt={`Código QR de ventas secretas ${storeName || ''}`.trim()}
                fill
                sizes="240px"
                style={{ objectFit: 'contain', padding: 16 }}
              />
            ) : (
              <Stack
                alignItems="center"
                gap={1}
                sx={{ px: 2, textAlign: 'center' }}
              >
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  No se pudo cargar el código QR.
                </Typography>
                <Button
                  onClick={() => void refetch()}
                  sx={kitButton.outline}
                >
                  Reintentar
                </Button>
              </Stack>
            )}
          </Box>

          <Stack
            gap={1.5}
            sx={{ flex: '1 1 280px', minWidth: 0 }}
          >
            <TextField
              size="small"
              label="Enlace que abre el código"
              value={data?.link ?? ''}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              fullWidth
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } }}
            />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button
                disabled={!data?.qrUrl}
                onClick={() => downloadRemoteFile(data!.qrUrl, `secret-sales-${data!.slug}.png`)}
                sx={kitButton.outline}
              >
                Descargar para imprimir
              </Button>
              <Button
                onClick={copy}
                disabled={!data?.link}
                sx={kitButton.outline}
              >
                Copiar enlace
              </Button>
              <Button
                href={data?.link || '#'}
                target="_blank"
                rel="noopener noreferrer"
                disabled={!data?.link}
                sx={kitButton.outline}
              >
                Abrir para probar
              </Button>
              <Button
                onClick={askRegenerate}
                disabled={!data || regenerate.isPending}
                sx={quietButtonSx}
              >
                {regenerate.isPending ? 'Rehaciendo…' : 'Rehacer la imagen'}
              </Button>
            </Box>
          </Stack>
        </Box>
      )}
    </PanelCard>
  );
}
