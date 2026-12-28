'use client';

/**
 * Cabecera del panel, igual en las cinco pestañas: las dos acciones de la sección («Cómo se
 * hace» y «Ver como cliente»), la tarjeta «Lo que ve el cliente hoy» y las pestañas.
 * Título, descripción y márgenes los pone el marco de la sección.
 */
import { Box } from '@mui/material';
import { memo, useMemo } from 'react';
import { Segmented } from '../../../panel-kit';
import { SectionActions as HeaderActions } from '../../../SectionFrame';
import TutorialButton from '../help/TutorialButton';
import ListStatusCard from '../list-status';
import PreRcsPreviewButton from '../preview';
import { homeOf, PANEL_SECTIONS, sectionOf, type PanelSection, type PanelTab } from './tabs';

type Props = {
  storeId: string;
  storeSlug: string;
  storeName?: string;
  listsEnabled?: boolean;
  /** Store.flyerOnly: los productos salen sólo de flyers. */
  flyerOnly?: boolean;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  /** Cuántos productos esperan su fecha: va junto a «Próximo». */
  upcomingCount?: number;
};

function PanelHeader({
  storeId,
  storeSlug,
  storeName,
  listsEnabled,
  flyerOnly,
  tab,
  onTab,
  upcomingCount = 0,
}: Props) {
  const options = useMemo(
    () =>
      PANEL_SECTIONS.map((s) => ({
        value: s.id,
        label: s.id === 'proximo' && upcomingCount > 0 ? `${s.label} · ${upcomingCount}` : s.label,
      })),
    [upcomingCount]
  );

  return (
    <>
      <HeaderActions>
        {/* Guías paso a paso de la pestaña abierta. */}
        <TutorialButton tab={tab} />
        {/* La lista tal cual la recibe el cliente. */}
        <PreRcsPreviewButton
          storeId={storeId}
          storeSlug={storeSlug}
        />
      </HeaderActions>

      <ListStatusCard
        storeId={storeId}
        storeSlug={storeSlug}
        storeName={storeName}
        listsEnabled={listsEnabled}
        flyerOnly={flyerOnly}
        onTab={onTab}
      />

      {/* En su caja: dentro de una columna la píldora se estiraría a todo el ancho. */}
      <Box>
        <Segmented<PanelSection>
          ariaLabel="Partes de circular y listas"
          value={sectionOf(tab)}
          onChange={(section) => onTab(homeOf(section))}
          options={options}
        />
      </Box>
    </>
  );
}

export default memo(PanelHeader);
