'use client';

import AddCircle from '@mui/icons-material/AddCircle';
import Delete from '@mui/icons-material/Delete';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { EmptyBlock, PanelCard, panelDivider, SectionHeader } from '../../panel-kit';
import { CONTACT_TYPE_LABEL } from './constants';
import type { SectionProps } from './form-fields';
import type { ProfileFormValues } from './profile-form';

function ContactsEditor() {
  const theme = useTheme();
  const { control, register } = useFormContext<ProfileFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'contactInfo' });

  return (
    <Stack sx={{ px: 2.25, py: 1.75 }}>
      {fields.map((contact, index) => {
        const { ref: nameRef, ...nameField } = register(`contactInfo.${index}.name`);
        const { ref: phoneRef, ...phoneField } = register(`contactInfo.${index}.phone`);
        return (
          <Stack
            key={contact.id}
            spacing={1}
            sx={{ py: 1.5, borderTop: index ? `1px solid ${panelDivider(theme)}` : 'none' }}
          >
            <Stack
              direction="row"
              spacing={1}
            >
              <Controller
                name={`contactInfo.${index}.type`}
                control={control}
                render={({ field: { ref, value, ...field } }) => (
                  <TextField
                    select
                    size="small"
                    label="Tipo"
                    inputRef={ref}
                    value={value || 'other'}
                    {...field}
                    sx={{ width: 130, flexShrink: 0 }}
                  >
                    {Object.entries(CONTACT_TYPE_LABEL).map(([optionValue, label]) => (
                      <MenuItem
                        key={optionValue}
                        value={optionValue}
                      >
                        {label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <TextField
                size="small"
                fullWidth
                label="Nombre"
                placeholder="Juan Pérez"
                inputRef={nameRef}
                {...nameField}
                InputLabelProps={{ shrink: true }}
              />
              <Tooltip title="Eliminar contacto">
                <IconButton
                  size="small"
                  aria-label={`Eliminar contacto ${index + 1}`}
                  onClick={() => remove(index)}
                  sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }}
                >
                  <Delete sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Stack>
            <TextField
              size="small"
              fullWidth
              label="Teléfono"
              placeholder="+1 (555) 000-0000"
              inputRef={phoneRef}
              {...phoneField}
              InputLabelProps={{ shrink: true }}
              inputProps={{ inputMode: 'tel' }}
            />
          </Stack>
        );
      })}

      <Button
        onClick={() => append({ type: 'other', name: '', phone: '' })}
        startIcon={<AddCircle sx={{ fontSize: 17 }} />}
        sx={{
          mt: 1.5,
          py: 1.1,
          borderRadius: '10px',
          border: `1.5px dashed ${theme.palette.divider}`,
          textTransform: 'none',
          fontWeight: 700,
          fontSize: 12.5,
          color: 'primary.main',
        }}
      >
        Agregar contacto
      </Button>
    </Stack>
  );
}

function ContactsList({ contacts }: { contacts: ProfileFormValues['contactInfo'] }) {
  const theme = useTheme();
  return (
    <Stack sx={{ px: 2.25, py: 0.5 }}>
      {contacts.map((contact, index) => (
        <Stack
          key={`${contact.name}-${contact.phone}-${index}`}
          direction="row"
          alignItems="center"
          gap={1.25}
          sx={{ py: 1.15, borderTop: index ? `1px solid ${panelDivider(theme)}` : 'none' }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              sx={{ fontSize: 13, fontWeight: 650 }}
              noWrap
            >
              {contact.name || 'Sin nombre'}
            </Typography>
            <Typography sx={{ fontSize: 11, color: 'text.disabled' }}>
              {CONTACT_TYPE_LABEL[contact.type] ?? 'Otro'}
            </Typography>
          </Box>
          <Typography
            sx={{
              fontSize: 12.5,
              fontFamily: 'ui-monospace, Menlo, monospace',
              color: contact.phone ? 'text.secondary' : 'text.disabled',
              flexShrink: 0,
            }}
          >
            {contact.phone || '—'}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

/** Contactos: a quién llamar cuando algo pasa. */
export default function ContactsSection({ saved, editing, action }: SectionProps) {
  const contacts = saved.contactInfo;

  return (
    <PanelCard>
      <SectionHeader
        icon={<PeopleAltRounded sx={{ fontSize: 18, color: 'primary.main' }} />}
        title="Contactos"
        count={contacts.length}
        action={action}
      />
      {editing ? (
        <ContactsEditor />
      ) : contacts.length === 0 ? (
        <EmptyBlock
          title="Sin contactos"
          hint="Agrega al dueño o al gerente para saber a quién llamar cuando algo pasa en la tienda."
        />
      ) : (
        <ContactsList contacts={contacts} />
      )}
    </PanelCard>
  );
}
