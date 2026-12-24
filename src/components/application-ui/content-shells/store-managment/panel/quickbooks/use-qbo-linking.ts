'use client';

import { useConfirm } from '@/components/base/confirm';
import { useQboLinkStore, useQboUnlinkStore } from '@hooks/fetching/qbo/useQbo';

export type QboCustomerPick = { qboCustomerId: string; qboName: string };

/**
 * Conectar la tienda con un cliente de QuickBooks y desconectarla. Las dos acciones
 * viven juntas porque no pueden correr a la vez y las dos se confirman antes.
 */
export function useQboLinking(
  storeId: string,
  storeName: string | undefined,
  /** `undefined` = todavía no se sabe (cargando o QuickBooks no respondió). */
  linked: boolean | undefined
) {
  const confirm = useConfirm();
  const link = useQboLinkStore(storeId);
  const unlink = useQboUnlinkStore(storeId);
  const store = storeName || 'esta tienda';

  /** Conectar encima de una conexión que ya existe, o con un cliente tomado, se confirma. */
  const linkTo = async (customer: QboCustomerPick, takenByOther: boolean, onLinked?: () => void) => {
    if (linked || takenByOther) {
      const ok = await confirm({
        title: linked ? '¿Cambiar el cliente de QuickBooks?' : '¿Conectar con un cliente ya tomado?',
        description: [
          linked &&
            `${store} ya está conectada a un cliente de QuickBooks. Si sigues, esa conexión se reemplaza por «${customer.qboName}».`,
          takenByOther &&
            `«${customer.qboName}» ya está conectado a otra tienda. Un cliente de QuickBooks debería pertenecer a una sola.`,
        ]
          .filter(Boolean)
          .join(' '),
        confirmLabel: 'Conectar de todos modos',
        severity: 'warning',
      });
      if (!ok) return;
    }
    link.mutate(customer.qboCustomerId, { onSuccess: onLinked });
  };

  const removeLink = async () => {
    const ok = await confirm({
      title: '¿Desconectar de QuickBooks?',
      description: `${store} dejará de mostrar su saldo, facturas y pagos de QuickBooks hasta que la conectes otra vez. En QuickBooks no se borra nada.`,
      // Con el nombre a la vista hay que escribirlo: nadie desconecta la tienda equivocada.
      confirmWord: storeName?.trim() || undefined,
      confirmLabel: 'Desconectar',
      severity: 'warning',
    });
    if (ok) unlink.mutate();
  };

  return { linkTo, removeLink, busy: link.isPending || unlink.isPending };
}
