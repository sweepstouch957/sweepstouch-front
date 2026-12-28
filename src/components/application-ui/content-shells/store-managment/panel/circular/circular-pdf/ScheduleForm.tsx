'use client';

/**
 * Subir el circular: la zona para el PDF, las fechas y «Subir y leer productos». El estado
 * del formulario vive acá: escribir un título o arrastrar un PDF no re-renderiza el resto de
 * la pestaña. El padre lo vuelve a montar (key) cuando el alta sale bien, y así queda limpio.
 *
 * Lo que el diseño no trae (título, indicaciones para la IA, fotos de referencia y agendar
 * sin archivo) queda plegado en «Más opciones».
 */
import { Box, Button, Collapse, Stack, TextField, Typography } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch, type Control, type UseFormRegister } from 'react-hook-form';
import { kitButton } from '../../../panel-kit';
import { AiGuidanceFields } from '../AiGuidanceFields';
import { isBadRange } from '../domain/dates';
import PdfDropzone from './PdfDropzone';
import { scheduleDefaults, type ScheduleValues } from './utils';

const fieldSx = { '& .MuiInputBase-root': { borderRadius: '12px', fontSize: 13.5 } } as const;
const labelSx = { display: 'block', mb: 0.75, fontSize: 13, fontWeight: 700 } as const;

export default function ScheduleForm({
  pending,
  onSubmit,
  linkAction,
}: {
  pending: boolean;
  onSubmit: (values: ScheduleValues) => void;
  /** «Traer del link»: va dentro de la zona de subida. */
  linkAction?: ReactNode;
}) {
  const { control, register, handleSubmit } = useForm<ScheduleValues>({
    defaultValues: scheduleDefaults(),
  });
  const { ref: titleRef, ...title } = register('title');
  // El tope de 500 caracteres lo pone el propio campo (maxLength).
  const { ref: guidanceRef, ...guidance } = register('guidance');
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((v) => {
        if (!isBadRange(v.start, v.end)) onSubmit(v);
      })}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 2 }}>
        <Box sx={{ flex: '999 1 320px', minWidth: 0, alignSelf: 'stretch' }}>
          <Controller
            control={control}
            name="files"
            render={({ field }) => (
              <PdfDropzone
                files={field.value}
                onChange={field.onChange}
                footer={linkAction}
              />
            )}
          />
        </Box>
        <DateFields
          control={control}
          register={register}
        />
        <SubmitButton
          control={control}
          pending={pending}
        />
      </Box>

      <Box>
        <Button
          size="small"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
          sx={{ textTransform: 'none', fontSize: 12.5, fontWeight: 600, color: 'text.secondary' }}
        >
          {moreOpen ? 'Ocultar más opciones' : 'Más opciones (título, indicaciones para la IA)'}
        </Button>
        {/* Collapse deja los campos montados: lo escrito no se pierde al plegar. */}
        <Collapse in={moreOpen}>
          <Stack
            gap={1.5}
            sx={{ pt: 1 }}
          >
            <TextField
              size="small"
              label="Título (opcional)"
              inputRef={titleRef}
              {...title}
              sx={{ ...fieldSx, maxWidth: 420 }}
            />
            {/* Indicaciones y fotos de referencia: van con la lectura que arranca al subir. */}
            <Controller
              control={control}
              name="referenceImages"
              render={({ field }) => (
                <AiGuidanceFields
                  guidanceProps={{ ...guidance, inputRef: guidanceRef }}
                  referenceImages={field.value}
                  onReferenceImagesChange={field.onChange}
                />
              )}
            />
            <ScheduleOnly
              control={control}
              pending={pending}
            />
          </Stack>
        </Collapse>
      </Box>
    </Box>
  );
}

/** Empieza / termina: observan las fechas acá abajo para marcar el rango inválido sin repintar el form. */
function DateFields({
  control,
  register,
}: {
  control: Control<ScheduleValues>;
  register: UseFormRegister<ScheduleValues>;
}) {
  const [start, end] = useWatch({ control, name: ['start', 'end'] });
  const { ref: startRef, ...startField } = register('start');
  const { ref: endRef, ...endField } = register('end');
  const bad = isBadRange(start, end);
  return (
    <>
      <Box sx={{ flex: '1 1 150px', minWidth: 0 }}>
        <Typography
          component="label"
          htmlFor="ci-ini"
          sx={labelSx}
        >
          Empieza
        </Typography>
        <TextField
          id="ci-ini"
          size="small"
          fullWidth
          type="date"
          inputRef={startRef}
          {...startField}
          sx={fieldSx}
        />
      </Box>
      <Box sx={{ flex: '1 1 150px', minWidth: 0 }}>
        <Typography
          component="label"
          htmlFor="ci-fin"
          sx={labelSx}
        >
          Termina
        </Typography>
        <TextField
          id="ci-fin"
          size="small"
          fullWidth
          type="date"
          inputRef={endRef}
          {...endField}
          error={bad}
          helperText={bad ? 'No puede terminar antes de empezar' : undefined}
          sx={fieldSx}
        />
      </Box>
    </>
  );
}

/** La acción del bloque: necesita el archivo y un rango de fechas válido. */
function SubmitButton({ control, pending }: { control: Control<ScheduleValues>; pending: boolean }) {
  const [start, end, files] = useWatch({ control, name: ['start', 'end', 'files'] });
  return (
    <Button
      type="submit"
      disabled={pending || !files.length || !start || !end || isBadRange(start, end)}
      sx={kitButton.primary}
    >
      {pending ? 'Subiendo…' : 'Subir y leer productos'}
    </Button>
  );
}

/** Sin archivo también se puede dejar agendado el circular (sólo fechas): el PDF se suma después. */
function ScheduleOnly({ control, pending }: { control: Control<ScheduleValues>; pending: boolean }) {
  const [start, end, files] = useWatch({ control, name: ['start', 'end', 'files'] });
  if (files.length) return null;
  return (
    <Stack
      direction="row"
      alignItems="center"
      flexWrap="wrap"
      gap={1.25}
    >
      <Button
        type="submit"
        disabled={pending || !start || !end || isBadRange(start, end)}
        sx={kitButton.outline}
      >
        {pending ? 'Agendando…' : 'Agendar sin PDF'}
      </Button>
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
        Deja las fechas apartadas; el PDF se agrega después.
      </Typography>
    </Stack>
  );
}
