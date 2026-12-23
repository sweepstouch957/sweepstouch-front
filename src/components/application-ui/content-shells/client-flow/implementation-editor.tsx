import { DeleteOutlineRounded, ExpandMoreRounded } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  IconButton,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import ConcessionsPanel from './concessions-panel';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import TextField from './flow-text-field';
import { amount, CATALOG, FEE_DEFAULTS, id, Item, money, price, total } from './model';
import { useOnboardingActions } from './onboarding-context';

export default function ImplementationEditor({ deal: d, update, locked }: EditorProps) {
  const remote = useOnboardingActions();
  const standards = d.feeStandards || FEE_DEFAULTS;
  const [more, setMore] = useState(false);
  const change = (item: Item, patch: Partial<Item>) =>
    update({ items: d.items.map((i) => (i.id === item.id ? { ...i, ...patch } : i)) });
  const add = (name: string, standard: number) =>
    update({
      items: [
        ...d.items,
        { id: id(), name, standard, qty: 1, price: standard, reason: '', until: '' },
      ],
    });
  return (
    <Stack spacing={1.5}>
      <FlowSection
        title="Implementación"
        hint="Equipamiento que necesita la tienda."
      >
        {!d.items.length && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Sin equipos todavía.
          </Typography>
        )}
        {d.items.map((item) => {
          const mode = item.price === item.standard ? 'std' : item.price === 0 ? 'free' : 'adj';
          return (
            <Stack
              key={item.id}
              spacing={1}
              sx={{ borderBottom: 1, borderColor: 'divider', pb: 1.5 }}
            >
              <FlowGrid>
                <TextField
                  select
                  label="Tipo"
                  size="small"
                  disabled={locked}
                  value={CATALOG.some((c) => c.name === item.name) ? item.name : 'Otro'}
                  onChange={(e) => {
                    const found = CATALOG.find((c) => c.name === e.target.value);
                    change(item, {
                      name: found?.name || 'Artículo libre',
                      standard: found ? d.priceList[found.name] ?? found.price : 0,
                      price: found ? d.priceList[found.name] ?? found.price : 0,
                    });
                  }}
                >
                  {[...CATALOG.map((c) => c.name), 'Otro'].map((name) => (
                    <MenuItem
                      key={name}
                      value={name}
                    >
                      {name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Descripción"
                  size="small"
                  disabled={locked}
                  value={item.name}
                  onChange={(e) => change(item, { name: e.target.value })}
                />
                <TextField
                  label="Cant."
                  size="small"
                  type="number"
                  disabled={locked}
                  inputProps={{ min: 0, step: 1 }}
                  value={item.qty}
                  onChange={(e) => change(item, { qty: Math.floor(amount(e.target.value)) })}
                />
                <Stack justifyContent="center">
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Total
                  </Typography>
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                  >
                    {money(item.qty * price(item))}
                  </Typography>
                </Stack>
                <IconButton
                  aria-label="Quitar artículo"
                  disabled={locked}
                  onClick={() => update({ items: d.items.filter((i) => i.id !== item.id) })}
                >
                  <DeleteOutlineRounded />
                </IconButton>
              </FlowGrid>
              <FlowGrid>
                <TextField
                  label="Cobro"
                  select
                  size="small"
                  disabled={locked}
                  value={mode}
                  onChange={(e) =>
                    change(item, {
                      price:
                        e.target.value === 'std'
                          ? item.standard
                          : e.target.value === 'free'
                            ? 0
                            : item.standard * 0.9,
                    })
                  }
                >
                  {[
                    ['std', 'Se cobra'],
                    ['free', 'No se cobra'],
                    ['adj', 'Importe ajustado'],
                  ].map(([value, label]) => (
                    <MenuItem
                      key={value}
                      value={value}
                    >
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Precio estándar (c/u)"
                  size="small"
                  type="number"
                  disabled={locked || CATALOG.some((c) => c.name === item.name)}
                  value={item.standard}
                  onChange={(e) => change(item, { standard: amount(e.target.value) })}
                />
                <TextField
                  label="Precio a cobrar (c/u)"
                  size="small"
                  type="number"
                  disabled={locked || mode !== 'adj'}
                  inputProps={{ min: 0, step: 'any' }}
                  value={item.price}
                  onChange={(e) => change(item, { price: amount(e.target.value) })}
                />
              </FlowGrid>
              {item.price !== item.standard && (
                <FlowGrid>
                  <TextField
                    label="Motivo"
                    required
                    size="small"
                    disabled={locked}
                    value={item.reason}
                    onChange={(e) => change(item, { reason: e.target.value })}
                  />
                  <TextField
                    label="Vence"
                    required
                    size="small"
                    type="date"
                    disabled={locked}
                    value={item.until}
                    onChange={(e) => change(item, { until: e.target.value })}
                  />
                </FlowGrid>
              )}
            </Stack>
          );
        })}
        <FlowActions>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Agregar:
          </Typography>
          {CATALOG.slice(0, more ? CATALOG.length : 3).map((c) => (
            <Button
              key={c.name}
              size="small"
              variant="outlined"
              disabled={locked}
              onClick={() => add(c.name, d.priceList[c.name] ?? c.price)}
            >
              + {c.name}
            </Button>
          ))}
          {more && (
            <Button
              size="small"
              disabled={locked}
              onClick={() => add('Artículo libre', 0)}
            >
              + Artículo libre
            </Button>
          )}
          <Button
            size="small"
            onClick={() => setMore(!more)}
          >
            {more ? 'Ver menos' : 'Ver más'}
          </Button>
        </FlowActions>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          El precio estándar sale de la lista de precios. Cualquier concesión pide motivo y fecha de
          vencimiento.
        </Typography>
        <FlowGrid>
          <TextField
            label="Descuento especial ($)"
            type="number"
            size="small"
            disabled={locked}
            value={d.discount || ''}
            inputProps={{ min: 0 }}
            onChange={(e) => update({ discount: amount(e.target.value) })}
          />
          <TextField
            label="Texto del descuento"
            size="small"
            disabled={locked}
            value={d.discountLabel}
            onChange={(e) => update({ discountLabel: e.target.value })}
          />
        </FlowGrid>
        {d.discount > 0 && (
          <FlowGrid>
            <TextField
              label="Motivo del descuento"
              required
              size="small"
              disabled={locked}
              value={d.discountReason}
              onChange={(e) => update({ discountReason: e.target.value })}
            />
            <TextField
              label="Vence el descuento"
              required
              size="small"
              type="date"
              disabled={locked}
              value={d.discountUntil}
              onChange={(e) => update({ discountUntil: e.target.value })}
            />
          </FlowGrid>
        )}
        <FlowGrid>
          {(
            [
              ['weekly', 'Cuota semanal'],
              ['optin', 'Opt-ins'],
              ['sms', 'SMS por mensaje'],
              ['mms', 'MMS por mensaje'],
            ] as const
          ).map(([key, label]) => (
            <Stack
              key={key}
              spacing={1}
            >
              <TextField
                label={label}
                size="small"
                type="number"
                disabled={locked}
                inputProps={{ min: 0, step: 'any' }}
                value={d[key]}
                onChange={(e) => update({ [key]: amount(e.target.value) })}
              />
              {d[key] !== standards[key] && (
                <>
                  <TextField
                    label="Motivo de la tarifa modificada"
                    required
                    size="small"
                    disabled={locked}
                    value={d.feeTerms[key]?.reason || ''}
                    onChange={(e) =>
                      update({
                        feeTerms: {
                          ...d.feeTerms,
                          [key]: { until: d.feeTerms[key]?.until || '', reason: e.target.value },
                        },
                      })
                    }
                  />
                  <TextField
                    label="Vence"
                    required
                    size="small"
                    type="date"
                    disabled={locked}
                    value={d.feeTerms[key]?.until || ''}
                    onChange={(e) =>
                      update({
                        feeTerms: {
                          ...d.feeTerms,
                          [key]: { reason: d.feeTerms[key]?.reason || '', until: e.target.value },
                        },
                      })
                    }
                  />
                </>
              )}
            </Stack>
          ))}
        </FlowGrid>
        <TextField
          label="Nota en la cotización"
          multiline
          minRows={2}
          disabled={locked}
          value={d.notes}
          onChange={(e) => update({ notes: e.target.value })}
        />
        <FlowActions>
          <Typography variant="body2">
            Precio estándar {money(d.items.reduce((sum, i) => sum + i.qty * i.standard, 0))}
          </Typography>
          <Typography
            variant="subtitle2"
            fontWeight={700}
          >
            Total {money(total(d))}
          </Typography>
        </FlowActions>
      </FlowSection>
      <ConcessionsPanel deal={d} />
      <Accordion
        disableGutters
        elevation={0}
        sx={{ border: 1, borderColor: 'divider', borderRadius: 2, '&:before': { display: 'none' } }}
      >
        <AccordionSummary expandIcon={<ExpandMoreRounded />}>
          <Typography
            variant="subtitle2"
            fontWeight={700}
          >
            Lista de precios estándar · base de todas las cotizaciones
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          {remote?.config?.canManagePrices && (
            <FlowActions>
              <Button
                variant="outlined"
                disabled={locked || remote.busy}
                onClick={() => void remote.publishPrices()}
              >
                Publicar lista para nuevas cotizaciones
              </Button>
            </FlowActions>
          )}
          <FlowGrid>
            {Object.entries(d.priceList).map(([key, value]) => (
              <TextField
                key={key}
                label={key}
                size="small"
                type="number"
                inputProps={{ min: 0, step: 'any' }}
                disabled={locked}
                value={value}
                onChange={(e) =>
                  update({ priceList: { ...d.priceList, [key]: amount(e.target.value) } })
                }
              />
            ))}
          </FlowGrid>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            Los cambios se usan en los artículos nuevos de este expediente; los existentes conservan
            su precio estándar.
          </Typography>
        </AccordionDetails>
      </Accordion>
    </Stack>
  );
}
