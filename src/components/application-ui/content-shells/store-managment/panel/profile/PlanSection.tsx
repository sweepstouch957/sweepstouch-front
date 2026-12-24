'use client';

import LinkRounded from '@mui/icons-material/LinkRounded';
import PaymentsRounded from '@mui/icons-material/PaymentsRounded';
import { alpha, Box, InputAdornment, Stack, TextField, Typography, useTheme } from '@mui/material';
import React from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { Field, FieldGrid, PanelCard, panelDivider, SectionHeader } from '../../panel-kit';
import { CREDIT_LABEL, MEMBERSHIP_LABEL, PAYMENT_LABEL, TYPE_LABEL } from './constants';
import { calendarDateLabel } from './dates';
import { DataField, SelectCell, TextCell, type SectionProps } from './form-fields';
import type { ProfileFormValues } from './profile-form';

const CREDIT_OPTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(CREDIT_LABEL).map(([value, meta]) => [value, meta.label])
);

const dateValue = (day: string) => (day ? calendarDateLabel(day) : '');

/** Interruptor de Circularss: se lee igual apagado que encendido y en edición se toca. */
function CircularssToggle({ on, onToggle }: { on: boolean; onToggle?: () => void }) {
  const theme = useTheme();
  const interactive = Boolean(onToggle);

  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1}
    >
      <Box
        role={interactive ? 'switch' : undefined}
        aria-checked={interactive ? on : undefined}
        aria-label={interactive ? 'Pertenece a Circularss' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={onToggle}
        onKeyDown={(event: React.KeyboardEvent) => {
          if (!onToggle) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onToggle();
          }
        }}
        sx={{
          width: 32,
          height: 19,
          borderRadius: '10px',
          p: '2px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: on ? 'flex-end' : 'flex-start',
          cursor: interactive ? 'pointer' : 'default',
          transition: 'background-color .18s',
          bgcolor: on ? 'primary.main' : alpha(theme.palette.text.primary, 0.18),
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        <Box sx={{ width: 15, height: 15, borderRadius: '50%', bgcolor: 'common.white' }} />
      </Box>
      <Typography sx={{ fontSize: 13, fontWeight: 650 }}>
        {on ? 'Pertenece a Circularss' : 'No pertenece a Circularss'}
      </Typography>
    </Stack>
  );
}

function CircularssInputs() {
  const { register } = useFormContext<ProfileFormValues>();
  const { field } = useController<ProfileFormValues, 'circularss'>({ name: 'circularss' });
  const { ref, ...urlField } = register('circularssUrl');

  return (
    <>
      <CircularssToggle
        on={Boolean(field.value)}
        onToggle={() => field.onChange(!field.value)}
      />
      <TextField
        size="small"
        label="URL del circular"
        placeholder="https://..."
        inputRef={ref}
        {...urlField}
        // No controlado: la etiqueta no se entera del valor, así que va siempre arriba.
        InputLabelProps={{ shrink: true }}
        sx={{ flex: '1 1 240px', minWidth: 0 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <LinkRounded sx={{ fontSize: 16, color: 'text.disabled' }} />
            </InputAdornment>
          ),
        }}
      />
    </>
  );
}

/** Plan, contrato y cobro: todo lo comercial junto. */
export default function PlanSection({ saved, editing, action }: SectionProps) {
  const theme = useTheme();
  const credit = CREDIT_LABEL[saved.creditStatus] ?? CREDIT_LABEL.ok;

  return (
    <PanelCard>
      <SectionHeader
        icon={<PaymentsRounded sx={{ fontSize: 18, color: 'warning.main' }} />}
        title="Plan, contrato y cobro"
        hint="Todo lo comercial en un bloque"
        action={action}
      />
      <FieldGrid min={150}>
        <DataField
          editing={editing}
          label="Tipo"
          value={TYPE_LABEL[saved.type] ?? saved.type}
          input={
            <SelectCell
              name="type"
              options={TYPE_LABEL}
            />
          }
        />
        <DataField
          editing={editing}
          label="Membresía"
          value={MEMBERSHIP_LABEL[saved.membershipType]}
          input={
            <SelectCell
              name="membershipType"
              options={MEMBERSHIP_LABEL}
            />
          }
        />
        <DataField
          editing={editing}
          label="Método de pago"
          value={PAYMENT_LABEL[saved.paymentMethod]}
          input={
            <SelectCell
              name="paymentMethod"
              options={PAYMENT_LABEL}
            />
          }
        />
        <DataField
          editing={editing}
          label="Inicio de contrato"
          value={dateValue(saved.startContractDate)}
          empty="Sin definir"
          input={
            <TextCell
              name="startContractDate"
              type="date"
              ariaLabel="Inicio de contrato"
            />
          }
        />
        <DataField
          editing={editing}
          label="Próxima factura"
          value={dateValue(saved.billingNextDate)}
          empty="Sin definir"
          input={
            <TextCell
              name="billingNextDate"
              type="date"
              ariaLabel="Próxima factura"
            />
          }
        />
        <Field label="Estado de crédito">
          {editing ? (
            <SelectCell
              name="creditStatus"
              options={CREDIT_OPTIONS}
            />
          ) : (
            <Typography sx={{ fontSize: 14, fontWeight: 650, color: `${credit.tone}.main` }}>
              {credit.label}
            </Typography>
          )}
        </Field>
        {editing && (
          <DataField
            editing
            label="Fin último período"
            span={2}
            input={
              <TextCell
                name="billingLastPeriodEnd"
                type="date"
                ariaLabel="Fin último período"
              />
            }
          />
        )}
      </FieldGrid>

      <Stack
        direction="row"
        alignItems="center"
        gap={1.5}
        flexWrap="wrap"
        useFlexGap
        sx={{ px: 2.25, py: 1.75, borderTop: `1px solid ${panelDivider(theme)}` }}
      >
        {editing ? (
          <CircularssInputs />
        ) : (
          <>
            <CircularssToggle on={saved.circularss} />
            {saved.circularssUrl && (
              <Typography
                component="a"
                href={saved.circularssUrl}
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  fontSize: 12.5,
                  fontFamily: 'ui-monospace, Menlo, monospace',
                  color: 'text.secondary',
                  bgcolor: alpha(theme.palette.text.primary, 0.05),
                  borderRadius: '9px',
                  px: 1.25,
                  py: 0.75,
                  textDecoration: 'none',
                  wordBreak: 'break-all',
                  minWidth: 0,
                }}
              >
                {saved.circularssUrl.replace(/^https?:\/\//, '')}
              </Typography>
            )}
          </>
        )}
      </Stack>
    </PanelCard>
  );
}
