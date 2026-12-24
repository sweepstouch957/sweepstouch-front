'use client';

import CloudUpload from '@mui/icons-material/CloudUpload';
import Delete from '@mui/icons-material/Delete';
import DescriptionRounded from '@mui/icons-material/DescriptionRounded';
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
  useTheme,
} from '@mui/material';
import React from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { EmptyBlock, PanelCard, panelDivider, SectionHeader } from '../../panel-kit';
import { calendarDateLabel, momentLabel, toInputDate } from './dates';
import type { SectionProps } from './form-fields';
import type { ProfileFormValues } from './profile-form';
import { useUploadContract, type ContractItem } from './use-profile-uploads';

/** Fila de contrato: el PDF, sus fechas y, si se pasan, los controles de edición. */
function ContractRow({
  contract,
  first,
  caption,
  children,
  onRemove,
}: {
  contract: ContractItem;
  first: boolean;
  caption: string;
  /** Controles de edición bajo el nombre (la fecha de firma). */
  children?: React.ReactNode;
  onRemove?: () => void;
}) {
  const theme = useTheme();
  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      spacing={1.5}
      sx={{ py: 1.5, borderTop: first ? 'none' : `1px solid ${panelDivider(theme)}` }}
    >
      <PictureAsPdf sx={{ color: 'text.disabled', fontSize: 20, mt: 0.25, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          fontWeight={600}
          fontSize={13}
          title={contract.fileName}
          sx={{ overflowWrap: 'anywhere' }}
        >
          {contract.fileName}
        </Typography>
        <Typography
          variant="caption"
          color="text.disabled"
          sx={{ fontSize: 11.5 }}
        >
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
          sx={{ textTransform: 'none', fontSize: 12, fontWeight: 600, minWidth: 0 }}
        >
          Ver
        </Button>
        {onRemove && (
          <Tooltip title="Eliminar contrato">
            <IconButton
              size="small"
              aria-label={`Eliminar contrato ${contract.fileName}`}
              onClick={onRemove}
              sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }}
            >
              <Delete sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Stack>
  );
}

function ContractsEditor() {
  const { control } = useFormContext<ProfileFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'contracts' });
  const upload = useUploadContract();

  const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Se limpia para que volver a elegir el mismo PDF dispare el cambio otra vez.
    event.target.value = '';
    if (!file) return;
    upload.mutate(file, { onSuccess: (contract) => append(contract) });
  };

  return (
    <>
      <Button
        component="label"
        variant="outlined"
        fullWidth
        disabled={upload.isPending}
        startIcon={
          upload.isPending ? (
            <CircularProgress
              size={15}
              color="inherit"
            />
          ) : (
            <CloudUpload />
          )
        }
        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 40, mb: 1 }}
      >
        {upload.isPending ? 'Subiendo…' : 'Subir PDF'}
        <input
          type="file"
          accept="application/pdf"
          aria-label="Seleccionar contrato en formato PDF"
          hidden
          onChange={handlePick}
        />
      </Button>

      {fields.length === 0 ? (
        <Typography
          color="text.disabled"
          sx={{ fontSize: 12.5, py: 1.5 }}
        >
          Sin contratos subidos.
        </Typography>
      ) : (
        fields.map((contract, index) => (
          <ContractRow
            key={contract.id}
            contract={contract}
            first={false}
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
                  sx={{ display: 'flex', mt: 1.25, width: 168, '& input': { py: 0.6, fontSize: 12 } }}
                />
              )}
            />
          </ContractRow>
        ))
      )}
    </>
  );
}

/** Contratos: los PDF firmados de la relación con la tienda. */
export default function ContractsSection({ saved, editing, action }: SectionProps) {
  const contracts = saved.contracts;

  return (
    <PanelCard>
      <SectionHeader
        icon={<DescriptionRounded sx={{ fontSize: 18, color: 'text.secondary' }} />}
        title="Contratos"
        count={contracts.length}
        hint="PDF firmados"
        action={action}
      />
      <Box sx={{ p: { xs: 2, sm: 2.25 } }}>
        {editing ? (
          <ContractsEditor />
        ) : contracts.length === 0 ? (
          <EmptyBlock
            title="Sin contratos firmados"
            hint="Sube el PDF firmado para ligarlo a la fecha de inicio del contrato."
          />
        ) : (
          contracts.map((contract, index) => (
            <ContractRow
              key={`${contract.fileUrl}-${contract.uploadedAt}`}
              contract={contract}
              first={index === 0}
              caption={`Subido ${momentLabel(contract.uploadedAt)} · Firmado ${calendarDateLabel(
                contract.signedAt
              )}`}
            />
          ))
        )}
      </Box>
    </PanelCard>
  );
}
