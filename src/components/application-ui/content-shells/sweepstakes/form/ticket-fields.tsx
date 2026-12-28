'use client';

import { Box, Button, MenuItem, TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { Fold, rowActionSx } from '../../store-managment/panel/billing/billing-ui';
import { DEFAULT_TICKET_TEMPLATE, type SweepstakeFormValues } from './form-model';
import Question, { inputSx, TwoColumns } from './question';
import { SwitchRow } from './step-data';

const COPIES = Array.from({ length: 20 }, (_, i) => i + 1);

/** El papelito que imprime la tablet: si sale, cuántos, con QR y qué dice. */
export default function TicketFields() {
  const { control, register, watch, setValue } = useFormContext<SweepstakeFormValues>();
  const prints = watch('printTicket');
  const { ref, ...template } = register('ticketTemplate');

  return (
    <Box sx={{ borderRadius: '12px', border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
      <Box sx={{ p: 2, display: 'grid', gap: 2 }}>
        <Controller
          name="printTicket"
          control={control}
          render={({ field }) => (
            <SwitchRow
              label="Imprimir ticket en la tienda"
              help="La tablet le da al cliente un papel con su código de participación."
              checked={!!field.value}
              onChange={field.onChange}
            />
          )}
        />
        {prints && (
          <TwoColumns>
            <Question
              label="Cuántos tickets salen"
              help="Por cada persona que se registra."
              htmlFor="sorteo-copias"
            >
              <Controller
                name="ticketCopies"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="sorteo-copias"
                    select
                    value={field.value ?? 1}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    sx={inputSx}
                  >
                    {COPIES.map((n) => (
                      <MenuItem
                        key={n}
                        value={n}
                      >
                        {n === 1 ? '1 ticket' : `${n} tickets`}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Question>
            <Controller
              name="hasQr"
              control={control}
              render={({ field }) => (
                <SwitchRow
                  label="Poner un código QR en el ticket"
                  help="El cliente lo escanea con su teléfono."
                  checked={!!field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </TwoColumns>
        )}
      </Box>
      {prints && (
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
          <Fold
            title="Cambiar lo que dice el ticket"
            hint="No hace falta: si lo dejas vacío sale el ticket de siempre."
          >
            <Box sx={{ px: 2.25, pb: 2 }}>
              <TextField
                fullWidth
                multiline
                minRows={6}
                placeholder={DEFAULT_TICKET_TEMPLATE}
                inputRef={ref}
                {...template}
                inputProps={{ 'aria-label': 'Texto del ticket' }}
                helperText="Lo que va entre llaves se cambia solo: {store} tienda, {phone} teléfono, {coupon} código, {date} fecha, {time} hora, {sweepstake} sorteo."
                sx={{ ...inputSx, '& textarea': { fontFamily: 'monospace', fontSize: 12.5 } }}
              />
              <Button
                onClick={() =>
                  setValue('ticketTemplate', DEFAULT_TICKET_TEMPLATE, { shouldDirty: true })
                }
                sx={{ ...rowActionSx, mt: 0.5, color: 'text.secondary' }}
              >
                Empezar con el de siempre
              </Button>
            </Box>
          </Fold>
        </Box>
      )}
    </Box>
  );
}
