/** El sorteo ya creado visto por la pantalla que lo administra. Sin React: se prueba solo. */
import type { Checklist, ChecklistStepKey, Sweepstakes } from '@/services/sweepstakes.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/* ─── Pestañas ────────────────────────────────────────────────────────────── */

export type ManageTab = 'datos' | 'pasos' | 'mensaje';

export const MANAGE_TABS: ReadonlyArray<{ value: ManageTab; label: string }> = [
  { value: 'datos', label: 'Datos del sorteo' },
  { value: 'pasos', label: 'Pasos' },
  { value: 'mensaje', label: 'Mensaje' },
];

export const DEFAULT_TAB: ManageTab = 'datos';

export const parseTab = (raw: string | null): ManageTab =>
  MANAGE_TABS.find((tab) => tab.value === raw)?.value ?? DEFAULT_TAB;

/* ─── Pasos ───────────────────────────────────────────────────────────────── */

export const STEPS: ReadonlyArray<{
  key: ChecklistStepKey;
  label: string;
  owner: string;
  hint: string;
}> = [
  {
    key: 'clientBrief',
    label: 'Recibir los datos del cliente',
    owner: 'Atención al cliente',
    hint: 'Premio, fechas, reglas y cómo se participa. Queda listo solo al crear el sorteo.',
  },
  {
    key: 'designAssets',
    label: 'Preparar los diseños',
    owner: 'Diseño',
    hint: 'El volante, la imagen de la página de registro y la de las tablets. Suele tomar 48 horas.',
  },
  {
    key: 'optinMedia',
    label: 'Preparar la página de registro',
    owner: 'Plataforma',
    hint: 'La página donde la gente deja su número para participar.',
  },
  {
    key: 'storeInfra',
    label: 'Preparar la tienda',
    owner: 'Soporte técnico',
    hint: 'Probar que la tablet de la tienda y la impresora de tickets funcionen.',
  },
  {
    key: 'physicalMaterials',
    label: 'Imprimir los materiales',
    owner: 'Producción',
    hint: 'Carteles, camisas y stands: diseño final e impresión.',
  },
  {
    key: 'campaignSend',
    label: 'Enviar la campaña',
    owner: 'Marketing',
    hint: 'Elegir a qué clientes se les escribe y programar el mensaje que los invita a participar.',
  },
  {
    key: 'monitoring',
    label: 'Seguimiento y ayuda',
    owner: 'Operaciones',
    hint: 'Revisar los registros de cada día y ayudar a las tiendas.',
  },
];

export const firstPendingStep = (checklist?: Checklist) =>
  STEPS.find((step) => !checklist?.[step.key]?.done)?.key;

/* ─── Plazo: 7 días desde que se creó el sorteo ───────────────────────────── */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const TOTAL = 7 * DAY;

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** "3 días y 4 horas", "5 horas", "menos de una hora". */
function friendlyDuration(ms: number): string {
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const parts = [
    days > 0 && plural(days, 'día', 'días'),
    hours > 0 && plural(hours, 'hora', 'horas'),
  ].filter(Boolean);
  return parts.join(' y ') || 'menos de una hora';
}

export function stepsDeadline(createdAt: string, now = Date.now()) {
  const left = new Date(createdAt).getTime() + TOTAL - now;
  if (left <= 0)
    return {
      label: 'Atrasado',
      tone: 'error' as const,
      text: `El plazo de 7 días venció hace ${friendlyDuration(-left)}`,
    };
  const soon = left <= 3 * DAY;
  return {
    label: soon ? 'Por vencer' : 'A tiempo',
    tone: soon ? ('warning' as const) : ('success' as const),
    text: `Tiempo para terminarlos: ${friendlyDuration(left)}`,
  };
}

/* ─── Cabecera ────────────────────────────────────────────────────────────── */

const STATUS_LABELS: Record<string, string> = {
  'in progress': 'En curso',
  completed: 'Terminado',
  cancelled: 'Cancelado',
};

const friendlyDate = (iso: string) => format(new Date(iso), "d 'de' MMMM 'de' yyyy", { locale: es });

/** "Del 1 de diciembre de 2026 al 31 de diciembre de 2026 · En curso". */
export function summaryLine({ startDate, endDate, status }: Sweepstakes): string {
  const dates =
    startDate && endDate
      ? `Del ${friendlyDate(startDate)} al ${friendlyDate(endDate)}`
      : 'Sin fechas todavía';
  return [dates, STATUS_LABELS[status]].filter(Boolean).join(' · ');
}
