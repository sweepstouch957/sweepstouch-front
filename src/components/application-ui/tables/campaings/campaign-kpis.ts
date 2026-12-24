import type { FilterStatsResponse } from '@/services/campaing.service';
import { formatInTimeZone } from 'date-fns-tz';

/** Sin React: los números del resumen de campañas y su explicación en palabras simples. */
export interface CampaignKpi {
  id: string;
  label: string;
  /** Etiqueta corta para la tarjeta, cuando el nombre completo no cabe. */
  short?: string;
  value: string;
  /** Una línea bajo el número: lo que ese número quiere decir hoy. */
  hint: string;
  /** Explicación para la guía "¿Qué significa cada número?". */
  help: string;
  tone: 'primary' | 'success' | 'warning' | 'error' | 'info';
  /** `main` se ve siempre, en una fila; `detail` sólo si piden más números. */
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
  // De los totales, no del promedio guardado por campaña: ese llega en otra escala
  // (0–1) y pintaba "1%" con 89 de cada 100 entregados.
  const rate = pctOf(delivered, sent);
  const done = stats.byStatus.completed ?? 0;
  const scheduled = stats.byStatus.scheduled ?? 0;
  const where = scope === 'store' ? 'de esta tienda' : 'de todas las tiendas';

  const kpis: CampaignKpi[] = [
    {
      id: 'sent',
      label: 'Mensajes enviados',
      short: 'Enviados',
      value: num(sent),
      hint: `${num(stats.total)} ${stats.total === 1 ? 'campaña' : 'campañas'}`,
      help: 'Todos los mensajes que salieron hacia los clientes, sumando las campañas que ves abajo.',
      tone: 'primary',
      group: 'main',
    },
    {
      id: 'rate',
      label: 'Entrega',
      value: sent > 0 ? `${rate}%` : '—',
      hint:
        sent === 0
          ? 'todavía no hay envíos'
          : rate >= GOOD_DELIVERY
            ? 'llegan bien'
            : 'baja: limpiar la lista',
      help: `De cada 100 mensajes enviados, cuántos llegaron al teléfono. De ${GOOD_DELIVERY} para arriba es buen resultado.`,
      tone: sent === 0 || rate >= GOOD_DELIVERY ? 'success' : 'warning',
      group: 'main',
    },
    {
      id: 'sms',
      label: 'Sólo texto (SMS)',
      short: 'Texto · SMS',
      value: num(sms),
      hint: sent > 0 ? `${pctOf(sms, sent)}% del total` : 'sin envíos',
      help: 'Mensajes de puro texto, sin imagen. Son los más baratos.',
      tone: 'info',
      group: 'main',
    },
    {
      id: 'mms',
      label: 'Con imagen (MMS)',
      short: 'Imagen · MMS',
      value: num(mms),
      hint: sent > 0 ? `${pctOf(mms, sent)}% del total` : 'sin envíos',
      help: 'Mensajes que llevan la imagen de la oferta. Cuestan más que el de puro texto.',
      tone: 'info',
      group: 'main',
    },
    {
      id: 'cost',
      label: 'Costo',
      // Sin centavos: en un total de miles estorban y recortan la cifra.
      value: usd.format(Math.round(m.totalCost ?? 0)).replace(/\.00$/, ''),
      hint: where,
      help: 'Lo que costaron los mensajes de estas campañas.',
      tone: 'warning',
      group: 'main',
    },
    {
      id: 'delivered',
      label: 'Sí llegaron',
      value: num(delivered),
      hint: 'confirmados por el teléfono',
      help: 'Mensajes que el teléfono del cliente confirmó haber recibido.',
      tone: 'success',
      group: 'detail',
    },
    {
      id: 'failed',
      label: 'No llegaron',
      value: num(failed),
      hint: failed > 0 ? 'números apagados, viejos o bloqueados' : 'ninguno falló',
      help: 'Mensajes que fallaron: el número ya no existe, lleva mucho apagado o bloqueó los mensajes.',
      tone: failed > 0 ? 'error' : 'success',
      group: 'detail',
    },
  ];

  if (other > 0) {
    kpis.push({
      id: 'other',
      label: 'RCS y otros',
      value: num(other),
      hint: `${pctOf(other, sent)}% de los enviados`,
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

/** Primer y último día del mes en curso (hora de Nueva York), como los pide el filtro de fechas. */
export function currentMonthRange(now: Date = new Date()): { startDate: string; endDate: string } {
  const [year, month] = formatInTimeZone(now, 'America/New_York', 'yyyy-MM').split('-');
  const lastDay = new Date(Number(year), Number(month), 0).getDate();
  return { startDate: `${year}-${month}-01`, endDate: `${year}-${month}-${lastDay}` };
}

/**
 * Los cuatro números del panel de una tienda: lo que salió ESTE mes.
 * `sentThisMonth` son las campañas ya enviadas del mes; `scheduled`, las que faltan por salir.
 */
export function buildStoreMonthKpis(
  sentThisMonth: FilterStatsResponse,
  scheduled: number
): CampaignKpi[] {
  const m = sentThisMonth.messages;
  const reached = m.totalAudience ?? 0;
  const delivered = m.totalDelivered ?? 0;
  const rate = pctOf(delivered, reached);

  return [
    {
      id: 'monthSent',
      label: 'Enviadas este mes',
      value: num(sentThisMonth.total),
      hint: scheduled > 0 ? `${num(scheduled)} más ${scheduled === 1 ? 'programada' : 'programadas'}` : '',
      help: 'Campañas que ya salieron en el mes en curso. Debajo, las que están programadas para lo que queda del mes.',
      tone: 'primary',
      group: 'main',
    },
    {
      id: 'monthReached',
      label: 'Personas alcanzadas',
      value: num(reached),
      hint: '',
      help: 'A cuántos clientes se les mandó mensaje este mes, sumando todas las campañas enviadas.',
      tone: 'info',
      group: 'main',
    },
    {
      id: 'monthRate',
      label: 'Entrega media',
      value: reached > 0 ? `${rate}%` : '—',
      hint: '',
      help: `De cada 100 mensajes enviados este mes, cuántos llegaron al teléfono. De ${GOOD_DELIVERY} para arriba es buen resultado.`,
      tone: reached === 0 || rate >= GOOD_DELIVERY ? 'success' : 'warning',
      group: 'main',
    },
    {
      id: 'monthCost',
      label: 'Costo del mes',
      value: usd.format(m.totalCost ?? 0),
      hint: '',
      help: 'Lo que costaron los mensajes de las campañas enviadas este mes.',
      tone: 'warning',
      group: 'main',
    },
  ];
}
