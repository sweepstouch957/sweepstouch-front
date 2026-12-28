'use client';

import { Controller, useFormContext } from 'react-hook-form';
import type { SweepstakeFormValues } from './form-model';
import MessageField from './message-field';
import NumberChoice from './number-choice';
import Question from './question';
import TicketFields from './ticket-fields';

const TIMES = [
  { value: 0, label: 'Sin límite' },
  { value: 1, label: 'Una sola vez' },
] as const;

const WAITS = [
  { value: '', label: 'Lo normal' },
  { value: 1440, label: 'Un día' },
  { value: 10080, label: 'Una semana' },
] as const;

/** Paso 3: cuántas veces entra cada persona, el ticket y el mensaje. */
export default function StepEntry() {
  const { control, watch } = useFormContext<SweepstakeFormValues>();
  const once = watch('maxEntries') === 1;

  return (
    <>
      <Question
        label="Cuántas veces puede participar la misma persona"
        help="Se cuenta por número de teléfono."
      >
        <Controller
          name="maxEntries"
          control={control}
          render={({ field }) => (
            <NumberChoice
              value={field.value ?? 0}
              onChange={(value) => field.onChange(value === '' ? 0 : value)}
              options={TIMES}
              unit="veces"
              customLabel="Veces que puede participar"
            />
          )}
        />
      </Question>

      {/* Quien sólo entra una vez no tiene que esperar para volver. */}
      {!once && (
        <Question
          label="Cuánto espera para volver a participar"
          help="Lo normal: 30 minutos en la tablet y 24 horas si entra con código QR."
        >
          <Controller
            name="reentryMinutes"
            control={control}
            render={({ field }) => (
              <NumberChoice
                value={field.value ?? ''}
                onChange={field.onChange}
                options={WAITS}
                unit="minutos"
                customLabel="Minutos de espera"
              />
            )}
          />
        </Question>
      )}

      <TicketFields />
      <MessageField />
    </>
  );
}
