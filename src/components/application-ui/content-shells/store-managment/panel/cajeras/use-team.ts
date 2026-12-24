'use client';

import { useCashierRanking } from '@/hooks/fetching/cashiers/useCashiers';
import type { CashierRankingItem, CashierRankingResponse } from '@/services/cashier.service';

/**
 * Cajeras que se piden de una vez para los números del período y el puesto real.
 * Es también el tamaño de página inicial del ranking: así los dos comparten consulta.
 */
export const TEAM_PAGE_SIZE = 25;

type Audit = CashierRankingItem['phoneAudit'];

/** % de números válidos entre los ya revisados; null si todavía no se revisó ninguno. */
export function validPercent(audit: Audit): number | null {
  const checked = (audit?.validPhones ?? 0) + (audit?.invalidPhones ?? 0);
  return checked > 0 ? Math.round(((audit?.validPhones ?? 0) / checked) * 100) : null;
}

/** Registros de una cajera en el período: los nuevos más los que ya estaban en la base. */
export const registrationsOf = (row: Pick<CashierRankingItem, 'newNumbers' | 'existingNumbers'>): number =>
  (row.newNumbers ?? 0) + (row.existingNumbers ?? 0);

export interface PeriodTotals {
  registrations: number;
  newNumbers: number;
  validPercent: number | null;
  invalid: number;
  checked: number;
}

/** Los números del período de toda la tienda, tal como los suma el ranking. */
export function periodTotals(data: CashierRankingResponse): PeriodTotals {
  const audit = data.phoneAudit;
  return {
    registrations: audit?.totalRegistered ?? 0,
    newNumbers: data.totals?.participantsNew ?? 0,
    validPercent: validPercent(audit),
    invalid: audit?.invalidPhones ?? 0,
    checked: (audit?.validPhones ?? 0) + (audit?.invalidPhones ?? 0),
  };
}

/**
 * El equipo completo del período (sin búsqueda): de acá salen los números de
 * arriba, los premios por pagar y el puesto de cada cajera aunque se busque.
 */
export function useTeam(storeId: string | undefined, startDate: string, endDate: string) {
  const query = useCashierRanking({
    startDate,
    endDate,
    storeId: storeId || undefined,
    page: 1,
    limit: TEAM_PAGE_SIZE,
  });
  const members = query.data?.data ?? [];
  const totalCashiers = query.data?.totalCashiers ?? 0;

  return {
    members,
    totalCashiers,
    /** Con más cajeras que el tope, los premios de arriba cuentan sólo las primeras. */
    complete: totalCashiers <= members.length,
    totals: query.data ? periodTotals(query.data) : null,
    rankById: new Map(members.map((member, index) => [member.cashierId, index + 1])),
    // Al cambiar de período quedan a la vista los datos del anterior hasta que llegan los nuevos.
    isLoading: query.isLoading || query.isPlaceholderData,
    isError: query.isError,
  };
}
