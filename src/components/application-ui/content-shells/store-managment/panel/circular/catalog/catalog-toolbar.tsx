'use client';

/** Barra de la tabla, como el diseño: Visibles / Ocultos / Todo, buscar, «Más herramientas»
 *  y «Agregar producto». Los filtros que el diseño no trae (vigentes y próximos, sólo lo de
 *  hoy, por revisar, esperan fecha) viven en «Más herramientas». */
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { Box, Button, InputAdornment, TextField } from '@mui/material';
import { FilterPill, kitButton, Segmented } from '../../../panel-kit';
import { MoreMenu, type MoreMenuItem } from '../panelUi';
import type { CatalogShow } from './constants';

const MAIN: ReadonlyArray<{ value: CatalogShow; label: string }> = [
  { value: 'visible', label: 'Visibles' },
  { value: 'hidden', label: 'Ocultos' },
  { value: 'all', label: 'Todo' },
];

/** Filtros fuera del diseño: se eligen en «Más herramientas» y se quitan con un toque. */
const EXTRA: Partial<Record<CatalogShow, { label: string; hint: string }>> = {
  current: {
    label: 'Vigentes y próximos',
    hint: 'Lo de hoy y lo que ya tiene fecha. Lo de flyers vencidos no sale.',
  },
  ruling: {
    label: 'Sólo lo de hoy',
    hint: 'Los productos del flyer o circular que manda hoy.',
  },
  review: {
    label: 'Por revisar',
    hint: 'Los que quedaron marcados para comparar con el flyer.',
  },
  pending: {
    label: 'Esperan fecha',
    hint: 'Productos o precios de un flyer que todavía no empieza.',
  },
};

export function CatalogToolbar({
  search,
  onSearch,
  show,
  onShow,
  onAdd,
  menu,
  reviewCount = 0,
  hasRuling = true,
}: {
  search: string;
  onSearch: (v: string) => void;
  show: CatalogShow;
  onShow: (v: CatalogShow) => void;
  onAdd: () => void;
  /** Herramientas de la lista (sincronizar, IA sobre las fotos, borrar todo…). */
  menu: MoreMenuItem[];
  /** Cuántos quedaron marcados por revisar (con 0 ese filtro no se ofrece). */
  reviewCount?: number;
  /** Sin flyer ni circular vigente no hay «Sólo lo de hoy». */
  hasRuling?: boolean;
}) {
  const extra = EXTRA[show];
  const filters: MoreMenuItem[] = (Object.keys(EXTRA) as CatalogShow[])
    .filter(
      (value) =>
        value !== show &&
        (hasRuling || value !== 'ruling') &&
        // La IA publica sola: «Por revisar» sólo se ofrece si quedó algo marcado.
        (value !== 'review' || reviewCount > 0)
    )
    .map((value) => ({
      label: `Ver: ${EXTRA[value]!.label}${
        value === 'review' && reviewCount ? ` (${reviewCount})` : ''
      }`,
      hint: EXTRA[value]!.hint,
      onClick: () => onShow(value),
    }));

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.25,
        px: 2,
        py: 1.5,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Segmented<CatalogShow>
        ariaLabel="Qué productos ver"
        value={show}
        onChange={onShow}
        options={MAIN}
      />
      {extra && (
        <FilterPill
          active
          label={`${extra.label}${show === 'review' && reviewCount ? ` (${reviewCount})` : ''} · quitar`}
          onClick={() => onShow('visible')}
        />
      )}
      <TextField
        size="small"
        type="search"
        placeholder="Buscar producto…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        inputProps={{ 'aria-label': 'Buscar producto' }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
        sx={{
          flex: '1 1 180px',
          minWidth: 0,
          '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5, minHeight: 40 },
        }}
      />
      <MoreMenu
        label="Más herramientas"
        items={[...menu, ...filters]}
      />
      <Button
        onClick={onAdd}
        sx={kitButton.primary}
      >
        Agregar producto
      </Button>
    </Box>
  );
}
