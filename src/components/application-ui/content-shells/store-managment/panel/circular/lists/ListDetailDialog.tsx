'use client';

/**
 * Detalle de una lista: quién, cuándo vence y qué lleva. Desde acá se valida entera o
 * sólo lo que el cliente sí compró (casillas), se corre la vigencia a la fecha que haga
 * falta y se reabre una mal validada.
 */
import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AdminShoppingList } from '@/services/shopping-lists.service';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { parsePriceNum } from '../domain/prices';
import { fmtDate, money } from '../shared';
import { listStatus } from './constants';
import { expiryText } from './ListRow';

type Item = AdminShoppingList['items'][number];

type Props = {
  list: AdminShoppingList | null;
  onClose: () => void;
  onValidate: (l: AdminShoppingList, picked?: string[]) => void;
  onReopen: (l: AdminShoppingList) => void;
  onExtend: (l: AdminShoppingList) => void;
  onSetExpiry: (l: AdminShoppingList, expiresAtIso: string) => void;
  savingExpiry: boolean;
};

/** ISO → valor de <input type="datetime-local"> en hora local. */
const toLocalInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

type ExpiryValues = { expiry: string };

/** "Guardar" sólo se prende si la fecha cambió: observa el campo acá, sin repintar el diálogo. */
function ExpirySubmit({
  control,
  saved,
  saving,
}: {
  control: Control<ExpiryValues>;
  saved: string;
  saving: boolean;
}) {
  const expiry = useWatch({ control, name: 'expiry' });
  return (
    <Button
      type="submit"
      disabled={!expiry || expiry === saved || saving}
      sx={{ ...kitButton.outline, flexShrink: 0 }}
    >
      {saving ? 'Guardando…' : 'Guardar'}
    </Button>
  );
}

/** Vigencia editable de la lista. */
function ExpiryForm({
  expiresAt,
  saving,
  onSave,
}: {
  expiresAt?: string | null;
  saving: boolean;
  onSave: (expiresAtIso: string) => void;
}) {
  const saved = toLocalInput(expiresAt);
  const { register, control, handleSubmit } = useForm<ExpiryValues>({
    defaultValues: { expiry: saved },
  });
  const { ref, ...field } = register('expiry');
  return (
    <Stack
      component="form"
      onSubmit={handleSubmit((v) => {
        if (v.expiry) onSave(new Date(v.expiry).toISOString());
      })}
      direction="row"
      gap={1}
      alignItems="flex-start"
    >
      <TextField
        {...field}
        inputRef={ref}
        size="small"
        type="datetime-local"
        label="Vence"
        InputLabelProps={{ shrink: true }}
        helperText={expiresAt ? `Hoy: ${expiryText(expiresAt)}` : undefined}
        fullWidth
      />
      <ExpirySubmit
        control={control}
        saved={saved}
        saving={saving}
      />
    </Stack>
  );
}

/** Un producto de la lista: casilla para validar (o el resultado, si ya se validó). */
function ItemRow({
  item: it,
  validated,
  wasDone,
  checked,
  onToggle,
}: {
  item: Item;
  validated: boolean;
  wasDone: boolean;
  checked: boolean;
  onToggle: (name: string) => void;
}) {
  return (
    <Stack
      component={validated ? 'div' : 'label'}
      direction="row"
      alignItems="center"
      gap={1.25}
      sx={{ px: 2.5, py: 1, cursor: validated ? 'default' : 'pointer' }}
    >
      {validated ? (
        <CheckCircleRoundedIcon
          fontSize="small"
          sx={{ color: wasDone ? 'success.main' : 'action.disabled' }}
          titleAccess={wasDone ? 'Validado en caja' : 'No se validó'}
        />
      ) : (
        <Checkbox
          size="small"
          checked={checked}
          onChange={() => onToggle(it.name)}
          sx={{ p: 0.25 }}
        />
      )}
      <Box
        sx={{
          width: 40,
          height: 40,
          flexShrink: 0,
          borderRadius: 1.5,
          bgcolor: 'action.hover',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {it.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={it.imageUrl}
            alt=""
            loading="lazy"
            width={40}
            height={40}
            style={{ objectFit: 'contain' }}
          />
        )}
      </Box>
      <Box
        flex={1}
        minWidth={0}
      >
        <Typography
          variant="body2"
          fontWeight={600}
          sx={{ overflowWrap: 'anywhere' }}
        >
          {it.quantity > 1 ? `${it.quantity} × ` : ''}
          {it.name}
        </Typography>
        {(it.category || it.unit) && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            {[it.category, it.unit].filter(Boolean).join(' · ')}
          </Typography>
        )}
      </Box>
      <Typography
        variant="body2"
        sx={{
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          fontWeight: 600,
        }}
      >
        {it.price || '—'}
      </Typography>
    </Stack>
  );
}

