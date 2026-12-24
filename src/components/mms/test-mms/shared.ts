import type { useMmsSend } from '@/hooks/useMmsTest';
import type { Customer } from '@/services/customerService';

export type MmsSend = ReturnType<typeof useMmsSend>;

/** Qué página abre el link del mensaje: la lista de ofertas o la experiencia completa. */
export type TestFlow = 'prercs' | 'rcs';

export interface TestProduct {
  name: string;
  price: string;
  unit?: string;
  category?: string;
  emoji?: string;
  imageUrl?: string;
  isHero?: boolean;
  savings?: string;
}

/** El número completo y, si se conoce, el nombre: nunca "cliente 1, 2, 3". */
export const recipientLabel = (customer: Customer) =>
  `${customer.phoneNumber}${customer.firstName ? ` · ${customer.firstName}` : ''}`;

export const numbersLabel = (count: number) => (count === 1 ? '1 número' : `${count} números`);

/** Los links del SMS van sin "https://" (menos caracteres); para abrirlos hace falta. */
export const withScheme = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export const isPdfUrl = (url?: string | null): boolean => !!url && /\.pdf(\?.*)?$/i.test(url);

/** Recuadro suave que agrupa datos dentro del diálogo. */
export const softBoxSx = {
  p: 2,
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
} as const;
