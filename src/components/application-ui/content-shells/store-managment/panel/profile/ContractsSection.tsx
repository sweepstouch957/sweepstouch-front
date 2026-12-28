'use client';

import Delete from '@mui/icons-material/Delete';
import PictureAsPdf from '@mui/icons-material/PictureAsPdf';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import React, { useEffect, useRef } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { SECTION_TITLE } from './constants';
import { calendarDateLabel, momentLabel, toInputDate } from './dates';
import { CardActions, type SectionProps } from './form-fields';
import { cardButton, InfoRow, ProfileCard, Rows } from './profile-card';
import type { ProfileFormValues } from './profile-form';
import { useUploadContract, type ContractItem } from './use-profile-uploads';

/** Botón que abre el selector de archivos: sólo PDF. */
function PdfPicker({
  label,
  uploading,
  disabled,
  onPick,
}: {
  label: string;
  uploading: boolean;
  disabled?: boolean;
  onPick: (file: File) => void;
}) {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Se limpia para que volver a elegir el mismo PDF dispare el cambio otra vez.
    event.target.value = '';
    if (file) onPick(file);
  };

  return (
    <Button
      component="label"
      disabled={disabled || uploading}
      startIcon={
        uploading ? (
          <CircularProgress
            size={13}
            color="inherit"
          />
        ) : undefined
      }
      sx={cardButton.outline}
    >
      {uploading ? 'Subiendo…' : label}
      <input
        type="file"
        accept="application/pdf"
        aria-label="Seleccionar contrato en formato PDF"
        hidden
        onChange={handleChange}
      />
    </Button>
  );
}

/** Fila de contrato: el PDF, sus fechas y, si se pasan, los controles de edición. */
function ContractRow({
  contract,
  caption,
  children,
  onRemove,
}: {
  contract: ContractItem;
  caption: string;
  /** Controles de edición bajo el nombre (la fecha de firma). */
  children?: React.ReactNode;
  onRemove?: () => void;
}) {
  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      spacing={1.25}
      sx={{ px: 2.25, py: 1.25 }}
    >
      <PictureAsPdf sx={{ color: 'text.secondary', fontSize: 19, mt: 0.25, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          title={contract.fileName}
          sx={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}
        >
          {contract.fileName}
        </Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.4 }}>
          {caption}
        </Typography>
        {children}
      </Box>
      <Stack
        direction="row"
        spacing={0.5}
        flexShrink={0}
      >
        <Button
          size="small"
          href={contract.fileUrl}
          target="_blank"
          rel="noreferrer"
          sx={{ textTransform: 'none', fontSize: 13, fontWeight: 600, minWidth: 0 }}
        >
          Ver PDF
        </Button>
        {onRemove && (
          <Tooltip title="Eliminar contrato">
            <IconButton
              size="small"
              aria-label={`Eliminar contrato ${contract.fileName}`}
              onClick={onRemove}
              sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
            >
              <Delete sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Stack>
  );
}

function ContractsEditor({
  uploading,
  onPick,
}: {
  uploading: boolean;
  onPick: (file: File) => void;
}) {
  const { control } = useFormContext<ProfileFormValues>();
  const { fields, remove } = useFieldArray({ control, name: 'contracts' });

  return (
    <Rows>
      {fields.length === 0 && (
        <InfoRow
          label="Contrato"
          empty={uploading ? 'Subiendo el PDF…' : 'Sin contratos subidos'}
        />
      )}
      {fields.map((contract, index) => (
        <ContractRow
          key={contract.id}
          contract={contract}
          caption={`Subido ${momentLabel(contract.uploadedAt)}`}
          onRemove={() => remove(index)}
        >
          <Controller
            name={`contracts.${index}.signedAt`}
            control={control}
            render={({ field }) => (
              <TextField
                type="date"
                size="small"
                label="Fecha de firma"
                name={field.name}
                inputRef={field.ref}
                value={toInputDate(field.value)}
                onChange={(event) => field.onChange(event.target.value || null)}
                onBlur={field.onBlur}
                InputLabelProps={{ shrink: true }}
                inputProps={{ 'aria-label': `Fecha de firma de ${contract.fileName}` }}
                sx={{ display: 'flex', mt: 1.25, width: 176, '& input': { fontSize: 13 } }}
              />
            )}
          />
        </ContractRow>
      ))}
      <Box sx={{ px: 2.25, py: 1.25 }}>
        <PdfPicker
          label="Subir otro PDF"
          uploading={uploading}
          onPick={onPick}
        />
      </Box>
    </Rows>
  );
}

/** Contratos firmados: los PDF de la relación con la tienda. */
export default function ContractsSection({ saved, editing, actions }: SectionProps) {
  const { getValues, setValue } = useFormContext<ProfileFormValues>();
  const upload = useUploadContract();
  const contracts = saved.contracts;
  // Si se cancela mientras el PDF sube, el contrato ya no entra a ninguna tarjeta.
  const open = useRef(editing);
  useEffect(() => {
    open.current = editing;
  }, [editing]);

  /** Elegir un PDF abre la tarjeta: el contrato queda en la lista y se vincula al guardar. */
  const pick = (file: File) => {
    if (!editing) actions.onEdit();
    upload.mutate(file, {
      onSuccess: (contract) => {
        if (!open.current) return;
        setValue('contracts', [...getValues('contracts'), contract], { shouldDirty: true });
      },
    });
  };

  return (
    <ProfileCard
      title={SECTION_TITLE.contratos}
      hint="PDF del contrato. Súbelo y pulsa Guardar para dejarlo en la tienda."
      action={
        <CardActions
          {...actions}
          showEdit={contracts.length > 0}
        >
          <PdfPicker
            label="Subir PDF"
            uploading={upload.isPending}
            disabled={actions.locked}
            onPick={pick}
          />
        </CardActions>
      }
    >
      {editing ? (
        <ContractsEditor
          uploading={upload.isPending}
          onPick={pick}
        />
      ) : (
        <Rows>
          {contracts.length === 0 ? (
            <InfoRow
              label="Contrato"
              empty="Sin contratos firmados"
            />
          ) : (
            contracts.map((contract) => (
              <ContractRow
                key={`${contract.fileUrl}-${contract.uploadedAt}`}
                contract={contract}
                caption={`Subido ${momentLabel(contract.uploadedAt)} · ${
                  contract.signedAt
                    ? `Firmado ${calendarDateLabel(contract.signedAt)}`
                    : 'Sin fecha de firma'
                }`}
              />
            ))
          )}
        </Rows>
      )}
    </ProfileCard>
  );
}
