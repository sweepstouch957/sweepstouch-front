import type { ReactElement } from 'react';
import { CheckCircle, ErrorOutline, HelpOutline, PhoneDisabled, SmsFailed, SmsOutlined } from '@mui/icons-material';
import { SMS_STATUS_LABEL } from '@/components/application-ui/tables/cashiers/cashier-helpers';
import type { SmsAuditRow } from '@/services/cashier.service';

type ChipColor = 'success' | 'error' | 'warning' | 'default' | 'info';

const icon = { sx: { fontSize: 14 } } as const;

/** Color e ícono de cada estado de SMS (registro y cruce con campaña). El texto sale de SMS_STATUS_LABEL. */
export const SMS_STATUS: Record<string, { label: string; color: ChipColor; icon: ReactElement }> = {
  delivered: { label: SMS_STATUS_LABEL.delivered, color: 'success', icon: <CheckCircle {...icon} /> },
  pending: { label: SMS_STATUS_LABEL.pending, color: 'warning', icon: <SmsOutlined {...icon} /> },
  failed: { label: SMS_STATUS_LABEL.failed, color: 'error', icon: <SmsFailed {...icon} /> },
  undelivered: { label: SMS_STATUS_LABEL.undelivered, color: 'error', icon: <SmsFailed {...icon} /> },
  no_sms: { label: SMS_STATUS_LABEL.no_sms, color: 'default', icon: <PhoneDisabled {...icon} /> },
  sent: { label: SMS_STATUS_LABEL.sent, color: 'info', icon: <SmsOutlined {...icon} /> },
  unknown: { label: SMS_STATUS_LABEL.unknown, color: 'default', icon: <HelpOutline {...icon} /> },
};

export type SmsFilter = 'all' | SmsAuditRow['smsStatus'] | 'invalid';

/** Un filtro por cada estado y tarjeta del resumen, incluidos «No entregado» e «Inválidos». */
export const SMS_FILTERS: { value: SmsFilter; label: string; color: ChipColor | 'primary'; icon?: ReactElement }[] = [
  { value: 'all', label: 'Todos', color: 'primary' },
  ...(['delivered', 'pending', 'failed', 'undelivered', 'no_sms'] as const).map((value) => ({
    value,
    ...SMS_STATUS[value],
  })),
  { value: 'invalid', label: 'Inválidos', color: 'error', icon: <ErrorOutline {...icon} /> },
];

export const matchesSmsFilter = (row: SmsAuditRow, filter: SmsFilter): boolean => {
  if (filter === 'all') return true;
  if (filter === 'invalid') return row.isPhoneValid === false;
  return row.smsStatus === filter;
};
