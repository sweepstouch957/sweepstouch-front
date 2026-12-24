'use client';

import { Box, Button, CircularProgress, Stack } from '@mui/material';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { posterUrl } from '@/utils/sweepstouch-urls';
import { kitButton, PanelCard } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import { GeneratedQrRow } from './GeneratedQrRow';
import { LinktreeAliasCard } from './LinktreeAliasCard';
import { LinktreeRow, NoSweepstakeRow, PosterRow, RaspaRow } from './OtherQrRows';
import { QrPreviewDialog } from './QrPreviewDialog';
import {
  downloadCanvasPng,
  downloadRemoteFile,
  QR_CARDS,
  qrFileName,
  qrImageUrl,
  saveLocalFile,
  type QrCardKind,
} from './qr-parts';
import { QrRow } from './QrRow';
import { useStoreQrs } from './use-store-qrs';

export interface QrDuetMUIProps {
  storeId: string;
}

const NEEDS_SLUG = 'Esta tienda todavía no tiene identificador, así que no se puede crear este código.';

/** Lado del PNG del póster y del linktree, en píxeles: grande para imprenta. */
const PRINT_SIZE = 1024;

/** Los navegadores descartan descargas disparadas todas a la vez: van de a una. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 350));

/**
 * Sección «Links y QR»: una fila por cada código o enlace de la tienda (registro,
 * sorteo, postal, linktree y raspa) y, abajo, de quién es el linktree que muestra.
 */
