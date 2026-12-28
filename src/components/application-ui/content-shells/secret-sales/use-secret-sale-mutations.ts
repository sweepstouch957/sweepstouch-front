'use client';

import { secretSaleService, type SecretSale } from '@/services/secret-sale.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { SaleFormValues } from './sale-form';

/** Guardar, pausar o reanudar y eliminar las ventas secretas de una tienda. */
export function useSecretSaleMutations(storeId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['secret-sales', storeId] });

  const save = useMutation({
    mutationFn: ({ values, editing }: { values: SaleFormValues; editing: SecretSale | null }) =>
      editing
        ? secretSaleService.update(editing._id, values)
        : secretSaleService.create({ ...values, storeId }),
    onSuccess: (_saved, { editing }) => {
      toast.success(editing ? 'Venta secreta actualizada' : 'Venta secreta creada');
      void invalidate();
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'No se pudo guardar'),
  });

  const toggle = useMutation({
    mutationFn: (sale: SecretSale) => secretSaleService.update(sale._id, { isActive: !sale.isActive }),
    onSuccess: (_saved, sale) => {
      toast.success(sale.isActive ? 'Venta secreta pausada' : 'Venta secreta reanudada');
      void invalidate();
    },
    onError: () => toast.error('No se pudo cambiar. Inténtalo de nuevo.'),
  });

  const remove = useMutation({
    mutationFn: (sale: SecretSale) => secretSaleService.remove(sale._id),
    onSuccess: () => {
      toast.success('Venta secreta eliminada');
      void invalidate();
    },
    onError: () => toast.error('No se pudo eliminar. Inténtalo de nuevo.'),
  });

  return { save, toggle, remove };
}
