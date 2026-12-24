'use client';

import { Typography } from '@mui/material';
import {
  CREDIT_LABEL,
  MEMBERSHIP_LABEL,
  PAYMENT_LABEL,
  SECTION_TITLE,
  TYPE_LABEL,
} from './constants';
import { calendarDateLabel } from './dates';
import {
  CardActions,
  DataRow,
  SelectCell,
  SwitchCell,
  TextCell,
  type SectionProps,
} from './form-fields';
import { ProfileCard, RowLink, Rows } from './profile-card';

const CREDIT_OPTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(CREDIT_LABEL).map(([value, meta]) => [value, meta.label])
);

const dateValue = (day: string) => (day ? calendarDateLabel(day) : '');

/** Plan y cobro: todo lo comercial junto. */
export default function PlanSection({ saved, editing, actions }: SectionProps) {
  const credit = CREDIT_LABEL[saved.creditStatus] ?? CREDIT_LABEL.ok;

  return (
    <ProfileCard
      title={SECTION_TITLE.plan}
      hint="Lo que la tienda tiene contratado."
      action={<CardActions {...actions} />}
    >
      <Rows>
        <DataRow
          editing={editing}
          label="Plan"
          value={TYPE_LABEL[saved.type] ?? saved.type}
          input={
            <SelectCell
              name="type"
              options={TYPE_LABEL}
            />
          }
        />
        <DataRow
          editing={editing}
          label="Se cobra"
          value={MEMBERSHIP_LABEL[saved.membershipType] ?? saved.membershipType}
          input={
            <SelectCell
              name="membershipType"
              options={MEMBERSHIP_LABEL}
            />
          }
        />
        <DataRow
          editing={editing}
          label="Método de pago"
          value={PAYMENT_LABEL[saved.paymentMethod] ?? saved.paymentMethod}
          input={
            <SelectCell
              name="paymentMethod"
              options={PAYMENT_LABEL}
            />
          }
        />
        <DataRow
          editing={editing}
          label="Inicio de contrato"
          value={dateValue(saved.startContractDate)}
          empty="Sin definir"
          input={
            <TextCell
              name="startContractDate"
              type="date"
            />
          }
        />
        <DataRow
          editing={editing}
          label="Próxima factura"
          value={dateValue(saved.billingNextDate)}
          empty="Sin definir"
          input={
            <TextCell
              name="billingNextDate"
              type="date"
            />
          }
        />
        {(editing || saved.billingLastPeriodEnd) && (
          <DataRow
            editing={editing}
            label="Fin del último período"
            value={dateValue(saved.billingLastPeriodEnd)}
            input={
              <TextCell
                name="billingLastPeriodEnd"
                type="date"
              />
            }
          />
        )}
        <DataRow
          editing={editing}
          label="Estado de crédito"
          input={
            <SelectCell
              name="creditStatus"
              options={CREDIT_OPTIONS}
            />
          }
        >
          <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: `${credit.tone}.dark` }}>
            {credit.label}
          </Typography>
        </DataRow>
        <DataRow
          editing={editing}
          label="Circularss"
          value={saved.circularss ? 'Sí pertenece' : 'No pertenece'}
          input={
            <SwitchCell
              name="circularss"
              on="Sí pertenece"
              off="No pertenece"
            />
          }
        />
        <DataRow
          editing={editing}
          label="Link del circular"
          input={
            <TextCell
              name="circularssUrl"
              placeholder="https://..."
            />
          }
        >
          {saved.circularssUrl ? <RowLink href={saved.circularssUrl} /> : undefined}
        </DataRow>
      </Rows>
    </ProfileCard>
  );
}
