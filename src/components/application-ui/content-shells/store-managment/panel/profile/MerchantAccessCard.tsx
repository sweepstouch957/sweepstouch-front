'use client';

import ConfirmDialog from '@/components/base/confirm-dialog';
import Autorenew from '@mui/icons-material/Autorenew';
import CheckRounded from '@mui/icons-material/CheckRounded';
import ContentCopyOutlined from '@mui/icons-material/ContentCopyOutlined';
import PersonAddRounded from '@mui/icons-material/PersonAddRounded';
import VpnKeyRounded from '@mui/icons-material/VpnKeyRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { PanelCard, panelDivider, SectionHeader } from '../../panel-kit';
import type { MerchantAccess } from './use-merchant-access';

/** Mensaje del resultado del backfill, por acción. */
const BACKFILL_ALERT: Record<string, string> = {
  created_user: 'merchantAccess.alertCreated',
  updated_existing_merchant: 'merchantAccess.alertSynced',
  updated_merchant_no_phone_due_conflict: 'merchantAccess.alertSyncedNoPhone',
  attached_store_updated_role_accessCode_email_and_password: 'merchantAccess.alertAttached',
  conflict_store_already_taken: 'merchantAccess.alertConflict',
  none: 'merchantAccess.alertNoChanges',
};

const alertSx = { borderRadius: 2, py: 0 };
const actionSx = { borderRadius: 2, textTransform: 'none' as const };

const spinner = (
  <CircularProgress
    size={14}
    color="inherit"
  />
);

/* ── Credencial: valor monoespaciado + copiar ─────────────────────────────
   Cada fila va separada por una línea: son datos que se copian de a uno, y el
   separador ayuda a no equivocarse de fila. */
function Credential({
  label,
  value,
  placeholder,
  helper,
  onCopy,
}: {
  label: string;
  /** Lo que se muestra y lo que se copia: siempre el mismo dato. */
  value: string;
  /** Texto cuando no hay valor que copiar. */
  placeholder?: string;
  helper?: string;
  onCopy: (value: string, label: string) => void;
}) {
  return (
    <Box
      sx={(t) => ({
        py: 1.15,
        '&:not(:last-of-type)': { borderBottom: `1px solid ${panelDivider(t)}` },
      })}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
      >
        <Typography
          sx={{ width: 88, flexShrink: 0, fontSize: 11, fontWeight: 600, color: 'text.disabled' }}
        >
          {label}
        </Typography>
        <Typography
          component="span"
          sx={{
            flex: 1,
            minWidth: 0,
            fontFamily: value ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
            fontSize: 12.5,
            fontWeight: 650,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: value ? 'text.primary' : 'text.disabled',
          }}
          title={value}
        >
          {value || placeholder || '—'}
        </Typography>
        <Tooltip title={`Copiar ${label}`}>
          <span>
            <IconButton
              size="small"
              aria-label={`Copiar ${label}`}
              onClick={() => onCopy(value, label)}
              disabled={!value}
              sx={{ color: 'primary.main' }}
            >
              <ContentCopyOutlined sx={{ fontSize: 14 }} />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
      {helper && (
        <Typography
          sx={{ display: 'block', pl: '96px', fontSize: 10.5, mt: -0.25, color: 'text.disabled' }}
        >
          {helper}
        </Typography>
      )}
    </Box>
  );
}

