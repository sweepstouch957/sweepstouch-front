'use client';

/**
 * Lista del postcard: filas editables (producto, precios, unidad). El formulario es dueño de
 * su estado (react-hook-form): el contenedor sólo le da la lista guardada y recibe la nueva.
 */
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import type { StoreProduct } from '@/services/circular';
import type { PostcardItem } from '@/services/postcard.service';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import {
  Autocomplete,
  Box,
  Button,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo } from 'react';
import { kitButton } from '../../../panel-kit';
import {
  useFieldArray,
  useForm,
  useFormState,
  type Control,
  type UseFormRegister,
} from 'react-hook-form';

type Values = { items: PostcardItem[] };

/** Lo que el catálogo le pasa a una fila nueva. */
const fromCatalog = (p: StoreProduct): PostcardItem => ({
  name: p.name,
  price: p.price || '',
  originalPrice: p.originalPrice || '',
  unit: p.unit,
  imageUrl: p.imageUrl,
  category: p.category,
});

// El servidor descarta en silencio la fila sin nombre o sin precio: se avisa antes de guardar.
const filled = (label: string) => (v?: string) => !!v?.trim() || `Falta ${label}`;

/** Una fila. Lee sus errores acá: escribir en una no repinta las demás. */
function ItemRow({
  index,
  imageUrl,
  control,
  register,
  onRemove,
}: {
  index: number;
  imageUrl?: string;
  control: Control<Values>;
  register: UseFormRegister<Values>;
  onRemove: (index: number) => void;
}) {
  const { errors } = useFormState({
    control,
    name: [`items.${index}.name`, `items.${index}.price`],
  });
  const rowErrors = errors.items?.[index];
  const { ref: nameRef, ...name } = register(`items.${index}.name`, {
    validate: filled('el nombre'),
  });
  const { ref: priceRef, ...price } = register(`items.${index}.price`, {
    validate: filled('el precio'),
  });
  const { ref: regularRef, ...regular } = register(`items.${index}.originalPrice`);
  const { ref: unitRef, ...unit } = register(`items.${index}.unit`);
  return (
    <Stack
      direction="row"
      gap={1}
      alignItems="flex-start"
    >
      <Box sx={{ width: 48, height: 48, flexShrink: 0 }}>
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            width={48}
            height={48}
            style={{ objectFit: 'contain' }}
          />
        )}
      </Box>
      <TextField
        {...name}
        inputRef={nameRef}
        size="small"
        label="Producto"
        error={!!rowErrors?.name}
        helperText={rowErrors?.name?.message}
        sx={{ flex: 2 }}
      />
      <TextField
        {...price}
        inputRef={priceRef}
        size="small"
        label="Precio en la postal"
        error={!!rowErrors?.price}
        helperText={rowErrors?.price?.message}
        sx={{ flex: 1 }}
      />
      <TextField
        {...regular}
        inputRef={regularRef}
        size="small"
        label="Precio normal"
        sx={{ flex: 1 }}
      />
      <TextField
        {...unit}
        inputRef={unitRef}
        size="small"
        label="Unidad"
        sx={{ width: 90 }}
      />
      <IconButton
        aria-label="Quitar"
        onClick={() => onRemove(index)}
      >
        <DeleteOutlineRoundedIcon />
      </IconButton>
    </Stack>
  );
}

/** Guardar: sólo se prende con cambios, y avisa mientras los hay sin guardar. */
function SubmitBar({ control, saving }: { control: Control<Values>; saving: boolean }) {
  const { isDirty } = useFormState({ control });
  useUnsavedChanges(isDirty);
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{ mt: 2 }}
    >
      <Button
        type="submit"
        disabled={saving || !isDirty}
        sx={kitButton.primary}
      >
        {saving ? 'Guardando…' : 'Guardar postal'}
      </Button>
      {isDirty && !saving && (
        <Typography
          variant="body2"
          color="warning.main"
        >
          Hay cambios sin guardar
        </Typography>
      )}
    </Stack>
  );
}

export default function PostcardForm({
  items,
  options,
  searching,
  saving,
  onSearch,
  onSave,
}: {
  /** La lista guardada: cuando el servidor trae otra (al guardar), el form se queda con ésa. */
  items: PostcardItem[];
  /** Productos del catálogo que coinciden con la búsqueda. */
  options: StoreProduct[];
  searching: boolean;
  saving: boolean;
  onSearch: (text: string) => void;
  onSave: (items: PostcardItem[]) => void;
}) {
  // `values` sigue al servidor: al guardar llega la lista nueva y el form queda sin cambios.
  const values = useMemo(() => ({ items }), [items]);
  const { control, register, handleSubmit } = useForm<Values>({ values });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((v) => onSave(v.items))}
    >
      <Autocomplete
        options={options}
        loading={searching}
        getOptionLabel={(p) => `${p.name} — ${p.price || ''}`}
        filterOptions={(x) => x}
        onInputChange={(_, v) => onSearch(v)}
        onChange={(_, p) => p && append(fromCatalog(p))}
        value={null}
        blurOnSelect
        renderInput={(params) => (
          <TextField
            {...params}
            label="Agregar producto del catálogo"
            placeholder="Busca por nombre…"
          />
        )}
      />
      <Button
        sx={{ mt: 1 }}
        onClick={() => append({ name: '', price: '' })}
      >
        + Producto a mano
      </Button>

      <Stack
        gap={1.5}
        sx={{ mt: 2 }}
      >
        {fields.map((it, i) => (
          <ItemRow
            key={it.id}
            index={i}
            imageUrl={it.imageUrl}
            control={control}
            register={register}
            onRemove={remove}
          />
        ))}
        {fields.length === 0 && (
          <Typography color="text.secondary">
            Sin productos: el cliente que escanee el QR no verá ofertas.
          </Typography>
        )}
      </Stack>

      <SubmitBar
        control={control}
        saving={saving}
      />
    </Box>
  );
}
