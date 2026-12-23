'use client';

import {
  onboardingService,
  type OnboardingStore,
  type OnboardingUser,
} from '@/services/onboarding.service';
import { Autocomplete, Button, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FlowActions, FlowGrid, FlowSection } from './flow-section';
import { useOnboardingActions } from './onboarding-context';

export default function LinkedStore() {
  const context = useOnboardingActions();
  const [query, setQuery] = useState('');
  const [store, setStore] = useState<OnboardingStore | null>(null);
  const [owner, setOwner] = useState<OnboardingUser | null>(null);
  const [creating, setCreating] = useState(false);
  const stores = useQuery({
    queryKey: ['onboarding', 'stores', query],
    queryFn: () => onboardingService.stores(query),
    enabled: query.trim().length >= 2,
  });
  const users = useQuery({
    queryKey: ['onboarding', 'users'],
    queryFn: onboardingService.users,
    enabled: creating,
  });
  if (!context?.record) return null;
  return (
    <FlowSection
      title="Tienda en la plataforma"
      hint="Vincula este expediente con una tienda existente o crea la tienda inactiva para completar su incorporación."
    >
      {context.record.storeId ? (
        <Typography variant="body2">Tienda vinculada: {context.record.storeId}</Typography>
      ) : (
        <>
          <FlowGrid>
            <Autocomplete
              options={stores.data || []}
              value={store}
              loading={stores.isFetching}
              getOptionLabel={(s) => `${s.name} · ${s.address}`}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              onInputChange={(_, value) => setQuery(value)}
              onChange={(_, value) => setStore(value)}
              renderInput={(p) => (
                <TextField
                  {...p}
                  label="Buscar tienda existente"
                  size="small"
                />
              )}
            />
          </FlowGrid>
          {stores.isError && (
            <Typography
              variant="body2"
              color="error"
            >
              No se pudo consultar el listado de tiendas.
            </Typography>
          )}
          <FlowActions>
            <Button
              variant="outlined"
              disabled={!store || context.busy}
              onClick={() => store && void context.linkStore(store.id)}
            >
              Vincular tienda
            </Button>
            <Button
              disabled={context.busy}
              onClick={() => setCreating(!creating)}
            >
              Crear tienda nueva
            </Button>
          </FlowActions>
          {creating && (
            <>
              <Autocomplete
                options={(users.data || []).filter((u) => u.role === 'merchant')}
                value={owner}
                getOptionLabel={(u) => `${u.name} · ${u.email}`}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                onChange={(_, value) => setOwner(value)}
                renderInput={(p) => (
                  <TextField
                    {...p}
                    label="Propietario registrado (merchant)"
                    size="small"
                  />
                )}
              />
              <Typography
                variant="body2"
                color="text.secondary"
              >
                La tienda se creará inactiva, sin membresía ni facturación. Selecciona un
                propietario ya registrado.
              </Typography>
              {users.isError && (
                <Typography
                  variant="body2"
                  color="error"
                >
                  No se pudo cargar el listado de propietarios.
                </Typography>
              )}
              <FlowActions>
                <Button
                  variant="contained"
                  disabled={!owner || context.busy}
                  onClick={() => owner && void context.createStore(owner.id)}
                >
                  Crear y vincular tienda
                </Button>
              </FlowActions>
            </>
          )}
        </>
      )}
    </FlowSection>
  );
}
