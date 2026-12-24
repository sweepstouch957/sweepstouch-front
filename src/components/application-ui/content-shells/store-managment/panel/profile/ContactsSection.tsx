'use client';

import Delete from '@mui/icons-material/Delete';
import { Button, IconButton, MenuItem, Stack, TextField, Tooltip, useTheme } from '@mui/material';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { panelDivider } from '../../panel-kit';
import { CONTACT_TYPE_LABEL, SECTION_TITLE } from './constants';
import { CardActions, type SectionProps } from './form-fields';
import { cardButton, InfoRow, ProfileCard, Rows } from './profile-card';
import type { ProfileFormValues } from './profile-form';

const BLANK_CONTACT = { type: 'other', name: '', phone: '' } as const;

function ContactsEditor() {
  const theme = useTheme();
  const { control, register } = useFormContext<ProfileFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'contactInfo' });

  return (
    <Stack sx={{ px: 2.25, py: 1.25 }}>
      {fields.map((contact, index) => {
        const { ref: nameRef, ...nameField } = register(`contactInfo.${index}.name`);
        const { ref: phoneRef, ...phoneField } = register(`contactInfo.${index}.phone`);
        return (
          <Stack
            key={contact.id}
            direction="row"
            flexWrap="wrap"
            useFlexGap
            alignItems="center"
            gap={1}
            sx={{ py: 1.25, borderTop: index ? `1px solid ${panelDivider(theme)}` : 'none' }}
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
                  sx={{ width: 122, flexShrink: 0 }}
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
              label="Nombre"
              placeholder="Juan Pérez"
              inputRef={nameRef}
              {...nameField}
              // No controlado: la etiqueta no se entera del valor, así que va siempre arriba.
              InputLabelProps={{ shrink: true }}
              sx={{ flex: '1 1 150px', minWidth: 0 }}
            />
            <TextField
              size="small"
              label="Teléfono"
              placeholder="+1 (555) 000-0000"
              inputRef={phoneRef}
              {...phoneField}
              InputLabelProps={{ shrink: true }}
              inputProps={{ inputMode: 'tel' }}
              sx={{ flex: '1 1 150px', minWidth: 0 }}
            />
            <Tooltip title="Eliminar contacto">
              <IconButton
                size="small"
                aria-label={`Eliminar contacto ${index + 1}`}
                onClick={() => remove(index)}
                sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
              >
                <Delete sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        );
      })}

      <Button
        onClick={() => append({ ...BLANK_CONTACT })}
        sx={{ ...cardButton.outline, mt: fields.length ? 0.75 : 0, mb: 0.5, alignSelf: 'flex-start' }}
      >
        Agregar otro contacto
      </Button>
    </Stack>
  );
}

/** "Nombre · teléfono", con lo que haya. */
const contactLine = (contact: ProfileFormValues['contactInfo'][number]) =>
  [contact.name, contact.phone].filter(Boolean).join(' · ');

/** Contactos: a quién llamar cuando algo pasa. */
export default function ContactsSection({ saved, editing, actions }: SectionProps) {
  const { setValue } = useFormContext<ProfileFormValues>();
  const contacts = saved.contactInfo;

  /** Abre la tarjeta con una fila nueva ya lista para escribir. */
  const addContact = () => {
    actions.onEdit();
    setValue('contactInfo', [...contacts, { ...BLANK_CONTACT }], { shouldDirty: true });
  };

  return (
    <ProfileCard
      title={SECTION_TITLE.contactos}
      hint="A quién llamar en la tienda."
      action={
        <CardActions
          {...actions}
          showEdit={contacts.length > 0}
        >
          <Button
            onClick={addContact}
            disabled={actions.locked}
            sx={cardButton.outline}
          >
            Agregar contacto
          </Button>
        </CardActions>
      }
    >
      {editing ? (
        <ContactsEditor />
      ) : (
        <Rows>
          {contacts.length === 0 ? (
            <InfoRow
              label="Contacto"
              empty="Sin dueño ni gerente registrado"
            />
          ) : (
            contacts.map((contact, index) => (
              <InfoRow
                key={`${contact.name}-${contact.phone}-${index}`}
                label={CONTACT_TYPE_LABEL[contact.type] ?? 'Otro'}
                value={contactLine(contact)}
                empty="Sin nombre ni teléfono"
              />
            ))
          )}
        </Rows>
      )}
    </ProfileCard>
  );
}
