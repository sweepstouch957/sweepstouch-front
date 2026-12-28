import type {
  ContractStatsResponse,
  ContractStatus,
  StoreContract,
} from '@/services/store.service';

/** Contratos que se piden al servidor por página. */
export const PAGE_SIZE = 15;

/** Lo que se ve en la lista: todos o los de un solo estado. */
export type StatusFilter = 'all' | ContractStatus;

type StatusMeta = {
  value: ContractStatus;
  /** Un contrato: "Firmado". */
  label: string;
  /** El grupo: "Firmados". */
  plural: string;
  tone: 'neutral' | 'success' | 'warning' | 'info';
  /** Dónde viene su contador en `GET /store/contracts/stats`. */
  statsKey: keyof ContractStatsResponse;
};

/** Los estados, en el orden en que avanza un contrato. */
export const CONTRACT_STATUSES: StatusMeta[] = [
  { value: 'pending', label: 'Pendiente', plural: 'Pendientes', tone: 'warning', statsKey: 'pending' },
  { value: 'contract_created', label: 'Por firmar', plural: 'Por firmar', tone: 'info', statsKey: 'created' },
  { value: 'signed', label: 'Firmado', plural: 'Firmados', tone: 'success', statsKey: 'signed' },
  { value: 'cancelled', label: 'Cancelado', plural: 'Cancelados', tone: 'neutral', statsKey: 'cancelled' },
];

/** Nombre y color de un estado. Uno que el panel no conoce se muestra tal cual llega. */
export function statusMeta(status: ContractStatus): Pick<StatusMeta, 'label' | 'tone'> {
  return CONTRACT_STATUSES.find((s) => s.value === status) ?? { label: status, tone: 'neutral' };
}

/** Lo que cuestan las tabletas del contrato (las pequeñas no se cobran). */
export const tabletsCost = (contract: StoreContract) =>
  (contract.tabletCostEach || 0) * (contract.tabletCount || 0);

/** Instalación más tabletas. */
export const contractTotal = (contract: StoreContract) =>
  tabletsCost(contract) + (contract.installationCost || 0);

const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "2 cajas · 3 tabletas grandes · 1 impresora". */
export function equipmentSummary(contract: StoreContract): string {
  const parts = [counted(contract.cashRegisters, 'caja', 'cajas')];
  if (contract.tabletCount > 0) {
    parts.push(
      contract.tabletType === 'large'
        ? counted(contract.tabletCount, 'tableta grande', 'tabletas grandes')
        : counted(contract.tabletCount, 'tableta pequeña', 'tabletas pequeñas')
    );
  }
  if (contract.hasPrinters) parts.push(counted(contract.printerCount, 'impresora', 'impresoras'));
  return parts.join(' · ');
}

const TABLET_TYPE_LABEL: Record<StoreContract['tabletType'], string> = {
  large: 'Grande',
  small: 'Pequeña (sin costo)',
  none: 'No lleva tabletas',
};

export const tabletTypeLabel = (type: StoreContract['tabletType']) => TABLET_TYPE_LABEL[type] ?? type;

/** De dónde salió el pedido. Los contratos viejos no lo traen: se hicieron en el panel. */
export const sourceLabel = (source: StoreContract['source']) => {
  if (source === 'landing') return 'Página web';
  if (source === 'other') return 'Otro';
  return 'Panel de administración';
};

/** Qué decir cuando la lista queda vacía: no es lo mismo no encontrar que no tener. */
export function emptyMessage(search: string, status: StatusFilter): { title: string; hint: string } {
  if (search)
    return {
      title: 'Ningún contrato coincide con esa búsqueda',
      hint: 'Prueba con menos letras o con otro dato de la tienda.',
    };
  if (status !== 'all')
    return {
      title: 'No hay contratos en este grupo',
      hint: 'Toca «Todos» para ver la lista completa.',
    };
  return {
    title: 'Todavía no hay contratos',
    hint: 'Usa «Nuevo contrato» para registrar el primero.',
  };
}
