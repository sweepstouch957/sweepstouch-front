'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import { nyTime } from '../form/nyTime';
import { MSG_TYPE_INFO } from './rcs-domain';
import type { RcsBuilderApi } from './use-rcs-builder';

/**
 * Confirmación del editor RCS. Tres casos que NO se deben confundir:
 *  - prueba a números elegidos (sale ahora),
 *  - "primeros N": envío REAL e inmediato a clientes → hay que escribir ENVIAR,
 *  - campaña programada a toda la base.
 */
export default function RcsSendConfirmDialog({
  b,
  open,
  storeName,
  loading,
  onConfirm,
  onClose,
}: {
  b: RcsBuilderApi;
  open: boolean;
  storeName: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const realNow = b.sendsNow && !b.isTest;
  const count = b.audienceCount.toLocaleString();
  const message = `${MSG_TYPE_INFO[b.msgType].label}${
    b.msgType === 'CAROUSEL' ? ` de ${b.cards.length} cards` : ''
  }`;

  const title = b.isTest
    ? 'Enviar prueba RCS ahora'
    : realNow
      ? `Enviar RCS ahora a ${count} clientes reales`
      : 'Confirmar campaña RCS';

  return (
    <ConfirmDialog
      open={open}
      severity={realNow ? 'warning' : 'primary'}
      title={title}
      description={
        realNow
          ? `No es una prueba: el mensaje les llega de verdad a los primeros ${count} clientes de la base de ${storeName} y sale AHORA MISMO.`
          : undefined
      }
      details={[
        ...(b.sendsNow ? [] : [['Campaña', `«${b.title}»`] as const]),
        ['Mensaje', message],
        [
          'Se envía a',
          b.isTest
            ? `${b.parsedNumbers.length} número${b.parsedNumbers.length === 1 ? '' : 's'} de prueba`
            : `${count} clientes de ${storeName}`,
        ],
        ['Cuándo', b.sendsNow ? 'Ahora mismo' : `${nyTime(b.startDate)} (hora NY)`],
        ['Remitente', 'sweepstouch (RCS)'],
      ]}
      confirmWord={realNow ? 'ENVIAR' : undefined}
      confirmLabel={
        loading
          ? b.sendsNow
            ? 'Enviando…'
            : 'Creando…'
          : b.sendsNow
            ? 'Enviar ahora'
            : 'Crear campaña'
      }
      loading={loading}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
