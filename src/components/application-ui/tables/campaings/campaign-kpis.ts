import type { FilterStatsResponse } from '@/services/campaing.service';

/** Sin React: los números del resumen de campañas y su explicación en palabras simples. */
export interface CampaignKpi {
  id: string;
  label: string;
  value: string;
  /** Una línea bajo el número: lo que ese número quiere decir hoy. */
  hint: string;
  /** Explicación para la guía "¿Qué significa cada número?". */
  help: string;
  tone: 'primary' | 'success' | 'warning' | 'error' | 'info';
  /** `main` se ve siempre (también compacto); `detail` sólo en la vista completa. */
  group: 'main' | 'detail';
}

const num = (n?: number) => Math.round(n ?? 0).toLocaleString('en-US');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const pctOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

/** Entrega media a partir de la cual se considera sana (mismo umbral que tenía el KPI). */
export const GOOD_DELIVERY = 85;

export function buildCampaignKpis(
  stats: FilterStatsResponse,
  scope: 'store' | 'network'
): CampaignKpi[] {
  const m = stats.messages;
  const sent = m.totalSent ?? 0;
  const delivered = m.totalDelivered ?? 0;
  const failed = m.totalErrors ?? 0;
  const sms = m.totalSmsSent ?? 0;
  const mms = m.totalMmsSent ?? 0;
  // Lo que no es ni texto ni imagen salió por otro canal (campañas RCS).
  const other = Math.max(0, sent - sms - mms);
  const rate = Math.round(m.avgDeliveryRate ?? 0);
  const done = stats.byStatus.completed ?? 0;
  const scheduled = stats.byStatus.scheduled ?? 0;
  const where = scope === 'store' ? 'de esta tienda' : 'de todas las tiendas';

  const kpis: CampaignKpi[] = [
    {
      id: 'sent',
      label: 'Mensajes enviados',
      value: num(sent),
      hint: `en ${num(stats.total)} ${stats.total === 1 ? 'campaña' : 'campañas'}`,
      help: 'Todos los mensajes que salieron hacia los clientes, sumando las campañas que ves abajo.',
      tone: 'primary',
      group: 'main',
    },
    {
      id: 'delivered',
      label: 'Sí llegaron',
      value: num(delivered),
      hint: sent > 0 ? `${pctOf(delivered, sent)} de cada 100 enviados` : 'todavía no hay envíos',
      help: 'Mensajes que el teléfono del cliente confirmó haber recibido.',
      tone: 'success',
      group: 'main',
    },
    {
      id: 'failed',
      label: 'No llegaron',
      value: num(failed),
      hint: failed > 0 ? 'números apagados, viejos o bloqueados' : 'ninguno falló',
      help: 'Mensajes que fallaron: el número ya no existe, lleva mucho apagado o bloqueó los mensajes.',
      tone: failed > 0 ? 'error' : 'success',
      group: 'main',
    },
    {
      id: 'rate',
      label: 'Entrega promedio',
      value: `${rate}%`,
      hint:
        done === 0
          ? 'aún no hay campañas terminadas'
          : rate >= GOOD_DELIVERY
            ? 'va bien'
            : 'baja: conviene limpiar la lista de números',
      help: `De cada 100 mensajes, cuántos llegan en promedio en las campañas ya terminadas. De ${GOOD_DELIVERY} para arriba es buen resultado.`,
      tone: done === 0 || rate >= GOOD_DELIVERY ? 'success' : 'warning',
      group: 'main',
    },
    {
      id: 'cost',
      label: 'Costo',
      value: usd.format(m.totalCost ?? 0),
      hint: where,
      help: 'Lo que costaron los mensajes de estas campañas.',
      tone: 'warning',
      group: 'main',
    },
    {
      id: 'sms',
      label: 'Sólo texto (SMS)',
      value: num(sms),
      hint: sent > 0 ? `${pctOf(sms, sent)} de cada 100 enviados` : 'sin envíos',
      help: 'Mensajes de puro texto, sin imagen. Son los más baratos.',
      tone: 'info',
      group: 'detail',
    },
    {
      id: 'mms',
      label: 'Con imagen (MMS)',
      value: num(mms),
      hint: sent > 0 ? `${pctOf(mms, sent)} de cada 100 enviados` : 'sin envíos',
      help: 'Mensajes que llevan la imagen de la oferta. Cuestan más que el de puro texto.',
      tone: 'info',
      group: 'detail',
    },
  ];

  if (other > 0) {
    kpis.push({
      id: 'other',
      label: 'RCS y otros',
      value: num(other),
      hint: `${pctOf(other, sent)} de cada 100 enviados`,
      help: 'Mensajes que salieron por otro canal, como RCS (el mensaje con botones y carrusel).',
      tone: 'info',
      group: 'detail',
    });
  }

  kpis.push(
    {
      id: 'campaigns',
      label: 'Campañas',
      value: num(stats.total),
      hint: `${num(done)} terminadas · ${num(scheduled)} programadas`,
      help: 'Cuántas campañas hay con los filtros puestos. Terminada: ya se envió. Programada: saldrá sola en su fecha.',
      tone: 'primary',
      group: 'detail',
    },
    {
      id: 'queued',
      label: 'En fila',
      value: num(m.totalQueued),
      hint: (m.totalQueued ?? 0) > 0 ? 'esperando su turno para salir' : 'nada pendiente',
      help: 'Mensajes que ya están listos pero todavía no salen. Es normal mientras una campaña se está enviando.',
      tone: 'info',
      group: 'detail',
    },
    {
      id: 'notSent',
      label: 'No salieron',
      value: num(m.totalNotSent),
      hint: (m.totalNotSent ?? 0) > 0 ? 'se quedaron sin enviar' : 'todo salió',
      help: 'Mensajes de la campaña que no llegaron a salir.',
      tone: (m.totalNotSent ?? 0) > 0 ? 'warning' : 'success',
      group: 'detail',
    }
  );

  return kpis;
}
