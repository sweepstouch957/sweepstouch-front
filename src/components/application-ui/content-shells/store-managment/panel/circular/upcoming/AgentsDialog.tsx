'use client';

/**
 * «Revisar otra vez con IA»: la IA vuelve a mirar un flyer que todavía no salió. Se monta al abrir
 * (`{group && <AgentsDialog/>}`): el form arranca con sus valores por defecto cada vez.
 */
import type { UpcomingGroup } from '@/services/circular';
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { fmtDay, type AgentsOptions } from './utils';

function AgentCheck({
  field,
  defaultChecked,
  disabled,
  label,
}: {
  field: UseFormRegisterReturn;
  defaultChecked: boolean;
  disabled: boolean;
  label: ReactNode;
}) {
  const { ref, ...rest } = field;
  return (
    <FormControlLabel
      sx={{ alignItems: 'flex-start', ml: 0, mt: 1 }}
      control={
        <Checkbox
          {...rest}
          inputRef={ref}
          defaultChecked={defaultChecked}
          disabled={disabled}
          sx={{ mt: -0.5 }}
        />
      }
      label={<Typography variant="body2">{label}</Typography>}
    />
  );
}

export default function AgentsDialog({
  group,
  pending,
  onClose,
  onSubmit,
}: {
  group: UpcomingGroup;
  pending: boolean;
  onClose: () => void;
  onSubmit: (values: AgentsOptions) => void;
}) {
  // Un flyer de supermercado trae 80–120 productos y la primera lectura suele sacar 30–40:
  // la segunda pasada (Yuno, por secciones) es lo primero que hay que correr.
  const defaultValues: AgentsOptions = { missing: true, photos: false };
  const { register, handleSubmit } = useForm<AgentsOptions>({ defaultValues });

  return (
    <Dialog
      open
      onClose={pending ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ component: 'form', onSubmit: handleSubmit(onSubmit) }}
    >
      <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>Revisar otra vez con IA</DialogTitle>
      <DialogContent>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {`${group.items.length} productos leídos del ${fmtDay(
            group.day
          )}. Un flyer de supermercado suele traer 80–120.`}
        </Typography>
        <AgentCheck
          field={register('missing')}
          defaultChecked={defaultValues.missing}
          disabled={pending}
          label={
            <>
              <b>Buscar productos que falten.</b> Vuelve a leer el flyer por secciones y suma los
              que la primera lectura se saltó. Lo que ya está no se toca.
            </>
          }
        />
        <Typography
          variant="body2"
          sx={{ mt: 1.5 }}
        >
          <b>Siempre:</b> compara precios, nombres y letra chica con el flyer. Lo seguro lo corrige
          sola; lo dudoso queda en Ajustes → «Avanzado · agentes de IA» para decidir.
        </Typography>
        <AgentCheck
          field={register('photos')}
          defaultChecked={defaultValues.photos}
          disabled={pending}
          label={
            <>
              <b>Rehacer todas las fotos.</b> Busca cada producto en su página del flyer (tarda
              varios minutos). Si sólo son una o dos, mejor toca el producto y elige «La foto no
              es: buscar otra».
            </>
          }
        />
      </DialogContent>
      <DialogActions>
        <Button
          onClick={onClose}
          disabled={pending}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={pending}
        >
          {pending ? 'Empezando…' : 'Revisar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
