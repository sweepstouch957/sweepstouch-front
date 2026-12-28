'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import {
  Alert,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { cardButton, InfoRow, ProfileCard, RowLink, Rows } from './profile-card';
import type { MerchantAccess } from './use-merchant-access';

/** Qué pasó al crear o sincronizar el usuario, dicho en simple. */
const BACKFILL_MESSAGE: Record<string, string> = {
  created_user: 'Usuario creado.',
  updated_existing_merchant: 'Usuario sincronizado con la tienda.',
  updated_merchant_no_phone_due_conflict:
    'Usuario actualizado, pero sin teléfono: ese número ya lo usa otro usuario.',
  attached_store_updated_role_accessCode_email_and_password:
    'Se vinculó a la tienda un usuario que ya existía.',
  conflict_store_already_taken: 'Ya hay otro usuario asignado a esta tienda.',
  none: 'No hubo cambios.',
};

const alertSx = { borderRadius: '10px', py: 0, fontSize: 12.5 };

const spinner = (
  <CircularProgress
    size={13}
    color="inherit"
  />
);

/** Un dato de acceso con su botón de copiar. Se copia lo mismo que se ve. */
function Credential({
  label,
  value,
  empty,
  link = false,
  onCopy,
}: {
  label: string;
  value: string;
  /** Texto cuando no hay valor que copiar. */
  empty?: string;
  /** El dato es una dirección web: se puede abrir. */
  link?: boolean;
  onCopy: (value: string, label: string) => void;
}) {
  if (!value)
    return (
      <InfoRow
        label={label}
        empty={empty}
      />
    );

  return (
    <InfoRow label={label}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="flex-end"
        gap={0.5}
      >
        {link ? (
          <RowLink href={value} />
        ) : (
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 600,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              overflowWrap: 'anywhere',
            }}
          >
            {value}
          </Typography>
        )}
        <Tooltip title={`Copiar ${label.toLowerCase()}`}>
          <IconButton
            size="small"
            aria-label={`Copiar ${label.toLowerCase()}`}
            onClick={() => onCopy(value, label)}
            sx={{ color: 'primary.main', flexShrink: 0 }}
          >
            <ContentCopyRounded sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>
      </Stack>
    </InfoRow>
  );
}

/** Avisos y botones que van bajo las filas, con el mismo margen que ellas. */
function Block({ children }: { children: ReactNode }) {
  return (
    <Stack
      gap={1}
      alignItems="flex-start"
      sx={{ px: 2.25, py: 1.25 }}
    >
      {children}
    </Stack>
  );
}

