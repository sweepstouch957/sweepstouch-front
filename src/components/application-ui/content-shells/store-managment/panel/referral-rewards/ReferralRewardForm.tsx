'use client';

import { Stack } from '@mui/material';
import type { FormEventHandler } from 'react';
import type { Control } from 'react-hook-form';
import { PanelCard } from '../../panel-kit';
import { ImageInput, NumberInput, SwitchInput, TextInput } from '../rewards/form-fields';
import { CardTitle, FieldsGrid, Fold } from '../rewards/form-kit';
import { MAX_INVITES, type ReferralRewardFormValues } from './constants';

interface Props {
  /** `id` del formulario: el botón de guardar vive fuera, en la barra de abajo. */
  formId: string;
  control: Control<ReferralRewardFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

const AUTO_WORDS = 'se cambian solas por el dato real';

/** Tarjeta "El premio": qué gana el cliente, cuándo lo gana y con qué mensajes e imágenes. */
export default function ReferralRewardForm({ formId, control, onSubmit }: Props) {
  return (
    <PanelCard
      component="form"
      id={formId}
      onSubmit={onSubmit}
      noValidate
      sx={{ p: 2.25, pb: 0.5 }}
    >
      <Stack gap={1.75}>
        <CardTitle>El premio</CardTitle>
        <FieldsGrid min={180}>
          <TextInput
            control={control}
            name="title"
            label="Nombre del cupón"
            placeholder="$10 de descuento"
          />
          <NumberInput
            control={control}
            name="amount"
            label="Descuento ($)"
            min={0}
          />
          <NumberInput
            control={control}
            name="minPurchase"
            label="Compra mínima ($)"
            min={0}
            helperText="0 = sin mínimo"
          />
          <NumberInput
            control={control}
            name="invitesRequired"
            label="Amigos por cupón"
            min={1}
            max={MAX_INVITES}
            helperText={`De 1 a ${MAX_INVITES}`}
          />
          <NumberInput
            control={control}
            name="validDays"
            label="Vence a los (días)"
            min={1}
          />
        </FieldsGrid>

        <FieldsGrid min={300}>
          <TextInput
            control={control}
            name="message"
            label="Mensaje al ganar el cupón"
            rows={3}
            placeholder="{name}, ganaste {amount} en {store}. Muestra el código {code} en la caja."
            helperText={`Si lo dejas vacío se manda el mensaje de siempre. Puedes usar {name} {store} {title} {code} {amount} {minPurchase} {terms}: ${AUTO_WORDS}.`}
          />
          <TextInput
            control={control}
            name="shareMessage"
            label="Mensaje para compartir con amigos"
            rows={3}
            placeholder="Regístrate en {store} y participa en el sorteo: {link}"
            helperText={`Es lo que manda el cliente al compartir su link. Vacío = el texto de siempre. Puedes usar {name} {store} {title} {minPurchase} {link}: ${AUTO_WORDS}.`}
          />
        </FieldsGrid>

        <FieldsGrid min={260}>
          <ImageInput
            control={control}
            name="image"
            label="Imagen del cupón"
            hint="Va en el mensaje"
          />
          <ImageInput
            control={control}
            name="bannerDesktop"
            label="Banner para computadora"
            hint="Horizontal"
          />
          <ImageInput
            control={control}
            name="bannerMobile"
            label="Banner para teléfono"
            hint="Si falta, se usa el horizontal"
          />
        </FieldsGrid>

        {/* Lo que el diseño no muestra pero la app sí tiene: plegado, y montado para que se guarde igual. */}
        <Fold
          title="Más opciones"
          hint="Letra chica, premio para el amigo invitado y teléfonos repetidos."
          keepMounted
        >
          <Stack
            gap={1.75}
            sx={{ pt: 0.5, pb: 1.75 }}
          >
            <TextInput
              control={control}
              name="terms"
              label="Letra chica"
              rows={2}
              placeholder="Un solo uso. No acumulable con otras promociones."
            />
            <FieldsGrid min={300}>
              <SwitchInput
                control={control}
                name="referredBonusCoupon"
                label="El amigo invitado también gana"
                hint="Al registrarse entra con una participación extra."
              />
              <SwitchInput
                control={control}
                name="allowRepeatPhones"
                label="Se pueden repetir teléfonos"
                hint="Apagado: en cada ronda el cliente tiene que invitar teléfonos nuevos."
              />
            </FieldsGrid>
          </Stack>
        </Fold>
      </Stack>
    </PanelCard>
  );
}
