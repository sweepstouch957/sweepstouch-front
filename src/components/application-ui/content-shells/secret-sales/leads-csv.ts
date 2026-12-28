import type { SecretSaleLead } from '@/services/secret-sale.service';
import { format } from 'date-fns';
import { formatUsPhone } from './constants';

/** CSV a mano: son seis columnas, no vale una dependencia. */
function toCsv(rows: Record<string, string>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}

/** La lista de personas como texto CSV, lista para abrir en Excel. */
export function leadsCsv(leads: SecretSaleLead[]): string {
  return toCsv(
    leads.map((lead) => ({
      Nombre: lead.firstName,
      Apellido: lead.lastName,
      Email: lead.email,
      Teléfono: formatUsPhone(lead.phone),
      Desbloqueos: String(lead.unlockCount),
      Último: format(new Date(lead.lastUnlockAt), 'yyyy-MM-dd HH:mm'),
    }))
  );
}

/** Nombre del archivo: el título de la venta en minúsculas y con guiones. */
export const leadsFileName = (saleTitle: string) =>
  `contactos-${saleTitle.replace(/\s+/g, '-').toLowerCase()}.csv`;
