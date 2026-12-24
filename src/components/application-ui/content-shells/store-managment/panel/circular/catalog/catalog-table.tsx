'use client';

/** Tabla de la lista con arrastre para ordenar: Producto | Oferta | Regular | Ahorro | En la
 *  lista. En contenedores angostos cada fila pasa a ser una tarjeta (rótulo arriba de cada
 *  dato); en tablet van 2 tarjetas por fila. */
import type { StoreProduct } from '@/services/circular';
import { DragDropContext, Droppable, type DropResult } from '@hello-pangea/dnd';
import {
  Box,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material';
import { EmptyBlock } from '../../../panel-kit';
import { isGeneratingImage } from '../domain/catalog';
import { CatalogRow, type CatalogRowProps } from './catalog-row';
import { DRAG_INSTRUCTIONS } from './constants';
import { useWidthBucket } from './use-width-bucket';

type RowHandlers = Pick<
  CatalogRowProps,
  | 'categoryOptions'
  | 'dragHint'
  | 'onActivate'
  | 'onPatch'
  | 'onPatchPending'
  | 'onCategory'
  | 'onEdit'
  | 'onPreviewImage'
  | 'onDelete'
>;

const COLUMNS: { label: string; width: string; right?: boolean }[] = [
  { label: 'Producto', width: '40%' },
  { label: 'Oferta', width: '14%', right: true },
  { label: 'Regular', width: '14%', right: true },
  { label: 'Ahorro', width: '12%', right: true },
  { label: 'En la lista', width: '20%' },
];

/** Columnas 2 a 4: los tres precios (oferta, regular, ahorro). */
const PRICE_COLUMNS = ':nth-child(n+2):nth-child(-n+4)';

function tableSx(width: number): SxProps<Theme> {
  return {
    width: '100%',
    tableLayout: 'fixed',
    '& .MuiTableCell-root': {
      whiteSpace: 'normal',
      overflowWrap: 'anywhere',
      verticalAlign: 'middle',
      px: 2,
      py: 1.25,
      fontSize: 13.5,
      fontWeight: 400,
      borderBottom: '1px solid',
      borderColor: 'divider',
    },
    '& tbody tr:last-child > *': { borderBottom: 0 },
    '& .MuiInputBase-root': { minWidth: 0, lineHeight: 1.5, fontSize: 13.5 },
    '& textarea': { overflowWrap: 'anywhere' },
    // Los precios: la oferta manda, el regular va apagado y el ahorro en verde.
    '& tbody tr > :nth-child(2) input': { fontWeight: 700 },
    '& tbody tr > :nth-child(3) input': { color: 'text.secondary' },
    '& tbody tr > :nth-child(4) input': { fontWeight: 600, color: 'success.dark' },
    [`& tbody tr > ${PRICE_COLUMNS}`]: { fontVariantNumeric: 'tabular-nums' },
    // Anchos sólo en modo tabla: en modo grilla ganaban (más específicos) al width:auto
    // y dejaban cada celda al 12% de su columna → texto en vertical en tablet/mobile.
    ...(width > 900
      ? {
          '& thead th': {
            position: 'sticky',
            top: 0,
            zIndex: 3,
            py: 1,
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            color: 'text.secondary',
            // Opaco: es fijo y las filas pasan por debajo.
            bgcolor: 'background.default',
          },
          ...Object.fromEntries(
            COLUMNS.map((c, i) => [`& tr > :nth-child(${i + 1})`, { width: c.width }])
          ),
          // Cifras a la derecha, cabecera incluida.
          [`& tr > ${PRICE_COLUMNS}, & tr > ${PRICE_COLUMNS} input`]: { textAlign: 'right' },
        }
      : {
          '& thead': { display: 'none' },
          '&': { display: 'block' },
          // Tablet (701–900): 2 productos por fila. Mobile / tablet chica: 1.
          '& tbody':
            width === 900
              ? {
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 1.5,
                  p: 1.5,
                }
              : { display: 'block' },
          '& tbody tr:has(td[colspan])': { gridColumn: '1 / -1' },
          // Cada producto = tarjeta: foto + nombre arriba, los tres precios en una fila y el
          // interruptor abajo.
          '& tbody tr:not([data-rfd-placeholder-context-id])': {
            display: 'grid',
            columnGap: 1,
            rowGap: 0.5,
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gridTemplateAreas: '"prod prod prod" "of reg sav" "vis vis vis"',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '14px',
            bgcolor: 'background.paper',
            p: 1,
            ...(width === 900 ? {} : { mx: 1, my: 1 }),
          },
          '& tbody tr > *': {
            display: 'block',
            width: 'auto',
            minWidth: 0,
            px: 0.5,
            py: 0.5,
            borderBottom: 0,
          },
          ...Object.fromEntries(
            ['prod', 'of', 'reg', 'sav', 'vis'].map((area, i) => [
              `& tbody tr > :nth-child(${i + 1}):not([colspan])`,
              { gridArea: area },
            ])
          ),
          // Los tres precios como fichas.
          [`& tbody tr > ${PRICE_COLUMNS}:not([colspan])`]: {
            bgcolor: 'action.hover',
            borderRadius: '10px',
            px: 1,
          },
          '& tbody tr > :nth-child(2) input': { fontWeight: 700, fontSize: 15 },
          // En 2 por fila el arrastre (lista vertical) no funciona: se ordena en pantalla grande.
          ...(width === 900 ? { '& [aria-label^="Mover "]': { display: 'none' } } : {}),
          '& tbody td[data-label]::before': {
            content: 'attr(data-label)',
            display: 'block',
            mb: 0.25,
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: 'text.secondary',
          },
          '& tbody td[colspan]': { gridColumn: '1 / -1' },
        }),
  };
}

export function CatalogTable({
  storeSlug,
  items,
  cleaning,
  dragDisabled,
  onDragEnd,
  empty,
  page,
  pages,
  total,
  fetching,
  onPage,
  ...handlers
}: RowHandlers & {
  storeSlug: string;
  items: StoreProduct[];
  /** Limpieza de imágenes en curso: las filas con recorte crudo muestran "Generando…". */
  cleaning: boolean;
  dragDisabled: boolean;
  onDragEnd: (r: DropResult) => void;
  /** Qué decir cuando la página viene vacía (sin productos o sin coincidencias). */
  empty: { title: string; hint: string };
  page: number;
  pages: number;
  total: number;
  fetching: boolean;
  onPage: (page: number) => void;
}) {
  const { ref, width } = useWidthBucket<HTMLDivElement>();
  return (
    <Box
      ref={ref}
      sx={{
        minWidth: 0,
        width: '100%',
        // Modo tabla: los productos se deslizan dentro de este marco y los títulos de las
        // columnas quedan fijos arriba (quien edita siempre sabe qué columna toca).
        // El hueco de la barra se reserva siempre: si apareciera sólo en modo tabla, el ancho
        // medido saltaría entre tabla y tarjetas.
        overflowY: 'auto',
        scrollbarGutter: 'stable',
        ...(width > 900 ? { maxHeight: 'calc(100vh - 96px)' } : {}),
      }}
    >
      <DragDropContext
        onDragEnd={onDragEnd}
        dragHandleUsageInstructions={DRAG_INSTRUCTIONS}
      >
        <Table
          size="small"
          sx={tableSx(width)}
        >
          <TableHead>
            <TableRow>
              {COLUMNS.map((c) => (
                <TableCell
                  key={c.label}
                  scope="col"
                >
                  {c.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <Droppable droppableId={`catalog-${storeSlug}`}>
            {(dropProvided) => (
              <TableBody
                ref={dropProvided.innerRef}
                {...dropProvided.droppableProps}
              >
                {items.map((p, index) => (
                  <CatalogRow
                    key={p._id}
                    p={p}
                    index={index}
                    generating={isGeneratingImage(p, cleaning)}
                    dragDisabled={dragDisabled || width === 900}
                    {...handlers}
                  />
                ))}
                {dropProvided.placeholder}
                {!items.length && (
                  <TableRow>
                    <TableCell
                      colSpan={COLUMNS.length}
                      sx={{ p: 0, borderBottom: 0 }}
                    >
                      <EmptyBlock
                        title={empty.title}
                        hint={empty.hint}
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            )}
          </Droppable>
        </Table>
      </DragDropContext>
      {pages > 1 && (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={2}
          flexWrap="wrap"
          sx={{ px: 2.25, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}
        >
          <Typography
            sx={{ fontSize: 12.5, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}
          >
            {total} productos · página {page} de {pages}
            {fetching ? ' · cargando…' : ''}
          </Typography>
          <Pagination
            count={pages}
            page={page}
            onChange={(_e, p) => onPage(p)}
            size="small"
            siblingCount={1}
          />
        </Stack>
      )}
    </Box>
  );
}
