// app/components/stores/StoreInfo.tsx
'use client';

import { MERCHANT_ORIGIN, linktreeUrl, merchantSwitchUrl } from 'src/utils/sweepstouch-urls';

import ConfirmDialog from '@/components/base/confirm-dialog';
import { BUSINESS_TYPE_META } from '@/components/audience/business-types';
import { useStoreEditor } from '@/hooks/pages/useStoreEditor';
import { usersApi } from '@/mocks/users';
import { merchantService } from '@/services/merchant.service';
import { Store } from '@/services/store.service';
import { uploadCampaignImage, uploadPdfToS3 } from '@/services/upload.service';
import {
  AddCircle,
  Autorenew,
  BadgeRounded,
  CalendarMonthOutlined,
  CheckRounded,
  CloudUpload,
  ContentCopyOutlined,
  DescriptionRounded,
  Delete,
  Facebook,
  Instagram,
  LanguageRounded,
  LinkRounded,
  LocationOnRounded,
  MonitorHeartRounded,
  PauseCircleRounded,
  PersonAddRounded,
  PictureAsPdf,
  SaveRounded,
  SensorsRounded,
  StorefrontRounded,
  VpnKeyRounded,
  WarningAmberRounded,
} from '@mui/icons-material';
import {
  Alert,
  alpha,
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  CircularProgress,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Popover,
  Snackbar,
  Stack,
  TextField,
  Switch,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import React, { useState } from 'react';
import { DateRange } from 'react-date-range';
import { useTranslation } from 'react-i18next';
import { campaignClient } from '@/services/campaing.service';
import CampaignRounded from '@mui/icons-material/CampaignRounded';
import PaymentsRounded from '@mui/icons-material/PaymentsRounded';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import TabletAndroidRounded from '@mui/icons-material/TabletAndroidRounded';
import {
  EmptyBlock,
  Field,
  FieldGrid,
  KpiCard,
  KpiRow,
  panelDivider,
  PanelCard,
  SectionHeader,
  StatusPill,
} from '../application-ui/content-shells/store-managment/panel-kit';
import StoreKioskCard from '../application-ui/composed-blocks/kiosk';
import StoreHeader from '../application-ui/headings/store/store-create';
import StoreMap from '../application-ui/map/store-map';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN as string;
const DEFAULT_MERCHANT_PASSWORD = 'ABC123';

const formatAge = (iso?: string | null) => {
  if (!iso) return '—';
  const start = new Date(iso);
  if (Number.isNaN(start.getTime())) return '—';
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;
  const years = Math.floor(months / 12);
  const rem = Math.max(0, months % 12);
  return `${years}a ${rem}m`;
};

const toInputDate = (value: any): string => {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d?.getTime?.())) return '';
  return d.toISOString().slice(0, 10);
};

const safeDateLabel = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'MMM dd, yyyy');
};

// Cashier accessCode format (e.g. "fab25i35"). If the store's merchant has one of these,
// it's really a cashier whose role got flipped by the old backfill bug.
const CASHIER_CODE_RX = /^[a-z]{3}\d{2}i\d{2}$/i;

const MERCHANT_PASSWORD_KEYS = new Set([
  'password',
  'tempPassword',
  'plainPassword',
  'merchantPassword',
  'accessPassword',
  'temporaryPassword',
]);

const isCopyableCredential = (value: string) => {
  const trimmed = value.trim();
  return (
    Boolean(trimmed) &&
    !trimmed.startsWith('$2a$') &&
    !trimmed.startsWith('$2b$') &&
    !trimmed.startsWith('$2y$')
  );
};

const getCredentialValue = (source: any, keys: Set<string>): string => {
  if (!source || typeof source !== 'object') return '';

  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && isCopyableCredential(value)) return value.trim();
  }

  for (const [key, value] of Object.entries(source)) {
    const lowerKey = key.toLowerCase();
    if (/hash|salt/.test(lowerKey)) continue;
    if (value && typeof value === 'object') {
      const nested = getCredentialValue(value, keys);
      if (nested) return nested;
    }
  }

  return '';
};

const MEMBERSHIP_LABEL: Record<string, string> = {
  semanal: 'Semanal',
  mensual: 'Mensual',
  especial: 'Especial',
  none: 'No paga',
};

const TYPE_LABEL: Record<string, string> = { elite: 'Elite', basic: 'Basic', free: 'Free' };

/**
 * Rubro del negocio. `TYPE_LABEL` de arriba es el PLAN (elite/basic/free): son
 * dos campos distintos y hay que poder cargar los dos. Sin esto el panel no
 * sabía si un cliente era un súper, un restaurante o un gimnasio, y el cruce
 * por zona del dashboard de audiencia tenía que adivinarlo por el nombre.
 *
 * Las etiquetas salen del mismo mapa que usa el dashboard: dos listas de
 * rubros se desincronizan el día que se agregue uno.
 */
const BUSINESS_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(BUSINESS_TYPE_META).map(([k, v]) => [k, v.label])
);

const PAYMENT_LABEL: Record<string, string> = {
  card: 'Tarjeta',
  check: 'Check',
  central_billing: 'Central Billing',
  quickbooks: 'QuickBooks',
  ach: 'ACH',
  wire: 'Wire',
  cash: 'Efectivo',
};

const CREDIT_LABEL: Record<string, { label: string; tone: 'success' | 'warning' | 'error' }> = {
  ok: { label: 'Al día', tone: 'success' },
  delinquent: { label: 'Moroso', tone: 'warning' },
  suspended: { label: 'Suspendido', tone: 'error' },
};

const CONTACT_TYPE_LABEL: Record<string, string> = {
  manager: 'Gerente',
  owner: 'Dueño',
  secretary: 'Secretaria',
  assistant: 'Asistente',
  other: 'Otro',
};

/** Las tarjetas que se pueden abrir a editar, de a una por vez. */
type SeccionId =
  | 'identidad'
  | 'ubicacion'
  | 'plan'
  | 'mensajeria'
  | 'contactos'
  | 'kiosko'
  | 'contratos'
  | 'pausas';

/* ── Campo de la ficha: se lee, y cuando la sección abre se escribe ────────
   La misma celda en los dos modos. Reemplazarla por un formulario aparte
   movía todo de lugar al entrar a editar y había que volver a buscar el dato. */
function DataField({
  editing,
  label,
  value,
  empty,
  mono,
  span,
  input,
}: {
  editing: boolean;
  label: string;
  value?: React.ReactNode;
  empty?: string;
  mono?: boolean;
  span?: number;
  input: React.ReactNode;
}) {
  if (!editing)
    return (
      <Field
        label={label}
        value={value}
        empty={empty}
        mono={mono}
        span={span}
      />
    );
  return (
    <Field
      label={label}
      span={span}
    >
      {input}
    </Field>
  );
}

/** Input sin caja: dentro de la rejilla, el borde de la celda ya encuadra. */
function Inp({
  ariaLabel,
  showCalendarIcon,
  value,
  onChange,
  placeholder,
  type,
  select,
  mono,
  children,
}: {
  ariaLabel?: string;
  showCalendarIcon?: boolean;
  value: any;
  onChange: (e: any) => void;
  placeholder?: string;
  type?: string;
  select?: boolean;
  mono?: boolean;
  children?: React.ReactNode;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <TextField
      variant="standard"
      fullWidth
      select={select}
      type={type}
      inputRef={inputRef}
      value={value ?? ''}
      onChange={onChange}
      placeholder={placeholder}
      inputProps={{ 'aria-label': ariaLabel }}
      InputProps={{
        endAdornment: showCalendarIcon ? (
          <InputAdornment position="end">
            <IconButton
              size="small"
              aria-label={`Abrir calendario${ariaLabel ? `: ${ariaLabel}` : ''}`}
              onClick={() => {
                const input = inputRef.current;
                if (input?.showPicker) input.showPicker();
                else input?.focus();
              }}
            >
              <CalendarMonthOutlined fontSize="small" />
            </IconButton>
          </InputAdornment>
        ) : undefined,
        sx: {
          fontSize: 14,
          fontWeight: 650,
          ...(showCalendarIcon ? {
            '& input::-webkit-calendar-picker-indicator': { display: 'none' },
          } : {}),
          ...(mono ? { fontFamily: 'ui-monospace, Menlo, monospace' } : {}),
        },
      }}
      InputLabelProps={type === 'date' ? { shrink: true } : undefined}
    >
      {children}
    </TextField>
  );
}

/**
 * Vocabulario visual de la página. Tres piezas, cero color decorativo:
 * el rosado del theme es el ÚNICO acento, y success/warning/error se reservan
 * para estado accionable (crédito, pausa vigente, borrar).
 */

/* ── Sección: tarjeta blanca con cabecera, del Store Panel 2.0 ──────────────
   Antes era una etiqueta suelta con una regla fina; el diseño encierra cada
   bloque en su propia tarjeta, que es lo que hace que la página deje de leerse
   como un formulario largo y pase a leerse como fichas. */
function Section({
  label,
  hint,
  icon,
  count,
  action,
  children,
  sx,
}: {
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  count?: number | string;
  action?: React.ReactNode;
  children: React.ReactNode;
  sx?: any;
}) {
  return (
    <PanelCard sx={sx}>
      <SectionHeader
        icon={icon}
        title={label}
        hint={hint}
        count={count}
        action={action}
      />
      <Box sx={{ p: { xs: 2, sm: 2.25 } }}>{children}</Box>
    </PanelCard>
  );
}

