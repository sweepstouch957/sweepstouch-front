import { format } from 'date-fns';
import { phoneValidLabel, SMS_STATUS_LABEL } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import type { SmsAuditResponse } from '@/services/cashier.service';

const statusLabel = (status?: string | null) => (status ? SMS_STATUS_LABEL[status] ?? status : '–');

/** Descarga la auditoría SMS del rango como XLSX (hojas Resumen y Detalle). */
export async function exportSmsAuditXlsx(
  data: SmsAuditResponse,
  { startDate, endDate, storeName }: { startDate: string; endDate: string; storeName?: string }
) {
  const { utils, writeFile } = await import('xlsx');
  const { summary } = data;

  const summaryRows: (string | number)[][] = [
    ['Auditoría SMS — Reporte de validación'],
    [],
    ['Tienda', storeName || data.storeId],
    ['Rango de fechas', `${startDate} → ${endDate}`],
    ...(summary.lastCampaignTitle ? [['Última campaña cruzada', summary.lastCampaignTitle]] : []),
    [],
    ['─── SMS DE REGISTRO (participaciones) ───'],
    ['Métrica', 'Cantidad', '%'],
    ['Total registros', summary.total, '100%'],
    ['Entregados', summary.delivered, `${summary.deliveredPct}%`],
    ['Pendientes', summary.pending, '–'],
    ['Fallidos', summary.failed, `${summary.failedPct}%`],
    ['Sin SMS', summary.noSms, `${summary.noSmsPct}%`],
    ['Números inválidos', summary.invalid, `${summary.invalidPct}%`],
    ['Estado desconocido', summary.unknown, '–'],
    [],
    ...(summary.lastCampaignTitle
      ? [
          ['─── ÚLTIMA CAMPAÑA (cruce de entrega) ───'],
          ['Métrica', 'Cantidad', '%'],
          ['Números encontrados en la campaña', summary.campaignFound, '–'],
          ['Entregados por campaña', summary.campaignDelivered, `${summary.campaignDeliveredPct}%`],
          ['Fallidos por campaña', summary.campaignFailed, `${summary.campaignFailedPct}%`],
        ]
      : []),
  ];
  const summarySheet = utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 36 }, { wch: 14 }, { wch: 8 }];

  const detailSheet = utils.json_to_sheet(
    data.rows.map((r) => ({
      'Teléfono': r.phone,
      'Cajera': r.cashierName,
      'Estado SMS (registro)': statusLabel(r.smsStatus),
      'Teléfono válido': phoneValidLabel(r.isPhoneValid),
      'Razón validación': r.phoneValidationReason ?? '–',
      'Estado última campaña': statusLabel(r.campaignStatus),
      'Error campaña': r.campaignErrorMsg ?? '–',
      'ID del mensaje': r.smsMessageId ?? '–',
      'Es nuevo': r.isNewUser ? 'Sí' : 'No',
      'Fecha registro': r.registeredAt ? format(new Date(r.registeredAt), 'yyyy-MM-dd HH:mm') : '–',
      'Campaña cruzada': r.lastCampaignTitle ?? '–',
    }))
  );
  detailSheet['!cols'] = [16, 22, 22, 16, 30, 22, 34, 36, 10, 18, 28].map((wch) => ({ wch }));

  const book = utils.book_new();
  utils.book_append_sheet(book, summarySheet, 'Resumen');
  utils.book_append_sheet(book, detailSheet, 'Detalle');
  writeFile(book, `auditoria-sms_${startDate}_${endDate}.xlsx`);
}
