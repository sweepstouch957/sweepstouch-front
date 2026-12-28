// src/hooks/fetching/cashiers/useCashierRewards.ts
"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { rewardsService } from "@/services/rewards.service";

/** Sólo consulta (y refresca cada 30 s) mientras el detalle de la cajera está montado. */
export function useCashierRewardProgress(cashierId?: string, storeId?: string) {
  return useQuery({
    queryKey: ["rewards", "progress", cashierId, storeId],
    queryFn: () => rewardsService.getProgress(cashierId!, storeId!),
    enabled: Boolean(cashierId && storeId),
    refetchInterval: 30_000,
  });
}

export function useCashierRewards(cashierId?: string, storeId?: string) {
  return useQuery({
    queryKey: ["rewards", "list", cashierId, storeId],
    queryFn: () => rewardsService.listRewards(cashierId!, storeId!),
    enabled: Boolean(cashierId && storeId),
    staleTime: 15_000,
  });
}

export function useMarkRewardPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rewardsService.markPaid,
    // El error lo muestra el diálogo de confirmación, que queda abierto para reintentar.
    onSuccess: () => {
      toast.success("Recompensa marcada como pagada");
      return qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}
