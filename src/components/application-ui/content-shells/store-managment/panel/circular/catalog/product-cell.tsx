'use client';

/** Celda "Producto": foto + TODO editable en la misma fila (nombre, marca, tamaño, letra chica,
 *  caja, límite, mostrador, departamento, categoría) con un tooltip en cada cosa. Lo que corrige
 *  la encargada lo aprende la IA. Origen y fecha de entrada son informativos. */
import type { StoreProduct } from '@/services/circular';
import { Box, Chip, Stack, TableCell, TextField, Tooltip } from '@mui/material';
import type { ReactNode } from 'react';
import { fmtDate } from '../shared';
import { miniChip, sourceTag, type PatchFn, type Revert } from './constants';

/** Campo de texto que guarda al salir si cambió. `onSave` recibe cómo deshacer lo escrito:
 *  quien guarda lo llama si el servidor rechaza el cambio. */
export function BlurField({
  value,
  placeholder,
  ariaLabel,
  onSave,
  allowEmpty = true,
  bold = false,
  fullWidth = false,
  inputStyle,
  tip,
  width,
}: {
  value: string;
  placeholder?: string;
  ariaLabel: string;
  onSave: (v: string, revert: Revert) => void;
  allowEmpty?: boolean;
  bold?: boolean;
  fullWidth?: boolean;
  /** Estilo del texto (precio grande, tachado…). */
  inputStyle?: React.CSSProperties;
  /** Qué es este campo, para quien nunca usó el panel. */
  tip?: string;
  width?: number;
}) {
  const field = (
    <TextField
      // Si el servidor trae otro valor (relectura, otra persona), el campo lo toma: sin
      // la key se quedaba mostrando lo viejo y parecía que no había guardado.
      key={value}
      size="small"
      variant="standard"
      defaultValue={value}
      placeholder={placeholder}
      fullWidth={bold || fullWidth}
      multiline={bold}
      inputProps={{
        'aria-label': ariaLabel,
        style: { ...(bold ? { fontSize: 14, fontWeight: 700 } : { fontSize: 12 }), ...inputStyle },
      }}
      // Antes era una raya casi invisible y nadie sabía que se podía escribir ahí.
      sx={{
        ...(width ? { width } : {}),
        '& .MuiInputBase-root': {
          px: 0.5,
          mx: -0.5,
          borderRadius: 1,
          transition: 'background-color 120ms ease-out, box-shadow 120ms ease-out',
          '&:hover': { bgcolor: 'action.hover', cursor: 'text' },
          '&.Mui-focused': {
            bgcolor: 'background.paper',
            boxShadow: (t) => `0 0 0 2px ${t.palette.primary.main}`,
          },
          '&::before, &::after': { display: 'none' },
        },
      }}
      onKeyDown={(e) => {
        const el = e.target as HTMLInputElement;
        if (e.key === 'Escape') {
          el.value = value;
          el.blur();
        } else if (e.key === 'Enter' && !(bold && e.shiftKey)) {
          e.preventDefault();
          el.blur();
        }
      }}
      onBlur={(e) => {
        const el = e.target;
        const v = el.value.trim();
        if ((allowEmpty || v) && v !== value)
          onSave(v, () => {
            el.value = value;
          });
        else if (!allowEmpty && !v) el.value = value;
      }}
    />
  );
  return (
    <Tooltip
      placement="top-start"
      enterDelay={400}
      title={`${tip ? `${tip} · ` : ''}Clic para editar · Enter guarda · Esc deshace`}
    >
      {field}
    </Tooltip>
  );
}

/** "12 lb" → { packQty: 12, packUnit: 'lb' }; vacío o 1 = sin caja. */
const parsePack = (v: string) => {
  const m = v.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  const n = m ? Number(m[1]) : 0;
  return m && n > 1 ? { packQty: n, packUnit: m[2].trim() } : { packQty: null, packUnit: '' };
};
const parseLimit = (v: string) => {
  const n = parseInt(v.replace(/\D/g, ''), 10);
  return n > 0 ? n : null;
};

