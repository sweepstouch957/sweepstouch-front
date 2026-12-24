'use client';

import type { LinktreeShortLink } from '@/services/short-link.service';
import { Button } from '@mui/material';
import Link from 'next/link';
import { kitButton } from '../../panel-kit';
import { STORES_HREF } from '../../sections';
import { QR_CARDS, rowActionSx, saveLocalFile } from './qr-parts';
import { QrRow } from './QrRow';

const NO_SLUG = 'Esta tienda todavía no tiene identificador, así que no tiene este link.';

function RetryButton({ onRetry }: { onRetry: () => void }) {
  return (
    <Button
      onClick={onRetry}
      sx={kitButton.outline}
    >
      Reintentar
    </Button>
  );
}

/* ─── Sorteo activo, cuando todavía no hay un QR que mostrar ──────────────── */

/** No se pudo saber si hay sorteo, o la tienda no tiene ninguno corriendo. */
export function NoSweepstakeRow({
  storeId,
  failed,
  onRetry,
}: {
  storeId: string;
  /** Falló la consulta (no es «sin sorteo»). */
  failed: boolean;
  onRetry: () => void;
}) {
  const { title, use } = QR_CARDS.sweepstake;

  if (failed)
    return (
      <QrRow
        name={title}
        use={use}
        status={{ label: 'No se pudo cargar', tone: 'error' }}
        emptyLink="No sabemos si esta tienda tiene un sorteo activo. Vuelve a intentarlo."
        action={<RetryButton onRetry={onRetry} />}
      />
    );

  return (
    <QrRow
      name={title}
      use={use}
      status={{ label: 'Sin sorteo', tone: 'neutral' }}
      emptyLink="Sin link mientras la tienda no tenga un sorteo activo"
      action={
        <Button
          component={Link}
          href={`${STORES_HREF}/edit/${storeId}?tag=sweepstakes`}
          sx={rowActionSx}
        >
          Ir a Sorteos
        </Button>
      }
    />
  );
}

/* ─── Póster: registro con código y entrada a Mi cuenta ───────────────────── */

/** Fijo por tienda: se arma con el identificador, no hay nada que generar ni guardar. */
export function PosterRow({
  slug,
  link,
  loading,
  onDownload,
}: {
  slug?: string;
  link: string;
  loading: boolean;
  onDownload: () => void;
}) {
  const name = 'Póster';
  const use = 'Pide el número, lo confirma con un código, registra al cliente y abre Mi cuenta.';

  if (loading || !slug)
    return (
      <QrRow
        name={name}
        use={use}
        loading={loading}
        status={{ label: 'Falta el identificador', tone: 'neutral' }}
        emptyLink={NO_SLUG}
      />
    );

  return (
    <QrRow
      name={name}
      use={use}
      status={{ label: 'Listo', tone: 'success' }}
      link={link}
      qrValue={link}
      action={
        <Button
          onClick={onDownload}
          sx={rowActionSx}
        >
          Descargar QR
        </Button>
      }
    />
  );
}

/* ─── Linktree: el link corto permanente ──────────────────────────────────── */

const clicks = (hits: number) => `${hits.toLocaleString('es')} ${hits === 1 ? 'clic' : 'clics'}`;

/**
 * El link corto del linktree (`swtrcs.com/s/XXXXXX`): el mismo que reciben los
 * clientes en las campañas. No cambia nunca, así que también sirve impreso.
 */
export function LinktreeRow({
  slug,
  data,
  loading,
  error,
  onRetry,
  onDownload,
}: {
  slug?: string;
  data?: LinktreeShortLink;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  /** Baja el QR del link corto, dibujado en el navegador. */
  onDownload: () => void;
}) {
  const name = 'Linktree';
  const use = 'El link corto que va en las campañas';

  if (loading)
    return (
      <QrRow
        name={name}
        use={use}
        loading
      />
    );

  if (!slug)
    return (
      <QrRow
        name={name}
        use={use}
        status={{ label: 'Falta el identificador', tone: 'neutral' }}
        emptyLink={NO_SLUG}
      />
    );

  if (error || !data)
    return (
      <QrRow
        name={name}
        use={use}
        status={{ label: 'No se pudo cargar', tone: 'error' }}
        emptyLink="No se pudo obtener el link corto. Vuelve a intentarlo."
        action={<RetryButton onRetry={onRetry} />}
      />
    );

  return (
    <QrRow
      name={name}
      // Los clics son un dato real: sin respuesta no se inventa un «0 clics».
      use={`${use} · ${clicks(data.hits)}`}
      status={{ label: 'Listo', tone: 'success' }}
      link={data.shortUrl}
      qrValue={data.shortUrl}
      action={
        <Button
          onClick={onDownload}
          sx={rowActionSx}
        >
          Descargar QR
        </Button>
      }
    />
  );
}

/* ─── Raspa y gana ────────────────────────────────────────────────────────── */

/**
 * QR impreso del Raspa y gana: fijo por tienda. Lo dibuja el servidor al vuelo
 * (no se genera ni se guarda desde acá) y sólo existe con el juego encendido.
 */
export function RaspaRow({
  slug,
  image,
  link,
  loading,
  notActive,
  error,
  onRetry,
}: {
  slug?: string;
  /** PNG ya descargado (object URL). */
  image?: string;
  /** Link que codifica el QR. */
  link?: string;
  loading: boolean;
  /** La tienda no tiene el juego activo. */
  notActive: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const name = 'Raspa y gana';
  const use = 'Para imprimir junto a la caja. Necesita el juego encendido.';

  if (loading)
    return (
      <QrRow
        name={name}
        use={use}
        loading
      />
    );

  if (!slug)
    return (
      <QrRow
        name={name}
        use={use}
        status={{ label: 'Falta el identificador', tone: 'neutral' }}
        emptyLink={NO_SLUG}
      />
    );

  if (notActive)
    return (
      <QrRow
        name={name}
        use={use}
        status={{ label: 'Juego apagado', tone: 'neutral' }}
        emptyLink="Sin link mientras el juego esté apagado"
        note="Se enciende en la sección Juegos del portal de la tienda."
      />
    );

  if (error || !image)
    return (
      <QrRow
        name={name}
        use={use}
        status={{ label: 'No se pudo cargar', tone: 'error' }}
        emptyLink="No se pudo obtener este código. Vuelve a intentarlo."
        action={<RetryButton onRetry={onRetry} />}
      />
    );

  return (
    <QrRow
      name={name}
      use={use}
      status={{ label: 'Listo', tone: 'success' }}
      link={link}
      image={image}
      action={
        <Button
          onClick={() => saveLocalFile(image, `raspa-y-gana-${slug}.png`)}
          sx={rowActionSx}
        >
          Descargar QR
        </Button>
      }
    />
  );
}