/**
 * Contenido del diálogo. Se monta con cada lista (y cuando el servidor trae otra vigencia):
 * las casillas y la fecha arrancan de sus datos, sin un efecto que las resincronice.
 */
function ListDetail({
  list,
  onClose,
  onValidate,
  onReopen,
  onExtend,
  onSetExpiry,
  savingExpiry,
}: Props & { list: AdminShoppingList }) {
  const { items } = list;
  const validated = list.status === 'validated';
  const done = useMemo(
    () => new Set((list.validatedItems ?? []).map((n) => n.toLowerCase())),
    [list.validatedItems]
  );

  // La caja valida por NOMBRE: dos renglones con el mismo nombre se marcan y desmarcan juntos
  // (antes, con un nombre repetido, "todo marcado" nunca daba verdadero).
  const names = useMemo(() => [...new Set(items.map((it) => it.name))], [items]);
  // Casillas: arrancan todas marcadas (lo normal es validar todo).
  const [picked, setPicked] = useState(() => new Set(names));
  const toggle = (name: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const total = items.reduce((sum, it) => sum + parsePriceNum(it.price) * (it.quantity || 1), 0);
  const allPicked = picked.size === names.length;
  const pickedRows = items.filter((it) => picked.has(it.name)).length;
  const status = listStatus(list);

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1.5}
        >
          <Box minWidth={0}>
            <Typography
              noWrap
              sx={{ fontSize: 15, fontWeight: 700 }}
            >
              {list.customerName || 'Sin nombre'}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {list.customerPhone || '—'} ·{' '}
              <span style={{ fontFamily: 'monospace' }}>{list.qrCode}</span>
            </Typography>
          </Box>
          <StatusPill
            label={status.label}
            tone={status.tone}
          />
        </Stack>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{ p: 0 }}
      >
        {/* Fechas y vigencia editable */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          gap={2}
          sx={{ px: 2.5, py: 2 }}
        >
          <Box flex={1}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary' }}>
              Creada
            </Typography>
            <Typography variant="body2">{fmtDate(list.createdAt)}</Typography>
            {validated && (
              <Typography
                variant="body2"
                color="success.main"
                fontWeight={600}
                sx={{ mt: 0.5 }}
              >
                Validada el {fmtDate(list.validatedAt)} · ganó {list.pointsAwarded || 0} puntos
              </Typography>
            )}
          </Box>
          {!validated && (
            <Box flex={1.3}>
              <ExpiryForm
                expiresAt={list.expiresAt}
                saving={savingExpiry}
                onSave={(iso) => onSetExpiry(list, iso)}
              />
            </Box>
          )}
        </Stack>
        <Divider />

        {/* Productos */}
        {items.length ? (
          <Stack divider={<Divider flexItem />}>
            {items.map((it, i) => (
              <ItemRow
                key={`${it.name}-${i}`}
                item={it}
                validated={validated}
                wasDone={done.has(it.name.toLowerCase())}
                checked={picked.has(it.name)}
                onToggle={toggle}
              />
            ))}
            <Stack
              direction="row"
              justifyContent="space-between"
              sx={{ px: 2.5, py: 1.25, bgcolor: 'action.hover' }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {items.length} productos · total aproximado
              </Typography>
              <Typography
                variant="body2"
                fontWeight={800}
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {money(total)}
              </Typography>
            </Stack>
          </Stack>
        ) : (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ p: 2.5 }}
          >
            La lista no tiene productos.
          </Typography>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.5, gap: 0.5 }}>
        <Button
          onClick={onClose}
          sx={{ ...kitButton.outline, mr: 'auto' }}
        >
          Cerrar
        </Button>
        {validated ? (
          <Button
            onClick={() => onReopen(list)}
            sx={kitButton.outline}
          >
            Reabrir
          </Button>
        ) : (
          <>
            <Button
              onClick={() => onExtend(list)}
              sx={kitButton.outline}
            >
              +24 h
            </Button>
            <Button
              disabled={!picked.size}
              onClick={() => onValidate(list, allPicked ? undefined : [...picked])}
              sx={kitButton.primary}
            >
              {allPicked ? 'Validar todo' : `Validar ${pickedRows} de ${items.length}`}
            </Button>
          </>
        )}
      </DialogActions>
    </>
  );
}

export default function ListDetailDialog(props: Props) {
  const { list, onClose } = props;
  return (
    <Dialog
      open={!!list}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      {list && (
        <ListDetail
          // Otra lista, u otra vigencia traída del servidor: casillas y fecha empiezan de cero.
          key={`${list.qrCode}|${list.expiresAt ?? ''}`}
          {...props}
          list={list}
        />
      )}
    </Dialog>
  );
}