/** Acceso del merchant: credenciales para copiar y alta/sincronización del usuario. */
export default function MerchantAccessCard({ access }: { access: MerchantAccess }) {
  const { t } = useTranslation();
  const [confirmingRegenerate, setConfirmingRegenerate] = useState(false);
  const { merchantUser, credentials, backfillResult } = access;

  const copy = async (text: string, message: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error('No se pudo copiar.');
    }
  };
  const copyField = (value: string, label: string) => copy(value, `${label}: copiado`);

  /** Bloque para mandar por WhatsApp. La contraseña sólo va si de verdad se conoce. */
  const copyAll = () =>
    copy(
      [
        t('merchantAccess.copyWelcome'),
        t('merchantAccess.copyIntro'),
        t('merchantAccess.copyKeepSafe'),
        '',
        t('merchantAccess.copyWebsiteLabel'),
        credentials.website,
        '',
        t('merchantAccess.copyPhoneLabel'),
        credentials.phone || t('merchantAccess.notAvailable'),
        '',
        t('merchantAccess.copyPasswordLabel'),
        credentials.password || t('merchantAccess.passwordUnavailableCopy'),
        '',
        t('merchantAccess.copyAccessCodeLabel'),
        credentials.accessCode || t('merchantAccess.notAvailable'),
        '',
        t('merchantAccess.copySecurityWarning'),
      ].join('\n'),
      'Accesos copiados: ya puedes pegarlos en el chat de la tienda.'
    );

  const missingCode = !merchantUser?.accessCode || !access.storeHasAccessCode;

  return (
    <ProfileCard
      title="Acceso del merchant"
      hint="Con esto entra la tienda a su panel."
      action={
        <Button
          onClick={copyAll}
          disabled={!merchantUser}
          sx={cardButton.outline}
        >
          Copiar accesos
        </Button>
      }
    >
      <Rows>
        {access.isLoading && (
          <InfoRow
            label="Usuario"
            empty="Consultando el acceso…"
          />
        )}

        {!access.isLoading && !merchantUser && (
          <Block>
            <Alert
              severity={access.isError ? 'error' : 'info'}
              sx={alertSx}
            >
              {access.isError
                ? 'No se pudo consultar el usuario de la tienda.'
                : 'Esta tienda todavía no tiene usuario para entrar a su panel.'}
            </Alert>
            {!access.storeHasAccessCode && !backfillResult && (
              <Alert
                severity="warning"
                sx={alertSx}
              >
                La tienda no tiene código de acceso: se crea uno junto con el usuario.
              </Alert>
            )}
            {backfillResult && (
              <Alert
                severity={
                  backfillResult.action === 'conflict_store_already_taken' ? 'warning' : 'success'
                }
                sx={alertSx}
              >
                {BACKFILL_MESSAGE[backfillResult.action ?? ''] ?? 'Listo.'}
                {backfillResult.email && ` Email: ${backfillResult.email}`}
              </Alert>
            )}
            {access.createError && (
              <Alert
                severity="error"
                sx={alertSx}
              >
                {access.createError}
              </Alert>
            )}
            <Button
              startIcon={access.isCreating ? spinner : undefined}
              disabled={access.isCreating}
              onClick={access.createMerchant}
              sx={cardButton.primary}
            >
              {access.isCreating ? 'Creando…' : 'Crear usuario del merchant'}
            </Button>
          </Block>
        )}

        {merchantUser && (
          <>
            <Credential
              label="Usuario"
              value={credentials.phone}
              empty="Sin teléfono"
              onCopy={copyField}
            />
            {/* Sólo se ve si el servidor la acaba de devolver; guardada, ya no se puede leer. */}
            <Credential
              label="Contraseña"
              value={credentials.password}
              empty="No se puede ver, por seguridad"
              onCopy={copyField}
            />
            <Credential
              label="Código de acceso"
              value={credentials.accessCode}
              empty="Sin código"
              onCopy={copyField}
            />
            <Credential
              label="Panel del merchant"
              value={credentials.website}
              link
              onCopy={copyField}
            />

            {(missingCode || access.looksLikeCashier) && (
              <Block>
                {missingCode && (
                  <Button
                    startIcon={access.isCreating ? spinner : undefined}
                    disabled={access.isCreating}
                    onClick={access.createMerchant}
                    sx={cardButton.outline}
                  >
                    {access.isCreating ? 'Sincronizando…' : 'Crear código de acceso y sincronizar'}
                  </Button>
                )}
                {access.looksLikeCashier && (
                  <>
                    <Alert
                      severity="warning"
                      sx={alertSx}
                    >
                      Este usuario se creó por error a partir de una cajera (código{' '}
                      {credentials.accessCode}). Regenerarlo devuelve esa cajera y crea un usuario
                      nuevo para la tienda.
                    </Alert>
                    <Button
                      color="error"
                      startIcon={access.isRegenerating ? spinner : undefined}
                      disabled={access.isRegenerating}
                      onClick={() => setConfirmingRegenerate(true)}
                      sx={{ ...cardButton.outline, color: 'error.main' }}
                    >
                      {access.isRegenerating ? 'Regenerando…' : 'Regenerar usuario del merchant'}
                    </Button>
                  </>
                )}
              </Block>
            )}
          </>
        )}
      </Rows>

      <ConfirmDialog
        open={confirmingRegenerate}
        onClose={() => setConfirmingRegenerate(false)}
        onConfirm={() => {
          setConfirmingRegenerate(false);
          access.regenerateMerchant();
        }}
        loading={access.isRegenerating}
        severity="error"
        title="Regenerar usuario del merchant"
        description="Esto devuelve la cajera original a su rol y crea un usuario nuevo para la tienda. ¿Continuar?"
        confirmLabel="Regenerar usuario"
      />
    </ProfileCard>
  );
}
