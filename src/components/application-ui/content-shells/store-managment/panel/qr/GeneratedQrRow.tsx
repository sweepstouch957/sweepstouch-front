'use client';

import { Button, CircularProgress } from '@mui/material';
import { kitButton } from '../../panel-kit';
import {
  downloadRemoteFile,
  QR_CARDS,
  qrFileName,
  qrImageUrl,
  rowActionSx,
  type QrCardKind,
  type QrDoc,
} from './qr-parts';
import { QrRow } from './QrRow';

interface Props {
  kind: QrCardKind;
  /** Reemplaza la línea de uso (p. ej. para nombrar el sorteo). */
  use?: string;
  doc: QrDoc | null;
  loading: boolean;
  /** No se pudo consultar si el QR existe. */
  loadError?: boolean;
  /** Link que llevará el QR cuando se genere. */
  expectedLink?: string;
  /** El QR guardado apunta a un identificador que ya no es el de la tienda. */
  outdated?: boolean;
  /** Motivo por el que todavía no se puede generar. */
  blockedReason?: string;
  generating: boolean;
  onGenerate: () => void;
  onPreview: () => void;
  onRetry: () => void;
}

/** Fila de un QR que se genera y se guarda: registro, postal o sorteo. */
export function GeneratedQrRow({
  kind,
  use,
  doc,
  loading,
  loadError,
  expectedLink,
  outdated,
  blockedReason,
  generating,
  onGenerate,
  onPreview,
  onRetry,
}: Props) {
  const { title } = QR_CARDS[kind];
  const common = { name: title, use: use ?? QR_CARDS[kind].use };
  const image = qrImageUrl(doc);

  const generateButton = (label: string) => (
    <Button
      onClick={onGenerate}
      disabled={generating}
      sx={rowActionSx}
      startIcon={
        generating ? (
          <CircularProgress
            size={14}
            color="inherit"
          />
        ) : undefined
      }
    >
      {generating ? 'Generando…' : label}
    </Button>
  );

  if (loading)
    return (
      <QrRow
        {...common}
        loading
      />
    );

  if (loadError && !doc)
    return (
      <QrRow
        {...common}
        status={{ label: 'No se pudo cargar', tone: 'error' }}
        emptyLink="No pudimos consultar este código. Vuelve a intentarlo."
        action={
          <Button
            onClick={onRetry}
            sx={kitButton.outline}
          >
            Reintentar
          </Button>
        }
      />
    );

  if (!doc)
    return blockedReason ? (
      <QrRow
        {...common}
        status={{ label: 'Falta el identificador', tone: 'neutral' }}
        emptyLink={blockedReason}
      />
    ) : (
      <QrRow
        {...common}
        status={{ label: 'Sin generar', tone: 'neutral' }}
        link={expectedLink}
        emptyLink="Todavía no tiene link."
        action={generateButton('Generar QR')}
      />
    );

  if (outdated)
    return (
      <QrRow
        {...common}
        status={{ label: 'Desactualizado', tone: 'warning' }}
        link={doc.link}
        qrValue={doc.link}
        onOpen={onPreview}
        note="El identificador de la tienda cambió y este QR todavía lleva al anterior. Vuelve a generarlo antes de imprimir."
        action={generateButton('Volver a generar')}
      />
    );

  return (
    <QrRow
      {...common}
      status={{ label: 'Listo', tone: 'success' }}
      link={doc.link}
      qrValue={doc.link}
      onOpen={onPreview}
      action={
        image && (
          <Button
            onClick={() => downloadRemoteFile(image, qrFileName(kind, doc))}
            sx={rowActionSx}
          >
            Descargar QR
          </Button>
        )
      }
    />
  );
}
