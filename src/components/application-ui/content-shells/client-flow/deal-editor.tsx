'use client';

import { AddRounded, DeleteOutlineRounded } from '@mui/icons-material';
import { Box, Button, IconButton, MenuItem, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { PanelCard, SectionHeader } from '../store-managment/panel-kit';
import ConcessionsPanel from './concessions-panel';
import { FlowActions } from './flow-section';
import TextField from './flow-text-field';
import ImplementationEditor from './implementation-editor';
import { amount, Deal, id, money, total } from './model';
import { useOnboardingActions } from './onboarding-context';

export type EditorProps = { deal: Deal; update: (patch: Partial<Deal>) => void; locked?: boolean };
const grid = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(auto-fit, minmax(190px, 1fr))' },
  gap: 1,
};

export function ProfileEditor({ deal: d, update, locked }: EditorProps) {
  const remote = useOnboardingActions();
  const [managerOpen, setManagerOpen] = useState(false);
  const addContact = (role: string) =>
    update({
      contacts: [...d.contacts, { id: id(), role, name: '', title: role, phone: '', email: '' }],
    });
  return (
    <Stack spacing={1.5}>
      <PanelCard>
        <SectionHeader title="Perfil del supermercado" />
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ px: 2, pt: 1.5 }}
        >
          <Box
            component="span"
            sx={{ color: 'primary.main' }}
          >
            *
          </Box>{' '}
          obligatorio para enviar la propuesta. Lo demás se puede completar después.
        </Typography>
        <Box
          sx={{
            p: 2,
            ...grid,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(3, minmax(0, 1fr))',
              lg: 'repeat(5, minmax(0, 1fr))',
            },
          }}
        >
          {(
            [
              ['name', 'Supermercado'],
              ['address', 'Dirección'],
              ['city', 'Ciudad'],
              ['state', 'Estado'],
              ['zip', 'ZIP'],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              label={label}
              required
              size="small"
              placeholder={
                {
                  name: 'Bravo Supermarkets',
                  address: '218 Dayton Ave',
                  city: 'Clifton',
                  state: 'NJ',
                  zip: '07011',
                }[key]
              }
              disabled={locked}
              value={d[key]}
              onChange={(e) => update({ [key]: e.target.value })}
            />
          ))}
          {(
            [
              ['registers', 'Número de cajas'],
              ['operating', 'Cajas operativas'],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              label={label}
              size="small"
              type="number"
              disabled={locked}
              inputProps={{ min: 0 }}
              value={d[key] || ''}
              placeholder={key === 'registers' ? 'Ej. 8' : 'Ej. 6'}
              onChange={(e) => update({ [key]: Math.floor(amount(e.target.value)) })}
            />
          ))}
        </Box>
        <Stack
          spacing={1}
          sx={{ p: 2, pt: 0 }}
        >
          <Typography variant="subtitle2">Fotos del local</Typography>
          {!d.photos.length && (
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Sin fotos todavía. Ayudan a conocer el establecimiento: el exterior y la zona de
              cajas.
            </Typography>
          )}
          <Button
            component="label"
            variant="outlined"
            disabled={locked}
            sx={{ alignSelf: 'flex-start' }}
          >
            Agregar foto del local
            <input
              hidden
              aria-label="Agregar foto del local"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void remote?.upload(file, 'photo');
                e.target.value = '';
              }}
            />
          </Button>
          <Typography
            variant="caption"
            color="text.secondary"
          >
            Máximo 8 MB. Las fotos se guardan de forma privada en el expediente.
          </Typography>
          <Stack
            direction="row"
            gap={1}
            flexWrap="wrap"
          >
            {d.photos.map((photo) => (
              <Box key={photo.id}>
                <Box
                  component="img"
                  src={photo.src || undefined}
                  alt={photo.name}
                  sx={{ width: 100, height: 75, objectFit: 'cover', borderRadius: 1 }}
                />
                <IconButton
                  disabled={locked}
                  aria-label={`Quitar ${photo.name}`}
                  onClick={() => update({ photos: d.photos.filter((p) => p.id !== photo.id) })}
                >
                  <DeleteOutlineRounded />
                </IconButton>
              </Box>
            ))}
          </Stack>
        </Stack>
      </PanelCard>
      <PanelCard>
        <SectionHeader title="Ejecutivo comercial" />
        <Box sx={{ p: 2, ...grid }}>
          <TextField
            label="Nombre"
            required
            size="small"
            disabled={locked}
            value={d.seller}
            onChange={(e) => update({ seller: e.target.value })}
          />
          <TextField
            label="Correo"
            type="email"
            required
            size="small"
            disabled={locked}
            value={d.sellerEmail}
            onChange={(e) => update({ sellerEmail: e.target.value })}
          />
        </Box>
      </PanelCard>
      <PanelCard>
        <SectionHeader title="Contactos clave" />
        <Stack
          spacing={2}
          sx={{ p: 2 }}
        >
          {d.contacts.map((c) => (
            <Box
              key={c.id}
              sx={grid}
            >
              <TextField
                select
                label="Rol"
                size="small"
                disabled={locked}
                value={c.role}
                onChange={(e) =>
                  update({
                    contacts: d.contacts.map((x) =>
                      x.id === c.id ? { ...x, role: e.target.value } : x
                    ),
                  })
                }
              >
                {['Dueño', 'Manager turno mañana', 'Manager turno tarde', 'Contadora', 'Otro'].map(
                  (role) => (
                    <MenuItem
                      key={role}
                      value={role}
                    >
                      {role}
                    </MenuItem>
                  )
                )}
              </TextField>
              {(['name', 'title', 'phone', 'email'] as const).map((key, i) => (
                <TextField
                  key={key}
                  required={key !== 'title'}
                  size="small"
                  label={['Nombre', 'Cargo', 'Teléfono', 'Correo'][i]}
                  type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                  disabled={locked}
                  value={c[key] || ''}
                  onChange={(e) =>
                    update({
                      contacts: d.contacts.map((x) =>
                        x.id === c.id ? { ...x, [key]: e.target.value } : x
                      ),
                    })
                  }
                />
              ))}
              <Button
                disabled={locked || d.contacts.length === 1}
                color="error"
                onClick={() => update({ contacts: d.contacts.filter((x) => x.id !== c.id) })}
              >
                Quitar contacto
              </Button>
            </Box>
          ))}
          <Stack
            direction="row"
            gap={0.8}
            flexWrap="wrap"
          >
            <Button
              size="small"
              variant="outlined"
              disabled={locked}
              startIcon={<AddRounded />}
              onClick={() => addContact('Dueño')}
            >
              Dueño
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={locked}
              startIcon={<AddRounded />}
              aria-expanded={managerOpen}
              onClick={() => setManagerOpen(!managerOpen)}
            >
              Manager
            </Button>
            {managerOpen &&
              ['Manager turno mañana', 'Manager turno tarde'].map((role) => (
                <Button
                  key={role}
                  size="small"
                  disabled={locked}
                  onClick={() => addContact(role)}
                >
                  {role}
                </Button>
              ))}
            <Button
              size="small"
              variant="outlined"
              disabled={locked}
              startIcon={<AddRounded />}
              onClick={() => addContact('Contadora')}
            >
              Contadora
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={locked}
              startIcon={<AddRounded />}
              onClick={() => addContact('Otro')}
            >
              Otro contacto
            </Button>
          </Stack>
        </Stack>
      </PanelCard>
    </Stack>
  );
}

export function QuoteEditor({ deal, update, locked }: EditorProps) {
  const remote = useOnboardingActions();
  if (locked)
    return (
      <Stack spacing={1.5}>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          La cotización quedó aceptada y bloqueada. Total aceptado: <b>{money(total(deal))}</b>.
        </Typography>
        <ConcessionsPanel deal={deal} />
      </Stack>
    );
  return (
    <Stack spacing={1.5}>
      <ProfileEditor
        deal={deal}
        update={update}
        locked={locked}
      />
      <ImplementationEditor
        deal={deal}
        update={update}
        locked={locked}
      />
      <FlowActions>
        <Button
          variant="outlined"
          disabled={!remote?.config?.email || remote.busy || deal.step !== 0}
          onClick={() => void remote?.email('proposal')}
        >
          Enviar propuesta por correo
        </Button>
        {!remote?.config?.email && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            El envío por correo requiere configurar el servicio de email.
          </Typography>
        )}
      </FlowActions>
    </Stack>
  );
}
