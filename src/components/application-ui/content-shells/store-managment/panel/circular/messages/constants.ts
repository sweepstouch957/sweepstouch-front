import type { Circular } from '@/services/circular';

export type SourceKind = 'Flyer' | 'Circular';
export type MessageSource = { c: Circular; kind: SourceKind };

/** Sólo se marcan los que mandan hoy o van a mandar; el resto va sin píldora. */
export const SOURCE_STATUS: Record<string, { label: string; tone: 'success' | 'info' }> = {
  active: { label: 'Manda hoy', tone: 'success' },
  scheduled: { label: 'Agendado', tone: 'info' },
};
