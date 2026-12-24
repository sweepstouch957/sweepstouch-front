'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { EmptyBlock, kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignProduct, CampaignRequest } from '@/services/campaign-request.service';
import { Box, Button, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { Controller, useForm, useWatch, type Control, type UseFormSetValue } from 'react-hook-form';
import { editableFields, type RequestEdit } from './constants';
import DialogFrame from './dialog-frame';
import ProductSearchDialog from './product-search-dialog';
import ProductTile, { productGridSx } from './product-tile';

type FormValues = Partial<RequestEdit>;

type TextFieldName = 'title' | 'startDate' | 'endDate' | 'specialNotes';

/**
 * Un campo de texto del pedido. Va con Controller (y no con `register`) a propósito:
 * así lo que no se toca conserva el valor original, incluso si no existía, y al
 * guardar no se manda un texto vacío donde antes no había nada.
 */
function TextInput({
  control,
  name,
  label,
  type,
  multiline,
}: {
  control: Control<FormValues>;
  name: TextFieldName;
  label: string;
  type?: 'date';
  multiline?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <TextField
          label={label}
          type={type}
          multiline={multiline}
          minRows={multiline ? 2 : undefined}
          fullWidth
          InputLabelProps={{ shrink: true }}
          name={field.name}
          inputRef={field.ref}
          value={field.value || ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  );
}

/** Los productos del pedido, con «Quitar» en cada uno y el botón para sumar más. */
function ProductsEditor({
  control,
  setValue,
}: {
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
}) {
  const products = useWatch({ control, name: 'products' }) || [];
  const [adding, setAdding] = useState(false);

  const save = (next: CampaignProduct[]) => setValue('products', next, { shouldDirty: true });

  return (
    <Box>
      <Box sx={{ mb: 1.25, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Typography
          component="h3"
          sx={{ m: 0, mr: 'auto', fontSize: 13.5, fontWeight: 700 }}
        >
          Productos ({products.length})
        </Typography>
        <Button
          onClick={() => setAdding(true)}
          sx={kitButton.outline}
        >
          Agregar productos
        </Button>
      </Box>

      {products.length === 0 ? (
        <EmptyBlock
          title="El pedido no tiene productos"
          hint="Usa «Agregar productos» para buscarlos en el catálogo."
        />
      ) : (
        <Box sx={productGridSx}>
          {products.map((product, index) => (
            <ProductTile
              key={`${product.name}-${index}`}
              product={product}
              action={
                <Button
                  color="error"
                  aria-label={`Quitar ${product.name}`}
                  onClick={() => save(products.filter((_, i) => i !== index))}
                  sx={rowActionSx}
                >
                  Quitar
                </Button>
              }
            />
          ))}
        </Box>
      )}

      {adding && (
        <ProductSearchDialog
          existingNames={products.map((product) => product.name)}
          onAdd={(added) => save([...products, ...added])}
          onClose={() => setAdding(false)}
        />
      )}
    </Box>
  );
}

type Props = {
  request: CampaignRequest;
  /** Se está guardando: los botones se apagan y el diálogo no se puede cerrar. */
  saving: boolean;
  onSubmit: (values: FormValues) => void;
  onClose: () => void;
};

/** Corregir el pedido: nombre, fechas, notas y productos. Nada se guarda hasta confirmar. */
export default function EditRequestDialog({ request, saving, onSubmit, onClose }: Props) {
  const { control, handleSubmit, setValue } = useForm<FormValues>({
    defaultValues: editableFields(request),
  });

  return (
    <DialogFrame
      title="Editar pedido"
      hint="Corrige lo que la tienda pidió. Los cambios se guardan al tocar «Guardar cambios»."
      maxWidth="md"
      busy={saving}
      onClose={onClose}
      onSubmit={handleSubmit(onSubmit)}
      actions={
        <>
          <Button
            onClick={onClose}
            disabled={saving}
            sx={kitButton.outline}
          >
            No guardar
          </Button>
          <Button
            type="submit"
            disabled={saving}
            sx={kitButton.primary}
          >
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </>
      }
    >
      <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextInput
          control={control}
          name="title"
          label="Nombre de la campaña"
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ flex: '1 1 180px' }}>
            <TextInput
              control={control}
              name="startDate"
              label="Empieza"
              type="date"
            />
          </Box>
          <Box sx={{ flex: '1 1 180px' }}>
            <TextInput
              control={control}
              name="endDate"
              label="Termina"
              type="date"
            />
          </Box>
        </Box>
        <TextInput
          control={control}
          name="specialNotes"
          label="Notas de la tienda"
          multiline
        />
        <ProductsEditor
          control={control}
          setValue={setValue}
        />
      </Box>
    </DialogFrame>
  );
}
