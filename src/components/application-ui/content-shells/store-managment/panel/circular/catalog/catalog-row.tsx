'use client';

import type { StoreProduct } from '@/services/circular';
import { cloudinaryThumb } from '@/utils/cloudinary';
import { Draggable } from '@hello-pangea/dnd';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  alpha,
  Autocomplete,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Switch,
  TableCell,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { memo } from 'react';
import { StatusPill } from '../../../panel-kit';
import { miniChip, type PatchFn, type PendingPatchFn } from './constants';
import { PriceCell } from './price-cell';
import { ProductCell } from './product-cell';

export type CatalogRowProps = {
  p: StoreProduct;
  index: number;
  generating: boolean;
  dragDisabled: boolean;
  /** Por qué no se puede arrastrar ahora (se lee en el tooltip de la manija). */
  dragHint?: string;
  categoryOptions: string[];
  onActivate: (p: StoreProduct) => void;
  onPatch: PatchFn;
  /** Precio que espera fecha (pending): oferta / regular / ahorro del flyer que viene. */
  onPatchPending: PendingPatchFn;
  onCategory: (id: string, category: string) => void;
  onEdit: (p: StoreProduct) => void;
  onPreviewImage: (p: StoreProduct) => void;
  onDelete: (p: StoreProduct) => void;
};

/** Miniatura clicable (abre la imagen en grande), «Sin foto», o el aviso de que la IA la arma. */
function Thumb({
  p,
  generating,
  onPreview,
}: {
  p: StoreProduct;
  generating: boolean;
  onPreview: () => void;
}) {
  const has = !!p.imageUrl;
  return (
    <Box
      className="catalog-thumb"
      component={has ? 'button' : 'div'}
      type={has ? 'button' : undefined}
      aria-label={has ? `Ver imagen de ${p.name} en grande` : undefined}
      onClick={has ? onPreview : undefined}
      sx={{
        width: 44,
        height: 44,
        borderRadius: '10px',
        flexShrink: 0,
        p: 0,
        border: '1px solid',
        borderColor: 'divider',
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
        fontFamily: 'inherit',
        fontSize: 10.5,
        fontWeight: 700,
        lineHeight: 1.15,
        textAlign: 'center',
        cursor: has ? 'zoom-in' : 'default',
        ...(has || generating
          ? { bgcolor: 'background.default' }
          : {
              bgcolor: (t) => alpha(t.palette.warning.main, 0.14),
              color: 'warning.dark',
              borderColor: 'transparent',
            }),
        '&:hover': has ? { borderColor: 'primary.main' } : undefined,
      }}
    >
      {generating ? (
        <Tooltip title="La IA está armando la foto: el recorte con precio se reemplaza solo">
          <CircularProgress
            size={18}
            thickness={5}
            aria-label="Generando imagen"
          />
        </Tooltip>
      ) : has ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cloudinaryThumb(p.imageUrl as string, 88, 88, 'fit')}
          alt=""
          loading="lazy"
          decoding="async"
          width={44}
          height={44}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      ) : (
        <span>Sin foto</span>
      )}
    </Box>
  );
}

/** Una fila de la lista. memo: al editar un producto sólo se re-renderiza su fila, no las
 *  cientos restantes (cada una tiene un Autocomplete de MUI, que es caro). */