export default function QrDuetMUI({ storeId }: QrDuetMUIProps) {
  const [previewKind, setPreviewKind] = useState<QrCardKind | null>(null);
  const [downloading, setDownloading] = useState(false);
  const linktreeCanvas = useRef<HTMLCanvasElement>(null);
  const posterCanvas = useRef<HTMLCanvasElement>(null);
  const {
    slug,
    storeLoading,
    generic,
    welcome,
    sweepstake,
    sweepstakeQr,
    raspa,
    linktree,
    generate,
    refreshAll,
    isRefreshing,
  } = useStoreQrs(storeId);

  const generated = { store: generic, sweepstake: sweepstakeQr, welcome };
  // El QR del sorteo se arma con el sorteo, no con el identificador: nunca queda viejo.
  const outdated = { store: generic.outdated, sweepstake: false, welcome: welcome.outdated };
  const previewDoc = previewKind ? generated[previewKind].doc : null;

  const downloadLinktree = () => {
    if (linktreeCanvas.current) downloadCanvasPng(linktreeCanvas.current, `linktree-${slug}.png`);
  };

  const downloadPoster = () => {
    if (posterCanvas.current) downloadCanvasPng(posterCanvas.current, `poster-${slug}.png`);
  };

  // Sólo lo que está listo para imprimir: un QR desactualizado no se baja en lote.
  const downloads: Array<() => void | Promise<void>> = [];
  (Object.keys(generated) as QrCardKind[]).forEach((kind) => {
    const { doc } = generated[kind];
    const image = qrImageUrl(doc);
    if (doc && image && !outdated[kind]) {
      downloads.push(() => downloadRemoteFile(image, qrFileName(kind, doc)));
    }
  });
  if (slug) downloads.push(downloadPoster);
  if (linktree.data) downloads.push(downloadLinktree);
  if (raspa.image) {
    const { image } = raspa;
    downloads.push(() => saveLocalFile(image, `raspa-y-gana-${slug}.png`));
  }

  const downloadAll = async () => {
    setDownloading(true);
    try {
      await downloads.reduce<Promise<unknown>>(
        (queue, download) => queue.then(download).then(pause),
        Promise.resolve()
      );
      toast.success(
        downloads.length === 1 ? 'Se descargó 1 código' : `Se descargaron ${downloads.length} códigos`
      );
    } finally {
      setDownloading(false);
    }
  };

  const generatedRow = (kind: QrCardKind, extra?: { use?: string; blockedReason?: string }) => (
    <GeneratedQrRow
      kind={kind}
      doc={generated[kind].doc}
      loading={generated[kind].loading}
      loadError={generated[kind].error}
      expectedLink={generated[kind].expectedLink}
      outdated={outdated[kind]}
      generating={generate[kind].isPending}
      onGenerate={() => generate[kind].mutate()}
      onPreview={() => setPreviewKind(kind)}
      onRetry={refreshAll}
      {...extra}
    />
  );

  return (
    <Stack gap={2}>
      <SectionActions>
        <Button
          onClick={refreshAll}
          disabled={isRefreshing}
          sx={kitButton.outline}
          startIcon={
            isRefreshing ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : undefined
          }
        >
          {isRefreshing ? 'Actualizando…' : 'Actualizar'}
        </Button>
        <Button
          onClick={downloadAll}
          disabled={downloading || downloads.length === 0}
          sx={kitButton.primary}
        >
          {downloading ? 'Descargando…' : 'Descargar todos'}
        </Button>
      </SectionActions>

      <PanelCard>
        {generatedRow('store')}

        {sweepstake.loading ? (
          <QrRow
            name={QR_CARDS.sweepstake.title}
            use={QR_CARDS.sweepstake.use}
            loading
          />
        ) : sweepstake.id ? (
          generatedRow('sweepstake', {
            use: sweepstake.name
              ? `«${sweepstake.name}». ${QR_CARDS.sweepstake.use}`
              : undefined,
          })
        ) : (
          <NoSweepstakeRow
            storeId={storeId}
            failed={sweepstake.error}
            onRetry={sweepstake.retry}
          />
        )}

        {generatedRow('welcome', {
          blockedReason: !slug && !welcome.error ? NEEDS_SLUG : undefined,
        })}

        <PosterRow
          slug={slug}
          link={posterUrl(slug)}
          loading={storeLoading}
          onDownload={downloadPoster}
        />

        <LinktreeRow
          slug={slug}
          data={linktree.data}
          loading={linktree.loading}
          error={linktree.error}
          onRetry={linktree.retry}
          onDownload={downloadLinktree}
        />

        <RaspaRow
          slug={slug}
          image={raspa.image}
          link={raspa.link}
          loading={raspa.loading}
          notActive={raspa.notActive}
          error={raspa.error}
          onRetry={refreshAll}
        />

        <Box
          sx={{
            px: 2.5,
            py: 1.5,
            fontSize: 12.5,
            lineHeight: 1.5,
            color: 'text.secondary',
            bgcolor: 'action.hover',
          }}
        >
          Los QR se descargan en imagen grande para imprenta. «Volver a generar» aparece cuando
          cambió el identificador de la tienda. El link corto del linktree no cambia nunca:
          sirve impreso y en redes.
        </Box>
      </PanelCard>

      <LinktreeAliasCard storeId={storeId} />

      {slug && (
        <QRCodeCanvas
          ref={posterCanvas}
          value={posterUrl(slug)}
          size={PRINT_SIZE}
          level="M"
          marginSize={4}
          aria-hidden
          style={{ display: 'none' }}
        />
      )}

      {/* El QR del link corto se dibuja acá mismo, en grande, sólo para poder bajarlo. */}
      {linktree.data && (
        <QRCodeCanvas
          ref={linktreeCanvas}
          value={linktree.data.shortUrl}
          size={PRINT_SIZE}
          level="M"
          marginSize={2}
          aria-hidden
          style={{ display: 'none' }}
        />
      )}

      {previewKind && previewDoc && (
        <QrPreviewDialog
          kind={previewKind}
          doc={previewDoc}
          generating={generate[previewKind].isPending}
          onGenerate={() => generate[previewKind].mutate()}
          onClose={() => setPreviewKind(null)}
        />
      )}
    </Stack>
  );
}