/* ── Dato de solo lectura: etiqueta en versalitas y el valor debajo ──────── */
function Stat({ label, value, dot }: { label: string; value: React.ReactNode; dot?: string }) {
  return (
    <Box sx={{ px: { xs: 0, sm: 2.5 }, py: 0.25, minWidth: 0 }}>
      <Typography
        sx={{
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: 1,
          textTransform: 'uppercase',
          color: 'text.disabled',
        }}
      >
        {label}
      </Typography>
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.75}
        mt={0.4}
      >
        {dot && (
          <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: dot, flexShrink: 0 }} />
        )}
        <Typography
          fontWeight={650}
          fontSize={15}
          lineHeight={1.2}
          noWrap
        >
          {value}
        </Typography>
      </Stack>
    </Box>
  );
}

/* ── Credencial: valor monoespaciado + copiar ─────────────────────────────
   Cada fila va separada por una línea, como en el diseño: son datos que se
   copian de a uno, y el separador ayuda a no equivocarse de fila. */
function Credential({
  label,
  value,
  copyValue,
  onCopy,
  helper,
  mask,
}: {
  label: string;
  value: string;
  copyValue?: string;
  onCopy: (v: string, label: string) => void;
  helper?: string;
  mask?: boolean;
}) {
  const target = copyValue ?? value;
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
            fontFamily: mask ? 'inherit' : 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 12.5,
            fontWeight: 650,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: value ? 'text.primary' : 'text.disabled',
          }}
          title={value}
        >
          {value || '—'}
        </Typography>
        <Tooltip title={`Copiar ${label}`}>
          <span>
            <IconButton
              size="small"
              aria-label={`Copiar ${label}`}
              onClick={() => onCopy(target, label)}
              disabled={!target}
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