export const CatalogRow = memo(function CatalogRow({
  p,
  index,
  generating,
  dragDisabled,
  dragHint,
  categoryOptions,
  onActivate,
  onPatch,
  onPatchPending,
  onCategory,
  onEdit,
  onPreviewImage,
  onDelete,
}: CatalogRowProps) {
  const saveCategory = (raw: string) => {
    const next = raw.trim().toLowerCase();
    if (next && next !== p.category) onCategory(p._id, next);
  };
  const visible = p.visibleInRcs !== false;
  return (
    <Draggable
      draggableId={p._id}
      index={index}
      isDragDisabled={dragDisabled}
      disableInteractiveElementBlocking
    >
      {(dragProvided, snapshot) => (
        <TableRow
          ref={dragProvided.innerRef}
          {...dragProvided.draggableProps}
          hover
          onMouseEnter={() => onActivate(p)}
          onFocusCapture={() => onActivate(p)}
          sx={{
            // Fila "activa" para Ctrl+V: resaltada por CSS, sin estado (antes cada movimiento
            // del mouse re-renderizaba la tabla entera).
            '&:hover, &:focus-within': {
              boxShadow: (t) => `inset 3px 0 0 ${t.palette.primary.main}`,
            },
            ...(snapshot.isDragging
              ? {
                  display: 'table',
                  tableLayout: 'fixed',
                  bgcolor: 'background.paper',
                  boxShadow: 6,
                }
              : {}),
          }}
        >
          <ProductCell
            p={p}
            onPatch={onPatch}
            // Manija para ordenar + foto: lo primero que se mira al cotejar con el flyer.
            media={
              <Stack
                direction="row"
                alignItems="center"
                gap={0.25}
                sx={{ flexShrink: 0 }}
              >
                <Tooltip
                  title={
                    dragDisabled
                      ? dragHint || 'Guardando orden…'
                      : 'Arrastrar para cambiar el orden en la lista'
                  }
                >
                  <IconButton
                    {...dragProvided.dragHandleProps}
                    size="small"
                    aria-label={`Mover ${p.name}`}
                    sx={{ cursor: snapshot.isDragging ? 'grabbing' : 'grab', p: 0.25 }}
                  >
                    <DragIndicatorRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Thumb
                  p={p}
                  generating={generating}
                  onPreview={() => onPreviewImage(p)}
                />
              </Stack>
            }
            // Todo lo de imagen (subir, pegar, recortar, IA) vive en la ventana de editar.
            action={
              <Tooltip title="Editar producto y foto (subir, pegar, recortar del circular, quitar fondo, crear con IA)">
                <IconButton
                  size="small"
                  aria-label={`Editar ${p.name}`}
                  onClick={() => onEdit(p)}
                >
                  <EditOutlinedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            }
            extra={
              <>
                <Tooltip
                  placement="top"
                  enterDelay={400}
                  title="Categoría de la lista (frutas, carnes…). Elige una o escribe una nueva"
                >
                  <Autocomplete
                    freeSolo
                    size="small"
                    options={categoryOptions}
                    value={p.category || 'other'}
                    onChange={(_, v) => saveCategory(String(v || ''))}
                    sx={{ width: 132 }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        variant="standard"
                        placeholder="categoría"
                        inputProps={{
                          ...params.inputProps,
                          'aria-label': `Categoría de ${p.name}`,
                          style: { fontSize: 12 },
                        }}
                        // Escribir una nueva y salir del campo también la guarda.
                        onBlur={(e) => saveCategory(e.target.value)}
                      />
                    )}
                  />
                </Tooltip>
                <Tooltip
                  enterDelay={400}
                  title={
                    p.onPromotion
                      ? 'Sale marcado como oferta en la lista del cliente. Clic para quitarlo'
                      : '¿Sale marcado como oferta en la lista del cliente? Clic para marcarlo'
                  }
                >
                  <Chip
                    size="small"
                    clickable
                    aria-pressed={!!p.onPromotion}
                    aria-label={`En oferta: ${p.name}`}
                    color={p.onPromotion ? 'success' : 'default'}
                    variant={p.onPromotion ? 'filled' : 'outlined'}
                    label="En oferta"
                    onClick={() => onPatch(p._id, { onPromotion: !p.onPromotion })}
                    sx={miniChip}
                  />
                </Tooltip>
              </>
            }
          />
          <PriceCell
            p={p}
            field="price"
            label="Oferta"
            onPatch={onPatch}
            onPatchPending={onPatchPending}
          />
          <PriceCell
            p={p}
            field="originalPrice"
            label="Regular"
            onPatch={onPatch}
            onPatchPending={onPatchPending}
          />
          <PriceCell
            p={p}
            field="savings"
            label="Ahorro"
            onPatch={onPatch}
            onPatchPending={onPatchPending}
          />
          <TableCell data-label="En la lista">
            <Stack
              direction="row"
              alignItems="center"
              gap={0.5}
            >
              <Tooltip title="Prendido = el cliente lo ve en su lista. Préndelo sólo si revisaste nombre, precio y foto contra el flyer">
                <Stack
                  component="label"
                  direction="row"
                  alignItems="center"
                  gap={0.5}
                  sx={{ cursor: 'pointer', minHeight: 40 }}
                >
                  <Switch
                    size="small"
                    color="success"
                    checked={visible}
                    inputProps={{ 'aria-label': `Visible: ${p.name}` }}
                    onChange={(e) => onPatch(p._id, { visibleInRcs: e.target.checked })}
                  />
                  <Typography
                    component="span"
                    sx={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: visible ? 'text.primary' : 'text.secondary',
                    }}
                  >
                    {visible ? 'Visible' : 'Oculto'}
                  </Typography>
                </Stack>
              </Tooltip>
              {p.pendingReview && (
                <Tooltip title="Quedó marcado para revisar. Compáralo con el flyer y prende el interruptor (o usa «Sincronizar lista» en Más herramientas).">
                  <span>
                    <StatusPill
                      label="Por revisar"
                      tone="warning"
                    />
                  </span>
                </Tooltip>
              )}
              <Tooltip title="Eliminar de la lista">
                <IconButton
                  size="small"
                  aria-label={`Eliminar ${p.name}`}
                  onClick={() => onDelete(p)}
                  sx={{ ml: 'auto' }}
                >
                  <DeleteOutlineRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </TableCell>
        </TableRow>
      )}
    </Draggable>
  );
});