/** Acceso del merchant: credenciales para copiar y alta/sincronización del usuario. */
export default function MerchantAccessCard({
  access,
  slug,
}: {
  access: MerchantAccess;
  slug: string;
}) {
  const { t } = useTranslation();
  const [confirmingRegenerate, setConfirmingRegenerate] = useState(false);
  const { merchantUser, credentials, backfillResult } = access;

  const copy = async (text: string, message: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error(t('merchantAccess.copyError'));
    }
  };
  const copyField = (value: string, label: string) =>
    copy(value, t('merchantAccess.fieldCopied', { field: label }));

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
      t('merchantAccess.copiedAll')
    );

  return (
    <PanelCard>
      <SectionHeader
        icon={<VpnKeyRounded sx={{ fontSize: 18, color: 'text.secondary' }} />}
        title="Acceso del merchant"
        action={
          <Tooltip title={t('merchantAccess.copyAll')}>
            <span>
              <IconButton
                size="small"
                aria-label={t('merchantAccess.copyAll')}
                onClick={copyAll}
                disabled={!merchantUser}
              >
                <ContentCopyOutlined sx={{ fontSize: 16 }} />
              </IconButton>
            </span>
          </Tooltip>
        }
      />
      <Stack
        spacing={1.25}
        sx={{ p: { xs: 2, sm: 2.25 } }}
      >
        <Credential
          label="Slug"
          value={slug}
          onCopy={copyField}
        />

        {access.isLoading && (
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            py={0.5}
          >
            <CircularProgress size={13} />
            <Typography
              variant="caption"
              color="text.secondary"
            >
              {t('merchantAccess.loading')}
            </Typography>
          </Stack>
        )}

        {!access.isLoading && !merchantUser && (
          <>
            <Alert
              severity={access.isError ? 'error' : 'info'}
              sx={alertSx}
            >
              {t(access.isError ? 'merchantAccess.loadUserError' : 'merchantAccess.noUser')}
            </Alert>
            {!access.storeHasAccessCode && !backfillResult && (
              <Alert
                severity="warning"
                icon={<WarningAmberRounded fontSize="small" />}
                sx={alertSx}
              >
                {t('merchantAccess.noAccessCodePrefix')} <strong>accessCode</strong>;{' '}
                {t('merchantAccess.noAccessCodeSuffix')}
              </Alert>
            )}
            {backfillResult && (
              <Alert
                severity={
                  backfillResult.action === 'conflict_store_already_taken' ? 'warning' : 'success'
                }
                sx={{ ...alertSx, fontSize: 12 }}
              >
                {BACKFILL_ALERT[backfillResult.action ?? ''] &&
                  t(BACKFILL_ALERT[backfillResult.action ?? ''])}
                {backfillResult.email && (
                  <Typography
                    variant="caption"
                    display="block"
                  >
                    Email: {backfillResult.email}
                  </Typography>
                )}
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
              variant="contained"
              size="small"
              fullWidth
              disableElevation
              startIcon={access.isCreating ? spinner : <PersonAddRounded />}
              disabled={access.isCreating}
              onClick={access.createMerchant}
              sx={{ ...actionSx, fontWeight: 700 }}
            >
              {access.isCreating
                ? t('merchantAccess.creating')
                : access.storeHasAccessCode
                  ? t('merchantAccess.createMerchantUser')
                  : t('merchantAccess.generateAccessCodeAndCreate')}
            </Button>
          </>
        )}

        {merchantUser && (
          <>
            <Credential
              label={t('merchantAccess.website')}
              value={credentials.website}
              onCopy={copyField}
            />
            <Credential
              label={t('merchantAccess.phoneUsername')}
              value={credentials.phone}
              onCopy={copyField}
            />
            {/* Se copia lo mismo que se ve. Sin contraseña conocida no hay nada que copiar. */}
            <Credential
              label={t('merchantAccess.password')}
              value={credentials.password}
              placeholder="••••••••"
              helper={t('merchantAccess.passwordSecurityHelper')}
              onCopy={copyField}
            />
            <Credential
              label="Código de acceso"
              value={credentials.accessCode}
              onCopy={copyField}
            />

            {(!merchantUser.accessCode || !access.storeHasAccessCode) && (
              <Button
                variant="outlined"
                size="small"
                fullWidth
                startIcon={access.isCreating ? spinner : <CheckRounded />}
                disabled={access.isCreating}
                onClick={access.createMerchant}
                sx={{ ...actionSx, mt: 0.5 }}
              >
                {access.isCreating
                  ? t('merchantAccess.syncing')
                  : t('merchantAccess.generateAccessCodeAndSync')}
              </Button>
            )}

            {access.looksLikeCashier && (
              <>
                <Alert
                  severity="warning"
                  icon={<WarningAmberRounded fontSize="small" />}
                  sx={{ ...alertSx, fontSize: 12, mt: 0.5 }}
                >
                  {t('merchantAccess.exCashierWarning', { code: credentials.accessCode })}
                </Alert>
                <Button
                  variant="outlined"
                  color="error"
                  size="small"
                  fullWidth
                  startIcon={access.isRegenerating ? spinner : <Autorenew />}
                  disabled={access.isRegenerating}
                  onClick={() => setConfirmingRegenerate(true)}
                  sx={actionSx}
                >
                  {access.isRegenerating
                    ? t('merchantAccess.regenerating')
                    : t('merchantAccess.regenerateMerchantUser')}
                </Button>
              </>
            )}
          </>
        )}
      </Stack>

      <ConfirmDialog
        open={confirmingRegenerate}
        onClose={() => setConfirmingRegenerate(false)}
        onConfirm={() => {
          setConfirmingRegenerate(false);
          access.regenerateMerchant();
        }}
        loading={access.isRegenerating}
        severity="error"
        title={t('merchantAccess.regenerateMerchantUser')}
        description={t('merchantAccess.regenerateConfirm')}
        confirmLabel={t('merchantAccess.regenerateMerchantUser')}
      />
    </PanelCard>
  );
}