export function ProductCell({
  p,
  onPatch,
  media,
  action,
  extra,
}: {
  p: StoreProduct;
  onPatch: PatchFn;
  /** Lo que va a la izquierda del nombre: manija para ordenar y foto. */
  media?: ReactNode;
  /** Botón al final del renglón del nombre (editar). */
  action?: ReactNode;
  /** Datos de la fila que van junto al departamento: categoría, «En oferta». */
  extra?: ReactNode;
}) {
  const source = p.source ? sourceTag(p.source) : null;
  return (
    <TableCell
      component="th"
      scope="row"
    >
      <Stack
        direction="row"
        alignItems="flex-start"
        gap={1.25}
      >
        {media}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* Todo editable: la encargada corrige lo que la IA leyó mal */}
          <Stack
            direction="row"
            alignItems="flex-start"
            gap={0.5}
          >
            <BlurField
              bold
              value={p.name}
              ariaLabel="Nombre del producto"
              allowEmpty={false}
              onSave={(name, revert) => onPatch(p._id, { name }, revert)}
            />
            {action}
          </Stack>
          {/* Marca y tamaño: la IA los lee mal seguido. */}
          <Stack
            direction="row"
            gap={1}
            sx={{ mt: 0.25 }}
          >
            <BlurField
              value={p.brand ?? ''}
              placeholder="marca"
              ariaLabel="Marca"
              width={96}
              tip="Marca tal como sale en el flyer (Goya, Mazola…)"
              onSave={(brand, revert) => onPatch(p._id, { brand }, revert)}
            />
            <BlurField
              value={p.size ?? ''}
              placeholder={p.unit ? `por ${p.unit}` : 'tamaño'}
              ariaLabel="Tamaño"
              width={88}
              tip="Tamaño o peso del paquete (16 oz, 1 gal, 5 lb)"
              onSave={(size, revert) => onPatch(p._id, { size }, revert)}
            />
          </Stack>
          {/* Letra chica del flyer, editable: lo que el cliente reclama en la caja si no sale
              en su lista ("15 lb box only", "at the counter", "limit 1"). */}
          <Stack
            direction="row"
            gap={1}
            flexWrap="wrap"
            alignItems="center"
            sx={{ mt: 0.25 }}
          >
            <BlurField
              value={p.offerCondition ?? ''}
              placeholder="letra chica"
              ariaLabel="Letra chica"
              width={104}
              tip='Condición de la oferta que imprime el flyer: "2 for $5", "with $20 purchase", "limit 1"'
              onSave={(offerCondition, revert) => onPatch(p._id, { offerCondition }, revert)}
            />
            <BlurField
              value={p.packQty && p.packQty > 1 ? `${p.packQty} ${p.packUnit || ''}`.trim() : ''}
              placeholder="caja"
              ariaLabel="Sólo por caja"
              width={72}
              tip='Sólo se vende por caja: escribe cuánto trae ("15 lb", "12 un"). Vacío = suelto'
              onSave={(v, revert) => onPatch(p._id, parsePack(v), revert)}
            />
            <BlurField
              value={p.maxPerCustomer ? String(p.maxPerCustomer) : ''}
              placeholder="límite"
              ariaLabel="Máximo por cliente"
              width={56}
              tip="Máximo por cliente (limit). Vacío = sin límite"
              onSave={(v, revert) => onPatch(p._id, { maxPerCustomer: parseLimit(v) }, revert)}
            />
            <Tooltip
              enterDelay={400}
              title={
                p.counterOnly
                  ? 'Se pide en el mostrador (deli, carnicería). Clic para quitarlo'
                  : '¿Sólo en el mostrador (deli, carnicería)? Clic para marcarlo'
              }
            >
              <Chip
                size="small"
                clickable
                aria-pressed={!!p.counterOnly}
                color={p.counterOnly ? 'warning' : 'default'}
                variant={p.counterOnly ? 'filled' : 'outlined'}
                label="Mostrador"
                onClick={() => onPatch(p._id, { counterOnly: !p.counterOnly })}
                sx={miniChip}
              />
            </Tooltip>
          </Stack>
          <Stack
            direction="row"
            gap={0.75}
            flexWrap="wrap"
            alignItems="center"
            sx={{ mt: 0.25 }}
          >
            {/* Departamento con las palabras de la tienda. */}
            <BlurField
              value={p.department ?? ''}
              placeholder="departamento"
              ariaLabel="Departamento"
              width={110}
              tip="Sección del flyer con las palabras de la tienda (Meat, Produce, Deli…)"
              onSave={(department, revert) => onPatch(p._id, { department }, revert)}
            />
            {extra}
            {/* De dónde salió: flyer de campaña / circular / a mano. */}
            {source && (
              <Tooltip title="De dónde salió: flyer de campaña, circular semanal o agregado a mano">
                <Chip
                  size="small"
                  variant="outlined"
                  color={source.color}
                  label={source.label}
                  sx={miniChip}
                />
              </Tooltip>
            )}
            {/* Producto de un flyer que todavía no arranca: rige desde esa fecha. */}
            {p.effectiveFrom && (
              <Tooltip
                title={`Todavía no rige: sale solo en su fecha${
                  p.effectiveCircularTitle ? ` (${p.effectiveCircularTitle})` : ''
                }`}
              >
                <Chip
                  size="small"
                  color="info"
                  variant="outlined"
                  label={
                    p.effectiveKind === 'price'
                      ? `${p.effectivePrice || 'Nuevo precio'} desde el ${fmtDate(p.effectiveFrom)}`
                      : `Sale el ${fmtDate(p.effectiveFrom)}`
                  }
                  sx={miniChip}
                />
              </Tooltip>
            )}
          </Stack>
        </Box>
      </Stack>
    </TableCell>
  );
}
