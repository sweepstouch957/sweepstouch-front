/**
 * Las 5 pestañas del diseño (Hoy · Próximo · Subir · Clientes · Ajustes) y las vistas que
 * vive cada una por dentro.
 *
 * `PanelTab` es la VISTA: es lo que viaja en la URL (?tab=) y lo que usan los "ir a" de las
 * secciones. Sus ids son los históricos, así los links guardados siguen abriendo lo mismo:
 * `?tab=agents` abre Ajustes con «Avanzado · agentes de IA» desplegado, `?tab=purchases`
 * abre Clientes con las compras a la vista.
 */
export type PanelTab =
  | 'products'
  | 'upcoming'
  | 'circular'
  | 'lists'
  | 'purchases'
  | 'messages'
  | 'config'
  | 'agents'
  | 'postcard';

/** La pestaña que se ve arriba. */
export type PanelSection = 'hoy' | 'proximo' | 'subir' | 'clientes' | 'ajustes';

export const PANEL_SECTIONS: ReadonlyArray<{
  id: PanelSection;
  label: string;
  /** Vista con la que abre la pestaña. */
  home: PanelTab;
  /** Vistas que se abren dentro de la pestaña (bloques plegados). */
  views: readonly PanelTab[];
}> = [
  // Hoy primero: es donde se trabaja a diario (revisar y corregir la lista).
  { id: 'hoy', label: 'Hoy', home: 'products', views: ['products'] },
  { id: 'proximo', label: 'Próximo', home: 'upcoming', views: ['upcoming'] },
  { id: 'subir', label: 'Subir', home: 'circular', views: ['circular'] },
  { id: 'clientes', label: 'Clientes', home: 'lists', views: ['lists', 'purchases', 'messages'] },
  { id: 'ajustes', label: 'Ajustes', home: 'config', views: ['config', 'agents', 'postcard'] },
];

export const DEFAULT_TAB: PanelTab = 'products';

export const sectionOf = (tab: PanelTab): PanelSection =>
  (PANEL_SECTIONS.find((s) => s.views.includes(tab)) ?? PANEL_SECTIONS[0]).id;

export const homeOf = (section: PanelSection): PanelTab =>
  (PANEL_SECTIONS.find((s) => s.id === section) ?? PANEL_SECTIONS[0]).home;

/**
 * Lee la pestaña de la URL sin confiar en lo que venga. Acepta la vista (`agents`) y también
 * el nombre de la pestaña (`ajustes`); cualquier otra cosa es `null`.
 */
export function parsePanelTab(raw: unknown): PanelTab | null {
  const section = PANEL_SECTIONS.find((s) => s.id === raw);
  if (section) return section.home;
  const view = PANEL_SECTIONS.flatMap((s) => s.views).find((v) => v === raw);
  return view ?? null;
}
