'use client';

import { useConfirm } from '@/components/base/confirm';
import { orderAdminService, type MatrixRow, type OrderDetail } from '@/services/rcs-matrix.service';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { statusMeta } from './constants';

/**
 * El detalle de un pedido y lo que se puede hacer con él desde la ficha. Son los
 * MISMOS servicios que usa el sitio de la tienda: acá sólo se llaman desde otra
 * pantalla. Los productos se piden recién cuando la tarjeta se abre.
 */
export function useOrderActions(row: MatrixRow, enabled: boolean, onChanged: () => void) {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  // Lo que ya se marcó agotado en esta sesión: el botón queda apagado y se ve.
  const [outOfStock, setOutOfStock] = useState<Set<string>>(new Set());

  const detail = useQuery({
    queryKey: ['order-detail', row._id],
    queryFn: () => orderAdminService.detail(row._id),
    enabled,
    staleTime: 15_000,
  });

  const run = async (fn: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: ['order-detail', row._id] });
      onChanged();
      toast.success(done);
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'No se pudo completar. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return {
    order: detail.data,
    loading: detail.isLoading,
    busy,
    outOfStock,

    approve: (order: OrderDetail) =>
      void run(() => orderAdminService.review(order._id), 'Pedido aprobado'),

    advance: (order: OrderDetail, to: string) =>
      void run(
        () => orderAdminService.setFulfillment(order._id, to),
        `Pedido ${row.orderNumber}: ${statusMeta(to).label.toLowerCase()}`
      ),

    payInStore: (order: OrderDetail) =>
      void run(() => orderAdminService.payInStore(order._id), 'Quedó como pagado en la tienda'),

    confirmPickup: (order: OrderDetail) =>
      void run(() => orderAdminService.confirmPickup(order._id), 'Hora de recogida confirmada'),

    cancel: (order: OrderDetail) =>
      void confirm({
        title: '¿Cancelar este pedido?',
        description: 'El cliente recibe el aviso de cancelación. Después no se puede volver a abrir.',
        severity: 'error',
        confirmLabel: 'Sí, cancelar el pedido',
        cancelLabel: 'No, volver',
      }).then(
        (ok) =>
          ok && run(() => orderAdminService.setFulfillment(order._id, 'cancelled'), 'Pedido cancelado')
      ),

    /** El producto no había para ESTE pedido: se quita y se devuelve el dinero de esa línea. */
    refundItem: (order: OrderDetail, index: number, name: string) =>
      void confirm({
        title: `¿No había «${name}»?`,
        description: 'Se quita del pedido y al cliente se le devuelve el dinero de ese producto.',
        confirmLabel: 'No había, devolver el dinero',
      }).then(
        (ok) =>
          ok &&
          run(() => orderAdminService.markUnavailable(order._id, index), 'Producto quitado del pedido')
      ),

    /** El producto se acabó en la TIENDA: deja de ofrecerse a todos, no sólo a este cliente. */
    markOutOfStock: (name: string) =>
      void confirm({
        title: `¿Se acabó «${name}» en la tienda?`,
        description: 'Deja de ofrecerse a todos los clientes de la tienda, no solo a este.',
        confirmLabel: 'Sí, se acabó',
      }).then(
        (ok) =>
          ok &&
          run(async () => {
            await orderAdminService.markOutOfStock(row.storeSlug, name);
            setOutOfStock((prev) => new Set(prev).add(name));
          }, `«${name}» quedó como agotado en la tienda`)
      ),
  };
}

export type OrderActions = ReturnType<typeof useOrderActions>;
