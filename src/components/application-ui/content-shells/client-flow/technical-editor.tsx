import { onboardingService } from '@/services/onboarding.service';
import { Autocomplete, Button, TextField as MuiTextField, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { StatusPill } from '../store-managment/panel-kit';
import type { EditorProps } from './deal-editor';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import TextField from './flow-text-field';
import { useOnboardingActions } from './onboarding-context';

export const RESPONSIBLE_AREAS = [
  'Propuesta',
  'Contrato',
  'Instalación',
  'Facturación',
  'Audiencia',
  'Campaña',
];
export default function TechnicalEditor({ deal: d, update }: EditorProps) {
  const remote = useOnboardingActions();
  const users = useQuery({
    queryKey: ['onboarding', 'users'],
    queryFn: onboardingService.users,
    enabled: Boolean(remote),
  });
  return (
    <Stack spacing={1.5}>
      <FlowSection
        title="Responsables de la cuenta"
        hint="Aparecen en la ficha técnica."
      >
        <FlowGrid>
          {RESPONSIBLE_AREAS.filter((area) => area !== 'Facturación').map((area) =>
            remote ? (
              <Autocomplete
                key={area}
                options={(users.data || []).filter(
                  (u) => !['merchant', 'cashier', 'promotor'].includes(u.role)
                )}
                loading={users.isFetching}
                value={users.data?.find((u) => u.id === d.responsibleIds?.[area]) || null}
                getOptionLabel={(u) => u.name || u.email}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                onChange={(_, user) =>
                  update({
                    responsibles: { ...d.responsibles, [area]: user?.name || '' },
                    responsibleIds: { ...d.responsibleIds, [area]: user?.id || '' },
                  })
                }
                renderInput={(p) => (
                  <MuiTextField
                    {...p}
                    label={area}
                    size="small"
                  />
                )}
              />
            ) : (
              <TextField
                key={area}
                label={area}
                size="small"
                placeholder="Nombre"
                value={d.responsibles[area] || (area === 'Propuesta' ? d.seller : '')}
                onChange={(e) =>
                  update({ responsibles: { ...d.responsibles, [area]: e.target.value } })
                }
              />
            )
          )}
        </FlowGrid>
      </FlowSection>
      <FlowSection
        title="Trato especial"
        hint="Los descuentos y sus vencimientos se toman de la propuesta. Explica aquí los acuerdos que no sean descuentos."
      >
        <TextField
          label="Motivo del trato especial"
          multiline
          minRows={2}
          placeholder="Ej. cuenta piloto para la zona de Paterson"
          value={d.special}
          onChange={(e) => update({ special: e.target.value })}
        />
      </FlowSection>
      <FlowSection title="Cierre de la cuenta nueva">
        {d.step === 7 ? (
          <>
            <StatusPill
              label="Cuenta cerrada"
              tone="success"
            />
            <Typography variant="body2">La cuenta está en gestión continua.</Typography>
          </>
        ) : (
          <>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {d.started
                ? 'El programa ya inició. Cierra la etapa de cuenta nueva para pasar la cuenta a gestión continua.'
                : 'La cuenta nueva se cierra con el inicio del programa (pestaña Campaña).'}
            </Typography>
            <FlowActions>
              <Button
                variant="contained"
                disabled={!d.started}
                onClick={() =>
                  update({
                    step: 7,
                    history: [...d.history, 'Cuenta nueva cerrada; pasó a gestión continua.'],
                  })
                }
              >
                Cerrar cuenta nueva → gestión continua
              </Button>
            </FlowActions>
          </>
        )}
      </FlowSection>
    </Stack>
  );
}