/* ── Fila de lista (contratos, pausas): sin card anidada ──────── */
function ListRow({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return (
    <Box
      sx={(t) => ({
        py: 1.5,
        borderTop: first ? 'none' : `1px solid ${panelDivider(t)}`,
      })}
    >
      {children}
    </Box>
  );
}

function EmptyLine({ children }: { children: React.ReactNode }) {
  return (
    <Typography
      color="text.disabled"
      sx={{ fontSize: 12.5, py: 1.5 }}
    >
      {children}
    </Typography>
  );
}

/* ── Main component ──────────────────────────────────────────── */
export default function StoreInfo({ store }: { store: Store }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [zoom, setZoom] = useState(12);
  const [backfillResult, setBackfillResult] = useState<any>(null);

  const {
    form,
    setForm,
    edit,
    setEdit,
    saving,
    snack,
    setSnack,
    hasCoords,
    lng,
    lat,
    onMapClick,
    onMarkerDragEnd,
    handleChange,
    handleSave,
    handleCancel,
    kioskUrl,
  } = useStoreEditor(store);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  async function handlePickStorePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const { url } = await uploadCampaignImage(file, 'store-photos');
      setForm((s: any) => ({ ...s, storePhoto: url }));
      setSnack({ open: true, msg: 'Foto lista. Guarda los cambios para aplicarla.', type: 'success' });
    } catch {
      setSnack({ open: true, msg: 'No se pudo subir la foto.', type: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  }

  // Pause History local states
  const [newPauseStart, setNewPauseStart] = useState('');
  const [newPauseEnd, setNewPauseEnd] = useState('');
  const [newPauseReason, setNewPauseReason] = useState('');

  // Local states for Pause Date Range picker Popover
  const [pauseRangeAnchor, setPauseRangeAnchor] = useState<HTMLElement | null>(null);
  const [isIndefinitePause, setIsIndefinitePause] = useState(false);
  const [pauseRangeState, setPauseRangeState] = useState([
    {
      startDate: new Date(),
      endDate: new Date(),
      key: 'selection',
    },
  ]);

  const handleOpenPauseRange = (e: React.MouseEvent<HTMLElement>) => {
    setPauseRangeAnchor(e.currentTarget);
  };
  const handleClosePauseRange = () => {
    setPauseRangeAnchor(null);
  };
  const handleApplyPauseRange = () => {
    const sel = pauseRangeState[0];
    const startStr = format(sel.startDate, 'yyyy-MM-dd');
    const endStr = isIndefinitePause ? '' : format(sel.endDate, 'yyyy-MM-dd');
    setNewPauseStart(startStr);
    setNewPauseEnd(endStr);
    handleClosePauseRange();
  };

  // Contracts local states
  const [uploadingContract, setUploadingContract] = useState(false);
  const [newContractSignedAt, setNewContractSignedAt] = useState('');

  const handleAddPause = () => {
    if (!newPauseStart) return;
    const item = {
      startDate: newPauseStart,
      endDate: newPauseEnd || null,
      reason: newPauseReason.trim(),
    };
    setForm((s: any) => ({
      ...s,
      pauseHistory: [...(s.pauseHistory || []), item],
    }));
    setNewPauseStart('');
    setNewPauseEnd('');
    setNewPauseReason('');
    setIsIndefinitePause(false);
    setPauseRangeState([
      {
        startDate: new Date(),
        endDate: new Date(),
        key: 'selection',
      },
    ]);
  };

  const actualizarContacto = (index: number, campo: string, valor: string) => {
    setForm((s: any) => ({
      ...s,
      contactInfo: (s.contactInfo || []).map((c: any, i: number) =>
        i === index ? { ...c, [campo]: valor } : c
      ),
    }));
  };

  const agregarContacto = () => {
    setForm((s: any) => ({
      ...s,
      contactInfo: [...(s.contactInfo || []), { type: 'other', name: '', phone: '' }],
    }));
  };

  const quitarContacto = (index: number) => {
    setForm((s: any) => ({
      ...s,
      contactInfo: (s.contactInfo || []).filter((_: any, i: number) => i !== index),
    }));
  };

  const handleRemovePause = (index: number) => {
    setForm((s: any) => ({
      ...s,
      pauseHistory: (s.pauseHistory || []).filter((_: any, i: number) => i !== index),
    }));
  };

  const handleContractUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setSnack((s: any) => ({ open: true, msg: 'Solo se permiten archivos PDF', type: 'error' }));
      return;
    }
    try {
      setUploadingContract(true);
      const res = await uploadPdfToS3(file);
      if (res.ok) {
        const item = {
          fileName: file.name,
          fileUrl: res.url,
          uploadedAt: new Date().toISOString(),
          signedAt: newContractSignedAt || null,
        };
        setForm((s: any) => ({
          ...s,
          contracts: [...(s.contracts || []), item],
        }));
        setNewContractSignedAt('');
        setSnack((s: any) => ({
          open: true,
          msg: 'Contrato subido y vinculado correctamente.',
          type: 'success',
        }));
      } else {
        setSnack((s: any) => ({ open: true, msg: 'No se pudo subir el archivo.', type: 'error' }));
      }
    } catch (err: any) {
      const apiMsg = err?.response?.data?.message || err?.response?.data?.error;
      const status = err?.response?.status;
      const msg = apiMsg
        ? `Error ${status ? `(${status}) ` : ''}${apiMsg}`
        : 'Error al subir contrato. Verifica las credenciales AWS y el bucket S3.';
      setSnack((s: any) => ({ open: true, msg, type: 'error' }));
    } finally {
      setUploadingContract(false);
    }
  };

  const handleRemoveContract = (index: number) => {
    setForm((s: any) => ({
      ...s,
      contracts: (s.contracts || []).filter((_: any, i: number) => i !== index),
    }));
  };

  const handleContractSignedAtChange = (index: number, val: string) => {
    setForm((s: any) => {
      const copy = [...(s.contracts || [])];
      copy[index] = { ...copy[index], signedAt: val || null };
      return { ...s, contracts: copy };
    });
  };

  /**
   * Campañas enviadas por esta tienda. Es el único de los cuatro KPIs que no
   * viene en el objeto `store`, así que sale del servicio que ya existe —el
   * mismo que alimenta la pantalla de Campañas— en vez de un endpoint nuevo.
   */
  const { data: campaignStats, isLoading: loadingCampaignStats } = useQuery({
    queryKey: ['store-campaign-stats', store._id],
    enabled: Boolean(store?._id),
    staleTime: 1000 * 60 * 5,
    queryFn: () => campaignClient.getFilterStats({ storeId: String(store._id) }),
  });

  const {
    data: merchantUser,
    isLoading: loadingMerchant,
    isError: errorMerchant,
  } = useQuery({
    queryKey: ['store-merchant-user', store._id],
    enabled: Boolean(store?._id),
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const users = await usersApi.searchUsers({ store: String(store._id) });
      if (!Array.isArray(users) || users.length === 0) return null;
      const merchant = users.find((u: any) => String(u.role || '').toLowerCase() === 'merchant');
      return (merchant || users[0]) as any;
    },
  });

  const hasAccessCode = Boolean((store as any)?.accessCode);

  const createMerchantMutation = useMutation({
    mutationFn: async () => {
      // Backend auto-generates accessCode if the store doesn't have one
      return merchantService.backfillFromStore(store._id);
    },
    onSuccess: (data) => {
      setBackfillResult(data);
      queryClient.invalidateQueries({ queryKey: ['store-merchant-user', store._id] });
      queryClient.invalidateQueries({ queryKey: ['store', store._id] });
      queryClient.invalidateQueries({ queryKey: ['store-detail'] });
      const msgs: Record<string, string> = {
        created_user: t('merchantAccess.createdUser'),
        updated_existing_merchant: t('merchantAccess.updatedMerchant'),
        updated_merchant_no_phone_due_conflict: t('merchantAccess.updatedNoPhoneConflict'),
        attached_store_updated_role_accessCode_email_and_password: t('merchantAccess.attachedUser'),
        conflict_store_already_taken: t('merchantAccess.conflictStoreTaken'),
      };
      setSnack({
        open: true,
        msg:
          msgs[data?.action] ||
          t('merchantAccess.completedAction', { action: data?.action || 'ok' }),
        type: data?.action === 'conflict_store_already_taken' ? 'info' : 'success',
      });
    },
    onError: (err: any) => {
      setBackfillResult(null);
      setSnack({
        open: true,
        msg: err?.response?.data?.error || t('merchantAccess.createUserError'),
        type: 'error',
      });
    },
  });

  const regenerateMerchantMutation = useMutation({
    mutationFn: async () => {
      return merchantService.regenerateMerchant(store._id);
    },
    onSuccess: (data) => {
      setBackfillResult(null);
      queryClient.invalidateQueries({ queryKey: ['store-merchant-user', store._id] });
      queryClient.invalidateQueries({ queryKey: ['store', store._id] });
      queryClient.invalidateQueries({ queryKey: ['store-detail'] });
      const restored = data?.restoredCashier;
      const msg =
        data?.action === 'merchant_not_ex_cashier'
          ? data?.message || t('merchantAccess.notExCashier')
          : restored
            ? t('merchantAccess.regeneratedWithCashier', { code: restored.accessCode })
            : t('merchantAccess.regenerated');
      setSnack({
        open: true,
        msg,
        type: data?.action === 'merchant_not_ex_cashier' ? 'info' : 'success',
      });
    },
    onError: (err: any) => {
      setSnack({
        open: true,
        msg: err?.response?.data?.error || t('merchantAccess.regenerateError'),
        type: 'error',
      });
    },
  });

  const [regenConfirmOpen, setRegenConfirmOpen] = useState(false);

  const handleRegenerate = () => setRegenConfirmOpen(true);

  const handleRegenerateConfirmed = () => {
    setRegenConfirmOpen(false);
    regenerateMerchantMutation.mutate();
  };

  const merchantWebsite = MERCHANT_ORIGIN.replace(/^https?:\/\//, '');
  const merchantPassword = getCredentialValue(
    { merchantUser, backfillResult, store },
    MERCHANT_PASSWORD_KEYS
  );
  const merchantPhone = merchantUser?.phoneNumber || '';
  const merchantAccessCode = merchantUser?.accessCode || (store as any)?.accessCode || '';
  const storeSlug = form?.slug || (store as any)?.slug || '';
  // Merchant whose accessCode is really a cashier's → offer to regenerate.
  const merchantLooksLikeCashier = Boolean(
    merchantUser?.accessCode && CASHIER_CODE_RX.test(String(merchantUser.accessCode))
  );

  const copyText = async (text: string, msg: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setSnack({ open: true, msg, type: 'success' });
    } catch {
      setSnack({ open: true, msg: t('merchantAccess.copyError'), type: 'error' });
    }
  };

  const copyField = (value: string, label: string) =>
    copyText(value, t('merchantAccess.fieldCopied', { field: label }));

  const merchantAccessCopy = [
    t('merchantAccess.copyWelcome'),
    t('merchantAccess.copyIntro'),
    t('merchantAccess.copyKeepSafe'),
    '',
    t('merchantAccess.copyWebsiteLabel'),
    merchantWebsite,
    '',
    t('merchantAccess.copyPhoneLabel'),
    merchantPhone || t('merchantAccess.notAvailable'),
    '',
    t('merchantAccess.copyPasswordLabel'),
    DEFAULT_MERCHANT_PASSWORD,
    '',
    t('merchantAccess.copyAccessCodeLabel'),
    merchantAccessCode || t('merchantAccess.notAvailable'),
    '',
    t('merchantAccess.copySecurityWarning'),
  ].join('\n');

  /* Estado de la tienda — el único lugar donde el color codifica algo */
  const statusMeta = (() => {
    const s = form.status || (form.active ? 'active' : 'inactive');
    if (s === 'active') return { label: 'Activa', color: theme.palette.success.main };
    if (s === 'suspended') return { label: 'Suspendida', color: theme.palette.warning.main };
    if (s === 'cancelled') return { label: 'Cancelada', color: theme.palette.error.main };
    return { label: 'Inactiva', color: theme.palette.text.disabled };
  })();

  const contracts = form.contracts || [];

  /**
   * Los cuatro chequeos de "Salud de la tienda" del diseño. Nada de esto pide
   * datos nuevos: cruza lo que la pantalla ya cargó. Cada línea dice el hecho,
   * no la regla — "sin contrato firmado" se entiende; "contractStatus: false" no.
   */
  const tabletsInstaladas = store.equipment?.length ?? store.equipmentTotal ?? 0;
  const campanasEnviadas = campaignStats?.total ?? 0;
  const contactos = (form as any).contactInfo || [];
  const chequeosSalud = [
    {
      ok: tabletsInstaladas > 0,
      texto: tabletsInstaladas > 0
        ? `${tabletsInstaladas} tablet${tabletsInstaladas === 1 ? '' : 's'} registrada${tabletsInstaladas === 1 ? '' : 's'}`
        : 'Sin tablets registradas',
      area: 'Equipos',
    },
    {
      ok: campanasEnviadas > 0,
      texto: campanasEnviadas > 0
        ? `${campanasEnviadas.toLocaleString()} campañas enviadas`
        : 'Todavía sin campañas',
      area: 'Campañas',
    },
    {
      ok: contracts.length > 0,
      texto: contracts.length > 0
        ? `${contracts.length} contrato${contracts.length === 1 ? '' : 's'} en archivo`
        : 'Sin contrato firmado en archivo',
      area: 'Contratos',
    },
    {
      // Mismo dato que la tarjeta Contactos: el teléfono/email de la tienda no dice a quién llamar.
      ok: contactos.length > 0,
      texto: contactos.length > 0
        ? `${contactos.length} contacto${contactos.length === 1 ? '' : 's'} registrado${contactos.length === 1 ? '' : 's'}`
        : 'Sin dueño ni gerente de contacto',
      area: 'Contacto',
    },
  ];
  const pendientesSalud = chequeosSalud.filter((c) => !c.ok).length;
  const pauses = form.pauseHistory || [];

  /* ── Edición por sección ──────────────────────────────────────────────────
     La página se lee como ficha y cada tarjeta se abre sola. Antes un botón
     flotante ponía TODO en modo formulario a la vez: para corregir un teléfono
     había que ver los cuarenta campos de la tienda. El patch que se manda
     sigue siendo igual de chico, porque el hook compara contra el original. */
  const [editing, setEditing] = useState<SeccionId | null>(null);
  const enEdicion = (id: SeccionId) => editing === id;

  const abrirEdicion = (id: SeccionId) => {
    setEditing(id);
    setEdit(true);
  };

  /* El hook baja `edit` al guardar bien y al cancelar: esa es la señal de
     cierre, y así una sección no se queda abierta si el guardado falla. */
  React.useEffect(() => {
    if (!edit) setEditing(null);
  }, [edit]);

  const botonSeccion = {
    height: 29,
    px: 1.5,
    borderRadius: '9px',
    textTransform: 'none' as const,
    fontWeight: 700,
    fontSize: 12,
  };

  /** Editar, o Guardar/Cancelar cuando la sección está abierta. */
  const accionSeccion = (id: SeccionId) =>
    enEdicion(id) ? (
      <Stack
        direction="row"
        gap={0.75}
      >
        <Button
          size="small"
          onClick={handleCancel}
          disabled={saving}
          sx={{ ...botonSeccion, color: 'text.secondary' }}
        >
          Cancelar
        </Button>
        <Button
          size="small"
          variant="contained"
          disableElevation
          onClick={handleSave}
          disabled={saving}
          startIcon={
            saving ? (
              <CircularProgress
                size={13}
                color="inherit"
              />
            ) : (
              <SaveRounded sx={{ fontSize: 16 }} />
            )
          }
          sx={botonSeccion}
        >
          Guardar
        </Button>
      </Stack>
    ) : (
      <Button
        size="small"
        variant="outlined"
        onClick={() => abrirEdicion(id)}
        // Una sección a la vez: dos abiertas comparten un solo `form` y el
        // Cancelar de una descartaría lo escrito en la otra.
        disabled={Boolean(editing)}
        sx={{ ...botonSeccion, color: 'text.secondary', borderColor: 'divider' }}
      >
        Editar
      </Button>
    );

  const linktreeHref = linktreeUrl(storeSlug);

  /** Los enlaces que la tienda enseña al cliente. Los que faltan se ven, en
      punteado: un hueco visible se llena; uno invisible no existe. */
  const publicLinks = [
    { key: 'linktree', label: 'Linktree', href: linktreeHref, icon: <LinkRounded sx={{ fontSize: 15, color: 'success.main' }} /> },
    { key: 'facebook', label: 'Facebook', href: form.socialLinks?.facebook || '', icon: <Facebook sx={{ fontSize: 15, color: '#1877F2' }} /> },
    { key: 'instagram', label: 'Instagram', href: form.socialLinks?.instagram || '', icon: <Instagram sx={{ fontSize: 15, color: '#E1306C' }} /> },
    { key: 'website', label: 'Website', href: form.socialLinks?.website || '', icon: <LanguageRounded sx={{ fontSize: 15, color: 'text.disabled' }} /> },
  ];

  const credito = CREDIT_LABEL[(form as any).creditStatus || 'ok'] ?? CREDIT_LABEL.ok;

  /** Por qué la tienda no está activa. Cada estado guarda su motivo aparte, así
      que el campo escribe en la clave del estado vigente. */
  const claveMotivo =
    form.status === 'suspended'
      ? 'suspendedReason'
      : form.status === 'inactive'
        ? 'inactiveReason'
        : form.status === 'cancelled'
          ? 'cancelContractReason'
          : null;
  const motivoEstado = claveMotivo ? (form as any)[claveMotivo] || '' : '';

  const remitente = form.infobipSenderId;

  const mapaTienda = (
    <StoreMap
      mapboxToken={MAPBOX_TOKEN}
      lng={lng}
      lat={lat}
      zoom={zoom}
      setZoom={setZoom}
      hasCoords={hasCoords}
      // El pin sólo se mueve con Ubicación abierta: con el panel en otra
      // sección, un clic en el mapa sería un cambio que nadie pidió.
      edit={enEdicion('ubicacion')}
      image={store.image}
      name={form.name}
      onClick={(e: any) => enEdicion('ubicacion') && onMapClick(e)}
      onMarkerDragEnd={onMarkerDragEnd}
    />
  );

  return (
    <Box sx={{ pb: { xs: 11, md: 13 } }}>
      <Card
        sx={{
          // Lienzo, no tarjeta: cada sección de adentro ya es su propia
          // tarjeta. Encerrarlas en una card grande anidaba bordes.
          overflow: 'visible',
          borderRadius: 0,
          border: 0,
          bgcolor: 'transparent',
        }}
      >
        {/* Portada: su propia tarjeta sobre el lienzo, con el resumen debajo */}
        <PanelCard
          hero
          sx={{ mb: 1.5 }}
        >
        <StoreHeader
          image={form.image}
          address={form.address}
          kioskUrl={kioskUrl}
          merchantUrl={merchantAccessCode ? merchantSwitchUrl(merchantAccessCode) : undefined}
          showQrBadge
          edit={enEdicion('identidad')}
          name={form.name}
          type={form.type}
          provider={form.provider}
          statusLabel={statusMeta.label}
          statusColor={statusMeta.color}
          // La portada es la cara de "Identidad": editarla desde acá abre esa
          // misma sección, así el nombre y la foto se tocan donde se ven.
          action={accionSeccion('identidad')}
          onNameChange={(val) => setForm((s) => ({ ...s, name: val }))}
          onImageChange={(url) => setForm((s) => ({ ...s, image: url }))}
        />

        {/* ── Resumen: sólo lectura, y sólo fuera del modo edición ──
            En edición los campos de abajo son la verdad; repetirlos arriba
            crea dos fuentes para el mismo dato. */}
        </PanelCard>

        {/* ── Los cuatro KPIs del diseño ──
            Se quedan siempre: ahora se edita de a una tarjeta, así que el
            resumen de arriba nunca compite con un formulario de página. */}
        <Box sx={{ mb: 1.5 }}>
          <KpiRow>
              <KpiCard
                icon={<PeopleAltRounded sx={{ fontSize: 17, color: 'primary.main' }} />}
                label="Audiencia opt-in"
                value={(store.customerCount ?? 0).toLocaleString()}
              />
              <KpiCard
                icon={<CampaignRounded sx={{ fontSize: 17, color: 'info.main' }} />}
                label="Campañas enviadas"
                value={
                  loadingCampaignStats ? '—' : (campaignStats?.total ?? 0).toLocaleString()
                }
                delta={
                  campaignStats?.messages
                    ? `${(campaignStats.messages.totalAudience ?? 0).toLocaleString()} alcanzadas`
                    : undefined
                }
              />
              <KpiCard
                icon={<TabletAndroidRounded sx={{ fontSize: 17, color: 'success.main' }} />}
                label="Tablets en piso"
                value={store.equipment?.length ?? store.equipmentTotal ?? 0}
                delta={MEMBERSHIP_LABEL[form.membershipType as string] ?? undefined}
              />
              <KpiCard
                icon={<PaymentsRounded sx={{ fontSize: 17, color: 'warning.main' }} />}
                label="Antigüedad"
                value={formatAge(form.startContractDate as any)}
                delta={statusMeta.label}
                tone={statusMeta.label === 'Activa' ? 'success' : 'warning'}
              />
          </KpiRow>
        </Box>

        <Grid
          container
          spacing={1.5}
        >
          {/* ── Columna principal: la ficha de la tienda ─────────── */}
          <Grid
            item
            xs={12}
            md={7}
            sx={{
              pr: { md: 1.5 },
              pb: { xs: 1.5, md: 0 },
            }}
          >
            <Stack spacing={1.5}>
              {/* ── Identidad: lo que ve el cliente ───────────── */}
              <PanelCard>
                <SectionHeader
                  icon={<BadgeRounded sx={{ fontSize: 18, color: 'primary.main' }} />}
                  title="Identidad, imagen y enlaces"
                  hint="Lo que ve el cliente"
                  action={accionSeccion('identidad')}
                />
                <FieldGrid min={190}>
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Nombre comercial"
                    value={form.name}
                    span={2}
                    input={
                      <Inp
                        value={form.name}
                        onChange={handleChange('name')}
                        placeholder="Nombre de la tienda"
                      />
                    }
                  />
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Teléfono"
                    value={form.phoneNumber}
                    input={
                      <Inp
                        value={form.phoneNumber}
                        onChange={handleChange('phoneNumber')}
                        placeholder="+1 (555) 000-0000"
                      />
                    }
                  />
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Email"
                    value={form.email}
                    input={
                      <Inp
                        value={form.email}
                        onChange={handleChange('email')}
                        type="email"
                        placeholder="tienda@correo.com"
                      />
                    }
                  />
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Foto de la tienda física"
                    span={2}
                    empty="Sin foto"
                    value={
                      form.storePhoto ? (
                        <Box
                          component="img"
                          src={form.storePhoto}
                          alt="Foto de la tienda"
                          sx={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 1.5 }}
                        />
                      ) : undefined
                    }
                    input={
                      <Stack
                        direction="row"
                        spacing={1.5}
                        alignItems="center"
                      >
                        {form.storePhoto && (
                          <Box
                            component="img"
                            src={form.storePhoto}
                            alt="Foto de la tienda"
                            sx={{ width: 96, height: 64, objectFit: 'cover', borderRadius: 1 }}
                          />
                        )}
                        <Button
                          component="label"
                          size="small"
                          variant="outlined"
                          disabled={uploadingPhoto}
                          startIcon={
                            uploadingPhoto ? <CircularProgress size={14} /> : <StorefrontRounded />
                          }
                        >
                          {form.storePhoto ? 'Cambiar foto' : 'Subir foto'}
                          <input
                            hidden
                            type="file"
                            accept="image/*"
                            onChange={handlePickStorePhoto}
                          />
                        </Button>
                        {form.storePhoto && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => setForm((s: any) => ({ ...s, storePhoto: '' }))}
                          >
                            Quitar
                          </Button>
                        )}
                      </Stack>
                    }
                  />
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Slug"
                    value={storeSlug}
                    mono
                    input={
                      <Inp
                        value={form.slug}
                        onChange={handleChange('slug')}
                        mono
                        placeholder="mi-tienda"
                      />
                    }
                  />
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Rubro"
                    value={BUSINESS_TYPE_LABEL[form.businessType as string] ?? 'Sin clasificar'}
                    input={
                      <Inp
                        select
                        value={form.businessType || 'unknown'}
                        onChange={handleChange('businessType')}
                      >
                        {Object.entries(BUSINESS_TYPE_LABEL).map(([v, l]) => (
                          <MenuItem
                            key={v}
                            value={v}
                          >
                            {l}
                          </MenuItem>
                        ))}
                      </Inp>
                    }
                  />
                  <Field label="Estado">
                    {enEdicion('identidad') ? (
                      <Inp
                        select
                        value={form.status || 'active'}
                        onChange={handleChange('status')}
                      >
                        <MenuItem value="active">Activa</MenuItem>
                        <MenuItem value="inactive">Inactiva</MenuItem>
                        <MenuItem value="suspended">Suspendida</MenuItem>
                        <MenuItem value="cancelled">Cancelada</MenuItem>
                      </Inp>
                    ) : (
                      <Box sx={{ mt: 0.25 }}>
                        <StatusPill
                          label={statusMeta.label.toUpperCase()}
                          tone={
                            statusMeta.label === 'Activa'
                              ? 'success'
                              : statusMeta.label === 'Cancelada'
                                ? 'error'
                                : statusMeta.label === 'Suspendida'
                                  ? 'warning'
                                  : 'neutral'
                          }
                        />
                      </Box>
                    )}
                  </Field>
                  <DataField
                    editing={enEdicion('identidad')}
                    label="Aniversario de la tienda"
                    value={form.aniversaryStore
                      ? safeDateLabel(`${toInputDate(form.aniversaryStore)}T12:00:00`)
                      : ''}
                    empty="Sin definir"
                    input={
                      <Inp
                        type="date"
                        value={toInputDate(form.aniversaryStore)}
                        ariaLabel="Aniversario de la tienda"
                        showCalendarIcon
                        onChange={(e) => {
                          const value = e.target.value;
                          const date = value ? new Date(`${value}T00:00:00.000Z`) : null;
                          setForm((s) => ({ ...s, aniversaryStore: date }));
                        }}
                      />
                    }
                  />
                  {/* El motivo vive pegado al estado que lo explica: separarlos
                      obligaba a recordar en qué tarjeta estaba el porqué. */}
                  {claveMotivo &&
                    (enEdicion('identidad') ? (
                      <DataField
                        editing
                        label={`Motivo · ${statusMeta.label}`}
                        span={2}
                        input={
                          <Inp
                            value={motivoEstado}
                            onChange={handleChange(claveMotivo as any)}
                            placeholder="Remodelación, deuda pendiente, cierre…"
                          />
                        }
                      />
                    ) : (
                      motivoEstado && (
                        <Field
                          label={`Motivo · ${statusMeta.label}`}
                          value={motivoEstado}
                          span={2}
                        />
                      )
                    ))}
                  <Field
                    label="Enlaces públicos"
                    span={2}
                  >
                    {enEdicion('identidad') ? (
                      <Stack
                        spacing={1}
                        sx={{ mt: 0.5 }}
                      >
                        {(['facebook', 'instagram', 'website'] as const).map((k) => (
                          <TextField
                            key={k}
                            size="small"
                            fullWidth
                            label={k === 'website' ? 'Website' : k === 'facebook' ? 'Facebook' : 'Instagram'}
                            value={form.socialLinks?.[k] || ''}
                            onChange={(e) =>
                              setForm((s: any) => ({
                                ...s,
                                socialLinks: { ...(s.socialLinks || {}), [k]: e.target.value },
                              }))
                            }
                            placeholder={k === 'website' ? 'tu-tienda.com' : `${k}.com/tu-tienda`}
                          />
                        ))}
                      </Stack>
                    ) : (
                      <Stack
                        direction="row"
                        gap={0.9}
                        useFlexGap
                        flexWrap="wrap"
                        sx={{ mt: 0.25 }}
                      >
                        {publicLinks.map((l) =>
                          l.href ? (
                            <Box
                              key={l.key}
                              component="a"
                              href={l.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.75,
                                height: 28,
                                px: 1.4,
                                borderRadius: '9px',
                                bgcolor: alpha(theme.palette.text.primary, 0.05),
                                color: 'text.secondary',
                                fontSize: 12,
                                fontWeight: 650,
                                textDecoration: 'none',
                                '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.09) },
                              }}
                            >
                              {l.icon}
                              {l.label}
                            </Box>
                          ) : (
                            <Box
                              key={l.key}
                              role="button"
                              tabIndex={0}
                              onClick={() => abrirEdicion('identidad')}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  abrirEdicion('identidad');
                                }
                              }}
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                height: 28,
                                px: 1.4,
                                borderRadius: '9px',
                                border: `1px dashed ${theme.palette.divider}`,
                                color: 'text.disabled',
                                fontSize: 12,
                                fontWeight: 650,
                                cursor: 'pointer',
                                '&:hover': { color: 'text.secondary' },
                              }}
                            >
                              + {l.label}
                            </Box>
                          )
                        )}
                      </Stack>
                    )}
                  </Field>
                </FieldGrid>
              </PanelCard>

              {/* ── Ubicación: los datos y el mapa, en la misma tarjeta ──
                  El mapa vivía en la columna lateral, lejos de la dirección
                  que describe; juntos se verifican de una mirada. */}
              <PanelCard>
                <SectionHeader
                  icon={<LocationOnRounded sx={{ fontSize: 18, color: 'secondary.main' }} />}
                  title="Ubicación"
                  hint={enEdicion('ubicacion') ? 'Haz clic en el mapa para mover el pin' : undefined}
                  action={accionSeccion('ubicacion')}
                />
                <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
                  <Box sx={{ flex: '2 1 300px', minWidth: 0 }}>
                    <FieldGrid min={135}>
                      <DataField
                        editing={enEdicion('ubicacion')}
                        label="Dirección"
                        value={form.address}
                        span={2}
                        input={
                          <Inp
                            value={form.address}
                            onChange={handleChange('address')}
                            placeholder="Calle, ciudad, estado"
                          />
                        }
                      />
                      <DataField
                        editing={enEdicion('ubicacion')}
                        label="ZIP"
                        value={form.zipCode}
                        input={
                          <Inp
                            value={form.zipCode}
                            onChange={handleChange('zipCode')}
                          />
                        }
                      />
                      <DataField
                        editing={enEdicion('ubicacion')}
                        label="Longitud"
                        value={hasCoords ? lng.toFixed(6) : ''}
                        empty="Sin pin"
                        mono
                        input={
                          <Inp
                            value={hasCoords ? lng : ''}
                            mono
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (!Number.isFinite(v)) return;
                              setForm((s: any) => ({
                                ...s,
                                location: {
                                  type: 'Point',
                                  coordinates: [v, s.location?.coordinates?.[1] ?? lat],
                                },
                              }));
                            }}
                          />
                        }
                      />
                      <DataField
                        editing={enEdicion('ubicacion')}
                        label="Latitud"
                        value={hasCoords ? lat.toFixed(6) : ''}
                        empty="Sin pin"
                        mono
                        input={
                          <Inp
                            value={hasCoords ? lat : ''}
                            mono
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (!Number.isFinite(v)) return;
                              setForm((s: any) => ({
                                ...s,
                                location: {
                                  type: 'Point',
                                  coordinates: [s.location?.coordinates?.[0] ?? lng, v],
                                },
                              }));
                            }}
                          />
                        }
                      />
                    </FieldGrid>
                  </Box>
                  <Box
                    sx={{
                      flex: '1 1 230px',
                      minWidth: { xs: '100%', sm: 210 },
                      p: 1.5,
                      borderLeft: { xs: 'none', sm: `1px solid ${panelDivider(theme)}` },
                    }}
                  >
                    <Box
                      sx={{
                        height: { xs: 180, sm: '100%' },
                        minHeight: 150,
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: `1px solid ${theme.palette.divider}`,
                      }}
                    >
                      {mapaTienda}
                    </Box>
                  </Box>
                </Box>
              </PanelCard>

                  {/* ── Plan, contrato y cobro: todo lo comercial junto ── */}
                  <PanelCard>
                    <SectionHeader
                      icon={<PaymentsRounded sx={{ fontSize: 18, color: 'warning.main' }} />}
                      title="Plan, contrato y cobro"
                      hint="Todo lo comercial en un bloque"
                      action={accionSeccion('plan')}
                    />
                    <FieldGrid min={150}>
                      <DataField
                        editing={enEdicion('plan')}
                        label="Tipo"
                        value={TYPE_LABEL[form.type as string] ?? form.type}
                        input={
                          <Inp
                            select
                            value={form.type}
                            onChange={handleChange('type')}
                          >
                            {Object.entries(TYPE_LABEL).map(([v, l]) => (
                              <MenuItem
                                key={v}
                                value={v}
                              >
                                {l}
                              </MenuItem>
                            ))}
                          </Inp>
                        }
                      />
                      <DataField
                        editing={enEdicion('plan')}
                        label="Membresía"
                        value={MEMBERSHIP_LABEL[form.membershipType as string]}
                        input={
                          <Inp
                            select
                            value={form.membershipType}
                            onChange={handleChange('membershipType')}
                          >
                            {Object.entries(MEMBERSHIP_LABEL).map(([v, l]) => (
                              <MenuItem
                                key={v}
                                value={v}
                              >
                                {l}
                              </MenuItem>
                            ))}
                          </Inp>
                        }
                      />
                      <DataField
                        editing={enEdicion('plan')}
                        label="Método de pago"
                        value={PAYMENT_LABEL[form.paymentMethod as string]}
                        input={
                          <Inp
                            select
                            value={form.paymentMethod}
                            onChange={handleChange('paymentMethod')}
                          >
                            {Object.entries(PAYMENT_LABEL).map(([v, l]) => (
                              <MenuItem
                                key={v}
                                value={v}
                              >
                                {l}
                              </MenuItem>
                            ))}
                          </Inp>
                        }
                      />
                      <DataField
                        editing={enEdicion('plan')}
                        label="Inicio de contrato"
                        value={form.startContractDate ? safeDateLabel(form.startContractDate as any) : ''}
                        empty="Sin definir"
                        input={
                          <Inp
                            type="date"
                            value={toInputDate(form.startContractDate)}
                            onChange={(e) =>
                              setForm((s: any) => ({
                                ...s,
                                startContractDate: e.target.value
                                  ? new Date(e.target.value).toISOString()
                                  : null,
                              }))
                            }
                          />
                        }
                      />
                      <DataField
                        editing={enEdicion('plan')}
                        label="Próxima factura"
                        value={
                          (form as any).billingNextDate
                            ? safeDateLabel((form as any).billingNextDate)
                            : ''
                        }
                        empty="Sin definir"
                        input={
                          <Inp
                            type="date"
                            value={toInputDate((form as any).billingNextDate)}
                            onChange={(e) =>
                              setForm((s: any) => ({
                                ...s,
                                billingNextDate: e.target.value || null,
                              }))
                            }
                          />
                        }
                      />
                      <Field label="Estado de crédito">
                        {enEdicion('plan') ? (
                          <Inp
                            select
                            value={(form as any).creditStatus || 'ok'}
                            onChange={(e) =>
                              setForm((s: any) => ({ ...s, creditStatus: e.target.value }))
                            }
                          >
                            {Object.entries(CREDIT_LABEL).map(([v, c]) => (
                              <MenuItem
                                key={v}
                                value={v}
                              >
                                {c.label}
                              </MenuItem>
                            ))}
                          </Inp>
                        ) : (
                          <Typography
                            sx={{ fontSize: 14, fontWeight: 650, color: `${credito.tone}.main` }}
                          >
                            {credito.label}
                          </Typography>
                        )}
                      </Field>
                      {enEdicion('plan') && (
                        <DataField
                          editing
                          label="Fin último período"
                          span={2}
                          input={
                            <Inp
                              type="date"
                              value={toInputDate((form as any).billingLastPeriodEnd)}
                              onChange={(e) =>
                                setForm((s: any) => ({
                                  ...s,
                                  billingLastPeriodEnd: e.target.value || null,
                                }))
                              }
                            />
                          }
                        />
                      )}
                    </FieldGrid>
                    {/* Circularss: un booleano, un solo control. El interruptor
                        se lee igual apagado que encendido y en edición se toca. */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      gap={1.5}
                      flexWrap="wrap"
                      useFlexGap
                      sx={{ px: 2.25, py: 1.75, borderTop: `1px solid ${panelDivider(theme)}` }}
                    >
                      <Stack
                        direction="row"
                        alignItems="center"
                        gap={1}
                      >
                        <Box
                          role={enEdicion('plan') ? 'switch' : undefined}
                          aria-checked={enEdicion('plan') ? !!(form as any).circularss : undefined}
                          aria-label={enEdicion('plan') ? 'Pertenece a Circularss' : undefined}
                          tabIndex={enEdicion('plan') ? 0 : undefined}
                          onClick={
                            enEdicion('plan')
                              ? () => setForm((s: any) => ({ ...s, circularss: !s.circularss }))
                              : undefined
                          }
                          onKeyDown={(e) => {
                            if (!enEdicion('plan')) return;
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setForm((s: any) => ({ ...s, circularss: !s.circularss }));
                            }
                          }}
                          sx={{
                            width: 32,
                            height: 19,
                            borderRadius: '10px',
                            p: '2px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: (form as any).circularss ? 'flex-end' : 'flex-start',
                            cursor: enEdicion('plan') ? 'pointer' : 'default',
                            transition: 'background-color .18s',
                            bgcolor: (form as any).circularss
                              ? 'primary.main'
                              : alpha(theme.palette.text.primary, 0.18),
                            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                          }}
                        >
                          <Box
                            sx={{ width: 15, height: 15, borderRadius: '50%', bgcolor: '#fff' }}
                          />
                        </Box>
                        <Typography sx={{ fontSize: 13, fontWeight: 650 }}>
                          {(form as any).circularss
                            ? 'Pertenece a Circularss'
                            : 'No pertenece a Circularss'}
                        </Typography>
                      </Stack>

                      {enEdicion('plan') ? (
                        <TextField
                          size="small"
                          label="URL del circular"
                          value={(form as any).circularssUrl || ''}
                          onChange={(e) =>
                            setForm((s: any) => ({ ...s, circularssUrl: e.target.value || null }))
                          }
                          placeholder="https://..."
                          sx={{ flex: '1 1 240px', minWidth: 0 }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <LinkRounded sx={{ fontSize: 16, color: 'text.disabled' }} />
                              </InputAdornment>
                            ),
                          }}
                        />
                      ) : (
                        (form as any).circularssUrl && (
                          <Typography
                            component="a"
                            href={(form as any).circularssUrl}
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
                            {String((form as any).circularssUrl).replace(/^https?:\/\//, '')}
                          </Typography>
                        )
                      )}
                    </Stack>
                  </PanelCard>

                  {/* ── Mensajería: por dónde sale la campaña ─────── */}
                  <PanelCard>
                    <SectionHeader
                      icon={<SensorsRounded sx={{ fontSize: 18, color: 'info.main' }} />}
                      title="Mensajería"
                      hint="Por dónde salen las campañas"
                      action={accionSeccion('mensajeria')}
                    />
                    <FieldGrid min={150}>
                      <DataField
                        editing={false}
                        label="Proveedor"
                        value="Infobip"
                        input={null}
                      />
                      <DataField
                        editing={enEdicion('mensajeria')}
                        label="Remitente"
                        value={remitente}
                        empty="Número global del sistema"
                        mono
                        input={
                          <Inp
                            mono
                            value={remitente}
                            placeholder="Vacío = número global"
                            onChange={handleChange('infobipSenderId')}
                          />
                        }
                      />
                      <DataField
                        editing={enEdicion('mensajeria')}
                        label="Shortcode OTP"
                        value={form.infobipShortcode}
                        empty="Default del sistema"
                        mono
                        input={
                          <Inp
                            mono
                            value={form.infobipShortcode}
                            onChange={handleChange('infobipShortcode')}
                            placeholder="912608"
                          />
                        }
                      />
                      {/* Prendido: TODAS las campañas de la tienda salen por el 912608 (scheduler-service). */}
                      <DataField
                        editing={enEdicion('mensajeria')}
                        label="Campañas por short code"
                        value={(form as any).campaignShortCode ? 'Sí · salen por 912608' : 'No · salen por el remitente'}
                        input={
                          <Switch
                            size="small"
                            checked={!!(form as any).campaignShortCode}
                            onChange={handleChange('campaignShortCode')}
                            inputProps={{ 'aria-label': 'Campañas por short code 912608' }}
                          />
                        }
                      />
                    </FieldGrid>
                  </PanelCard>

            </Stack>
          </Grid>

          {/* ── Columna lateral: herramientas y contexto ────────── */}
          <Grid
            item
            xs={12}
            md={5}
          >
            <Stack spacing={1.5}>
              <Section
                label="Acceso del merchant"
                icon={<VpnKeyRounded sx={{ fontSize: 18, color: 'text.secondary' }} />}
                action={
                  <Tooltip title={t('merchantAccess.copyAll')}>
                    <span>
                      <IconButton
                        size="small"
                        onClick={() => copyText(merchantAccessCopy, t('merchantAccess.copiedAll'))}
                        disabled={!merchantUser}
                      >
                        <ContentCopyOutlined sx={{ fontSize: 16 }} />
                      </IconButton>
                    </span>
                  </Tooltip>
                }
              >
                <Stack spacing={1.25}>
                  <Credential
                    label="Slug"
                    value={storeSlug}
                    onCopy={copyField}
                  />

                  {loadingMerchant && (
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

                  {!loadingMerchant && !merchantUser && (
                    <>
                      {errorMerchant ? (
                        <Alert
                          severity="error"
                          sx={{ borderRadius: 2, py: 0 }}
                        >
                          {t('merchantAccess.loadUserError')}
                        </Alert>
                      ) : (
                        <Alert
                          severity="info"
                          sx={{ borderRadius: 2, py: 0 }}
                        >
                          {t('merchantAccess.noUser')}
                        </Alert>
                      )}
                      {!hasAccessCode && !backfillResult && (
                        <Alert
                          severity="warning"
                          icon={<WarningAmberRounded fontSize="small" />}
                          sx={{ borderRadius: 2, py: 0 }}
                        >
                          {t('merchantAccess.noAccessCodePrefix')} <strong>accessCode</strong>;{' '}
                          {t('merchantAccess.noAccessCodeSuffix')}
                        </Alert>
                      )}
                      {backfillResult && (
                        <Alert
                          severity={
                            backfillResult.action === 'conflict_store_already_taken'
                              ? 'warning'
                              : 'success'
                          }
                          sx={{ borderRadius: 2, py: 0, fontSize: 12 }}
                        >
                          {backfillResult.action === 'created_user' &&
                            t('merchantAccess.alertCreated')}
                          {backfillResult.action === 'updated_existing_merchant' &&
                            t('merchantAccess.alertSynced')}
                          {backfillResult.action === 'updated_merchant_no_phone_due_conflict' &&
                            t('merchantAccess.alertSyncedNoPhone')}
                          {backfillResult.action ===
                            'attached_store_updated_role_accessCode_email_and_password' &&
                            t('merchantAccess.alertAttached')}
                          {backfillResult.action === 'conflict_store_already_taken' &&
                            t('merchantAccess.alertConflict')}
                          {backfillResult.action === 'none' && t('merchantAccess.alertNoChanges')}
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
                      {createMerchantMutation.isError && (
                        <Alert
                          severity="error"
                          sx={{ borderRadius: 2, py: 0 }}
                        >
                          {(createMerchantMutation.error as any)?.response?.data?.error ||
                            t('merchantAccess.unexpectedError')}
                        </Alert>
                      )}
                      <Button
                        variant="contained"
                        size="small"
                        fullWidth
                        disableElevation
                        startIcon={
                          createMerchantMutation.isPending ? (
                            <CircularProgress
                              size={14}
                              color="inherit"
                            />
                          ) : (
                            <PersonAddRounded />
                          )
                        }
                        disabled={createMerchantMutation.isPending}
                        onClick={() => {
                          setBackfillResult(null);
                          createMerchantMutation.mutate();
                        }}
                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                      >
                        {createMerchantMutation.isPending
                          ? t('merchantAccess.creating')
                          : hasAccessCode
                            ? t('merchantAccess.createMerchantUser')
                            : t('merchantAccess.generateAccessCodeAndCreate')}
                      </Button>
                    </>
                  )}

                  {merchantUser && (
                    <>
                      <Credential
                        label={t('merchantAccess.website')}
                        value={merchantWebsite}
                        onCopy={copyField}
                      />
                      <Credential
                        label={t('merchantAccess.phoneUsername')}
                        value={merchantPhone}
                        onCopy={copyField}
                      />
                      <Credential
                        label={t('merchantAccess.password')}
                        value={merchantPassword || '••••••••'}
                        copyValue={DEFAULT_MERCHANT_PASSWORD}
                        onCopy={copyField}
                        mask={!merchantPassword}
                        helper={t('merchantAccess.passwordSecurityHelper')}
                      />
                      <Credential
                        label="Access code"
                        value={merchantAccessCode}
                        onCopy={copyField}
                      />

                      {(!merchantUser.accessCode || !(store as any)?.accessCode) && (
                        <Button
                          variant="outlined"
                          size="small"
                          fullWidth
                          startIcon={
                            createMerchantMutation.isPending ? (
                              <CircularProgress
                                size={14}
                                color="inherit"
                              />
                            ) : (
                              <CheckRounded />
                            )
                          }
                          disabled={createMerchantMutation.isPending}
                          onClick={() => {
                            setBackfillResult(null);
                            createMerchantMutation.mutate();
                          }}
                          sx={{ borderRadius: 2, textTransform: 'none', mt: 0.5 }}
                        >
                          {createMerchantMutation.isPending
                            ? t('merchantAccess.syncing')
                            : t('merchantAccess.generateAccessCodeAndSync')}
                        </Button>
                      )}

                      {merchantLooksLikeCashier && (
                        <>
                          <Alert
                            severity="warning"
                            icon={<WarningAmberRounded fontSize="small" />}
                            sx={{ borderRadius: 2, py: 0, fontSize: 12, mt: 0.5 }}
                          >
                            {t('merchantAccess.exCashierWarning', { code: merchantAccessCode })}
                          </Alert>
                          <Button
                            variant="outlined"
                            color="error"
                            size="small"
                            fullWidth
                            startIcon={
                              regenerateMerchantMutation.isPending ? (
                                <CircularProgress
                                  size={14}
                                  color="inherit"
                                />
                              ) : (
                                <Autorenew />
                              )
                            }
                            disabled={regenerateMerchantMutation.isPending}
                            onClick={handleRegenerate}
                            sx={{ borderRadius: 2, textTransform: 'none' }}
                          >
                            {regenerateMerchantMutation.isPending
                              ? t('merchantAccess.regenerating')
                              : t('merchantAccess.regenerateMerchantUser')}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </Stack>
              </Section>

              <StoreKioskCard
                kioskUrl={kioskUrl}
                edit={enEdicion('kiosko')}
                action={accionSeccion('kiosko')}
                form={form as any}
                setForm={setForm as any}
              />

              {/* ── Salud de la tienda ──
                  Los cuatro chequeos del diseño. No pide datos nuevos: los
                  cruza de lo que la pantalla ya tiene cargado. Es lo que
                  responde "¿esta tienda está entera?" sin recorrer la página. */}
              <PanelCard>
                  <SectionHeader
                    icon={<MonitorHeartRounded sx={{ fontSize: 18, color: 'success.main' }} />}
                    title="Salud de la tienda"
                    action={
                      pendientesSalud > 0 ? (
                        <StatusPill
                          label={`${pendientesSalud} pendiente${pendientesSalud === 1 ? '' : 's'}`}
                          tone="warning"
                        />
                      ) : (
                        <StatusPill
                          label="Todo en orden"
                          tone="success"
                        />
                      )
                    }
                  />
                  <Stack sx={{ p: 2.25 }}>
                    {chequeosSalud.map((c) => (
                      <Stack
                        key={c.texto}
                        direction="row"
                        alignItems="center"
                        gap={1.25}
                        sx={{ py: 0.85 }}
                      >
                        {c.ok ? (
                          <CheckRounded sx={{ fontSize: 17, color: 'success.main' }} />
                        ) : (
                          <WarningAmberRounded sx={{ fontSize: 17, color: 'warning.main' }} />
                        )}
                        <Typography sx={{ fontSize: 12.5, flex: 1, minWidth: 0 }}>
                          {c.texto}
                        </Typography>
                        <Typography
                          sx={{ fontSize: 11, fontWeight: 600, color: 'text.disabled', flexShrink: 0 }}
                        >
                          {c.area}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </PanelCard>

              {/* ── Contactos: a quién llamar cuando algo pasa ── */}
              <PanelCard>
                <SectionHeader
                  icon={<PeopleAltRounded sx={{ fontSize: 18, color: 'primary.main' }} />}
                  title="Contactos"
                  count={contactos.length}
                  action={accionSeccion('contactos')}
                />
                {contactos.length === 0 && !enEdicion('contactos') ? (
                  <EmptyBlock
                    title="Sin contactos"
                    hint="Agrega al dueño o al gerente para saber a quién llamar cuando algo pasa en la tienda."
                  />
                ) : (
                  <Stack sx={{ px: 2.25, py: enEdicion('contactos') ? 1.75 : 0.5 }}>
                    {contactos.map((c: any, i: number) =>
                      enEdicion('contactos') ? (
                        <Stack
                          key={i}
                          spacing={1}
                          sx={{
                            py: 1.5,
                            borderTop: i ? `1px solid ${panelDivider(theme)}` : 'none',
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={1}
                          >
                            <TextField
                              select
                              size="small"
                              label="Tipo"
                              value={c.type || 'other'}
                              onChange={(e) => actualizarContacto(i, 'type', e.target.value)}
                              sx={{ width: 130, flexShrink: 0 }}
                            >
                              {Object.entries(CONTACT_TYPE_LABEL).map(([v, l]) => (
                                <MenuItem
                                  key={v}
                                  value={v}
                                >
                                  {l}
                                </MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              size="small"
                              fullWidth
                              label="Nombre"
                              value={c.name || ''}
                              onChange={(e) => actualizarContacto(i, 'name', e.target.value)}
                              placeholder="Juan Pérez"
                            />
                            <Tooltip title="Eliminar contacto">
                              <IconButton
                                size="small"
                                aria-label={`Eliminar contacto ${i + 1}`}
                                onClick={() => quitarContacto(i)}
                                sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }}
                              >
                                <Delete sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                          <TextField
                            size="small"
                            fullWidth
                            label="Teléfono"
                            value={c.phone || ''}
                            onChange={(e) => actualizarContacto(i, 'phone', e.target.value)}
                            placeholder="+1 (555) 000-0000"
                            inputProps={{ inputMode: 'tel' }}
                          />
                        </Stack>
                      ) : (
                        <Stack
                          key={`${c.name}-${c.phone}-${i}`}
                          direction="row"
                          alignItems="center"
                          gap={1.25}
                          sx={{
                            py: 1.15,
                            borderTop: i ? `1px solid ${panelDivider(theme)}` : 'none',
                          }}
                        >
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                              sx={{ fontSize: 13, fontWeight: 650 }}
                              noWrap
                            >
                              {c.name || 'Sin nombre'}
                            </Typography>
                            <Typography sx={{ fontSize: 11, color: 'text.disabled' }}>
                              {CONTACT_TYPE_LABEL[c.type] ?? 'Otro'}
                            </Typography>
                          </Box>
                          <Typography
                            sx={{
                              fontSize: 12.5,
                              fontFamily: 'ui-monospace, Menlo, monospace',
                              color: c.phone ? 'text.secondary' : 'text.disabled',
                              flexShrink: 0,
                            }}
                          >
                            {c.phone || '—'}
                          </Typography>
                        </Stack>
                      )
                    )}

                    {enEdicion('contactos') && (
                      <Button
                        onClick={agregarContacto}
                        startIcon={<AddCircle sx={{ fontSize: 17 }} />}
                        sx={{
                          mt: 1.5,
                          py: 1.1,
                          borderRadius: '10px',
                          border: `1.5px dashed ${theme.palette.divider}`,
                          textTransform: 'none',
                          fontWeight: 700,
                          fontSize: 12.5,
                          color: 'primary.main',
                        }}
                      >
                        Agregar contacto
                      </Button>
                    )}
                  </Stack>
                )}
              </PanelCard>
            </Stack>
          </Grid>
        </Grid>

        {/* ── Archivo de la relación: contratos y pausas ──────────
            Dos tarjetas del mismo peso, lado a lado: son historial, no
            configuración, así que cierran la página en vez de partirla. */}
        <Box
          sx={{
            mt: 1.5,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(272px, 1fr))',
            gap: 1.5,
            alignItems: 'start',
          }}
        >
          <Box>
              <Section
                label="Contratos"
                icon={<DescriptionRounded sx={{ fontSize: 18, color: 'text.secondary' }} />}
                count={contracts.length}
                hint="PDF firmados en S3"
                action={accionSeccion('contratos')}
              >
                {enEdicion('contratos') && (
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                    mb={1}
                  >
                    <TextField
                      label="Fecha de firma"
                      type="date"
                      size="small"
                      value={newContractSignedAt}
                      onChange={(e) => setNewContractSignedAt(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      sx={{ flex: 1, minWidth: 0 }}
                    />
                    <Button
                      component="label"
                      variant="outlined"
                      disabled={uploadingContract}
                      startIcon={
                        uploadingContract ? (
                          <CircularProgress
                            size={15}
                            color="inherit"
                          />
                        ) : (
                          <CloudUpload />
                        )
                      }
                      sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: 2,
                        minHeight: 40,
                        flexShrink: 0,
                      }}
                    >
                      {uploadingContract ? 'Subiendo…' : 'Subir PDF'}
                      <input
                        type="file"
                        accept="application/pdf"
                        aria-label="Seleccionar contrato en formato PDF"
                        hidden
                        onChange={handleContractUpload}
                      />
                    </Button>
                  </Stack>
                )}

                {contracts.length === 0 && !enEdicion('contratos') ? (
                  <EmptyBlock
                    title="Sin contratos firmados"
                    hint="Sube el PDF firmado para ligarlo a la fecha de inicio del contrato."
                  />
                ) : contracts.length === 0 ? (
                  <EmptyLine>Sin contratos subidos.</EmptyLine>
                ) : (
                  contracts.map((contract: any, index: number) => (
                    <ListRow
                      key={`${contract.fileUrl}-${contract.uploadedAt}`}
                      first={index === 0 && !enEdicion('contratos')}
                    >
                      <Stack
                        direction="row"
                        alignItems="flex-start"
                        spacing={1.5}
                      >
                        <PictureAsPdf
                          sx={{ color: 'text.disabled', fontSize: 20, mt: 0.25, flexShrink: 0 }}
                        />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            fontWeight={600}
                            fontSize={13}
                            title={contract.fileName}
                            sx={{ overflowWrap: 'anywhere' }}
                          >
                            {contract.fileName}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.disabled"
                            sx={{ fontSize: 11.5 }}
                          >
                            Subido {safeDateLabel(contract.uploadedAt)} · Firmado{' '}
                            {safeDateLabel(contract.signedAt)}
                          </Typography>
                          {enEdicion('contratos') && (
                            <TextField
                              type="date"
                              size="small"
                              value={toInputDate(contract.signedAt)}
                              onChange={(e) => handleContractSignedAtChange(index, e.target.value)}
                              InputLabelProps={{ shrink: true }}
                              inputProps={{
                                'aria-label': `Fecha de firma de ${contract.fileName}`,
                              }}
                              sx={{ mt: 1, width: 168, '& input': { py: 0.6, fontSize: 12 } }}
                            />
                          )}
                        </Box>
                        <Stack
                          direction="row"
                          spacing={0.5}
                          flexShrink={0}
                        >
                          <Button
                            size="small"
                            href={contract.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            sx={{
                              textTransform: 'none',
                              fontSize: 12,
                              fontWeight: 600,
                              minWidth: 0,
                            }}
                          >
                            Ver
                          </Button>
                          {enEdicion('contratos') && (
                            <Tooltip title="Eliminar contrato">
                              <IconButton
                                size="small"
                                aria-label={`Eliminar contrato ${contract.fileName}`}
                                onClick={() => handleRemoveContract(index)}
                                sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }}
                              >
                                <Delete sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </Stack>
                    </ListRow>
                  ))
                )}
              </Section>
          </Box>

          <Box>
              <Section
                label="Pausas del servicio"
                icon={<PauseCircleRounded sx={{ fontSize: 18, color: 'text.secondary' }} />}
                count={pauses.length}
                hint="Sin envío de campañas"
                action={accionSeccion('pausas')}
              >
                {enEdicion('pausas') && (
                  <Stack
                    spacing={1}
                    mb={1}
                  >
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                    >
                      <TextField
                        label="Rango de fechas"
                        size="small"
                        onClick={handleOpenPauseRange}
                        value={
                          newPauseStart
                            ? newPauseEnd
                              ? `${newPauseStart} → ${newPauseEnd}`
                              : `${newPauseStart} → indefinido`
                            : ''
                        }
                        placeholder="Seleccionar…"
                        InputProps={{
                          readOnly: true,
                          startAdornment: (
                            <InputAdornment position="start">
                              <CalendarMonthOutlined
                                sx={{ fontSize: 16, color: 'text.disabled' }}
                              />
                            </InputAdornment>
                          ),
                        }}
                        sx={{ flex: 1, minWidth: 0 }}
                      />
                      <Button
                        variant="outlined"
                        disabled={!newPauseStart}
                        startIcon={<AddCircle />}
                        onClick={handleAddPause}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 700,
                          borderRadius: 2,
                          minHeight: 40,
                          flexShrink: 0,
                        }}
                      >
                        Agregar
                      </Button>
                    </Stack>
                    <TextField
                      label="Motivo"
                      fullWidth
                      size="small"
                      value={newPauseReason}
                      onChange={(e) => setNewPauseReason(e.target.value)}
                      placeholder="Remodelación, pausa de invierno…"
                    />
                    <Popover
                      open={Boolean(pauseRangeAnchor)}
                      anchorEl={pauseRangeAnchor}
                      onClose={handleClosePauseRange}
                      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                      slotProps={{ paper: { sx: { borderRadius: 2, p: 1.5 } } }}
                    >
                      <DateRange
                        ranges={pauseRangeState}
                        onChange={(item) => setPauseRangeState([item.selection as any])}
                        moveRangeOnFirstSelection={false}
                        rangeColors={[theme.palette.primary.main]}
                      />
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        mt={1.5}
                        px={1}
                      >
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={isIndefinitePause}
                              onChange={(e) => setIsIndefinitePause(e.target.checked)}
                              size="small"
                            />
                          }
                          label={
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Sin fecha de fin
                            </Typography>
                          }
                        />
                        <Stack
                          direction="row"
                          spacing={1}
                        >
                          <Button
                            size="small"
                            onClick={handleClosePauseRange}
                            sx={{ textTransform: 'none' }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            disableElevation
                            onClick={handleApplyPauseRange}
                            sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 1.5 }}
                          >
                            Aplicar
                          </Button>
                        </Stack>
                      </Stack>
                    </Popover>
                  </Stack>
                )}

                {pauses.length === 0 && !enEdicion('pausas') ? (
                  <EmptyBlock
                    title="Sin pausas registradas"
                    hint="Una pausa detiene el envío de campañas en el rango elegido."
                  />
                ) : pauses.length === 0 ? (
                  <EmptyLine>Sin pausas registradas.</EmptyLine>
                ) : (
                  pauses.map((pause: any, index: number) => {
                    const isCurrent = !pause.endDate || new Date(pause.endDate) > new Date();
                    return (
                      <ListRow
                        key={`${pause.startDate}-${pause.endDate || 'indefinido'}-${
                          pause.reason || ''
                        }`}
                        first={index === 0 && !enEdicion('pausas')}
                      >
                        <Stack
                          direction="row"
                          alignItems="flex-start"
                          spacing={1.5}
                        >
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={1}
                              flexWrap="wrap"
                              useFlexGap
                            >
                              <Typography
                                fontWeight={600}
                                fontSize={13}
                              >
                                {safeDateLabel(pause.startDate)} →{' '}
                                {pause.endDate ? safeDateLabel(pause.endDate) : 'Indefinido'}
                              </Typography>
                              {isCurrent && (
                                <Chip
                                  label="En curso"
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: 'warning.dark',
                                    bgcolor: (tm) =>
                                      alpha(
                                        tm.palette.warning.main,
                                        tm.palette.mode === 'dark' ? 0.2 : 0.12
                                      ),
                                  }}
                                />
                              )}
                            </Stack>
                            {pause.reason && (
                              <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ fontSize: 12.5, mt: 0.25, overflowWrap: 'anywhere' }}
                              >
                                {pause.reason}
                              </Typography>
                            )}
                          </Box>
                          {enEdicion('pausas') && (
                            <Tooltip title="Eliminar pausa">
                              <IconButton
                                size="small"
                                aria-label={`Eliminar pausa iniciada el ${safeDateLabel(
                                  pause.startDate
                                )}`}
                                onClick={() => handleRemovePause(index)}
                                sx={{
                                  color: 'text.disabled',
                                  '&:hover': { color: 'error.main' },
                                  flexShrink: 0,
                                }}
                              >
                                <Delete sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </ListRow>
                    );
                  })
                )}
              </Section>
          </Box>
        </Box>
      </Card>

      <ConfirmDialog
        open={regenConfirmOpen}
        onClose={() => setRegenConfirmOpen(false)}
        onConfirm={handleRegenerateConfirmed}
        loading={regenerateMerchantMutation.isPending}
        severity="error"
        title={t('merchantAccess.regenerateMerchantUser')}
        description={t('merchantAccess.regenerateConfirm')}
        confirmLabel={t('merchantAccess.regenerateMerchantUser')}
      />

      <Snackbar
        open={snack.open}
        autoHideDuration={3500}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert
          severity={snack.type}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snack.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
