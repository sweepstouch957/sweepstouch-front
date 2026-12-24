'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import type { UpdateStoreBody } from '@/services/store.service';
import type { ReactNode } from 'react';

/**
 * Confirmación de los dos cambios del perfil que no se arreglan con un "deshacer":
 * cambiar el identificador (cambia los enlaces públicos) y cancelar la tienda.
 * `patch` es lo que se va a guardar; `null` = cerrado.
 */
export default function SensitiveChangeDialog({
  patch,
  currentSlug,
  saving,
  onConfirm,
  onClose,
}: {
  patch: UpdateStoreBody | null;
  currentSlug: string;
  saving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const changesSlug = patch?.slug !== undefined;
  const cancels = patch?.status === 'cancelled';

  const details: [string, ReactNode][] = [];
  if (changesSlug) {
    details.push(
      ['Identificador actual', currentSlug || '—'],
      ['Identificador nuevo', patch?.slug || '—']
    );
  }
  if (cancels) details.push(['Estado', 'Cancelada (la tienda queda inactiva)']);

  const warnings = [
    changesSlug &&
      'El identificador forma parte de los enlaces públicos de la tienda: registro de clientes, kiosko, linktree y los QR ya impresos. Los que usan el identificador anterior pueden dejar de funcionar.',
    cancels && 'La tienda queda cancelada e inactiva: sus campañas dejan de salir.',
  ].filter(Boolean);

  return (
    <ConfirmDialog
      open={Boolean(patch)}
      severity={cancels ? 'error' : 'warning'}
      title={cancels ? 'Cancelar la tienda' : 'Cambiar el identificador de la tienda'}
      description={warnings.join(' ')}
      details={details}
      confirmLabel="Guardar cambios"
      cancelLabel="Volver"
      loading={saving}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
