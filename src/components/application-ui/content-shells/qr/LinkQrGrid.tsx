'use client';

import { useStores } from '@/hooks/fetching/stores/useStores';
import { fetchRaspaQrBlob } from '@/services/qr.service';
import { shortLinkService } from '@/services/short-link.service';
import type { Store } from '@/services/store.service';
import { apiErrorStatus } from '@/utils/api-error';
import { LINKTREE_ORIGIN, OPTIN_ORIGIN, posterUrl } from '@/utils/sweepstouch-urls';
import { Alert, Button, Skeleton, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { downloadCanvasPng, saveLocalFile } from '../store-managment/panel/qr/qr-parts';
import { QrCard, QrCardGrid } from './QrCard';

/** QR que salen del identificador de la tienda: se dibujan acá, no hay nada que generar. */
export type LinkQrKind = 'poster' | 'linktree' | 'welcome' | 'raspa';

export const LINK_QR: Record<LinkQrKind, { label: string; use: string }> = {
  poster: {
    label: 'Póster',
    use: 'Pide el número, lo confirma con un código, registra al cliente y abre su cuenta.',
  },
  linktree: { label: 'Linktree', use: 'El link corto que va en las campañas.' },
  welcome: { label: 'Postal de bienvenida', use: 'Para las postales impresas que se reparten en la zona.' },
  raspa: { label: 'Raspa y gana', use: 'Para imprimir junto a la caja. Sólo se descarga si la tienda tiene el juego encendido.' },
};

const PAGE = 24;
/** Lado del PNG que se descarga, en píxeles: grande para imprenta. */
const PRINT_SIZE = 1024;

/** Dibuja el QR en grande, lo descarga y avisa que terminó. */
function PrintQr({ value, filename, onDone }: { value: string; filename: string; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) downloadCanvasPng(ref.current, filename);
    onDone();
    // Una sola descarga por montaje.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <QRCodeCanvas
      ref={ref}
      value={value}
      size={PRINT_SIZE}
      level="M"
      marginSize={4}
      aria-hidden
      style={{ display: 'none' }}
    />
  );
}

/** Un tab de «Códigos QR»: el mismo tipo de QR para cada tienda activa. */
export function LinkQrGrid({ kind, storeId }: { kind: LinkQrKind; storeId?: string }) {
  const stores = useStores();
  const shortLinks = useQuery({
    queryKey: ['linktree-short-links'],
    queryFn: shortLinkService.list,
    enabled: kind === 'linktree',
    staleTime: 60_000,
  });
  const [visible, setVisible] = useState(PAGE);
  const [printing, setPrinting] = useState<{ value: string; filename: string } | null>(null);

  const linkOf = (slug: string): string | undefined => {
    const s = encodeURIComponent(slug);
    if (kind === 'poster') return posterUrl(slug);
    if (kind === 'welcome') return `${OPTIN_ORIGIN}/w?slug=${s}`;
    if (kind === 'raspa') return `${LINKTREE_ORIGIN}/raspa-y-gana?slug=${s}`;
    return shortLinks.data?.links.find((l) => l.storeSlug === slug.toLowerCase())?.shortUrl;
  };

  const download = async (slug: string, value: string) => {
    const filename = `${kind}-${slug}.png`;
    if (kind !== 'raspa') return setPrinting({ value, filename });
    // El servidor responde 404 con el juego apagado: así no se imprime un QR que no abre nada.
    try {
      const url = URL.createObjectURL(await fetchRaspaQrBlob(slug));
      saveLocalFile(url, filename);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(
        apiErrorStatus(err) === 404
          ? 'Esta tienda tiene el juego apagado. Enciéndelo antes de imprimir el QR.'
          : 'No se pudo descargar el QR. Intenta de nuevo.'
      );
    }
  };

  if (stores.isError || (kind === 'linktree' && shortLinks.isError))
    return <Alert severity="error">No se pudieron cargar los códigos QR.</Alert>;

  if (stores.isLoading || (kind === 'linktree' && shortLinks.isLoading))
    return (
      <QrCardGrid>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={340} sx={{ borderRadius: '18px' }} />
        ))}
      </QrCardGrid>
    );

  const list = (stores.data ?? []).filter((s: Store) =>
    storeId ? s._id === storeId : s.active !== false && Boolean(s.slug)
  );

  return (
    <Stack gap={2.5}>
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        {LINK_QR[kind].use}
      </Typography>

      {list.length === 0 && <Alert severity="info">No hay tiendas para mostrar.</Alert>}

      <QrCardGrid>
        {list.slice(0, visible).map((store: Store) => {
          const slug = store.slug || '';
          const link = slug ? linkOf(slug) : undefined;
          return (
            <QrCard
              key={store._id}
              name={store.name}
              link={link}
              emptyText={
                slug
                  ? 'Todavía no tiene link corto. Se crea en «Links de tiendas».'
                  : 'Esta tienda todavía no tiene identificador.'
              }
              onDownload={link ? () => void download(slug, link) : undefined}
            >
              {link && <QRCodeSVG value={link} size={152} title={`QR de ${store.name}`} />}
            </QrCard>
          );
        })}
      </QrCardGrid>

      {list.length > visible && (
        <Button onClick={() => setVisible((n) => n + PAGE)} sx={{ alignSelf: 'center' }}>
          Ver más ({list.length - visible})
        </Button>
      )}

      {printing && <PrintQr {...printing} onDone={() => setPrinting(null)} />}
    </Stack>
  );
}
