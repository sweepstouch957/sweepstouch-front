import { usersApi } from '@/mocks/users';
import { merchantService, type MerchantUser } from '@/services/merchant.service';
import type { Store } from '@/services/store.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { MERCHANT_ORIGIN } from 'src/utils/sweepstouch-urls';

/** Resultado del backfill/regeneración: sólo lo que la tarjeta lee. */
export interface MerchantBackfillResult {
  action?: string;
  email?: string;
  message?: string;
  restoredCashier?: { accessCode?: string } | null;
}

type ApiError = { response?: { status?: number; data?: { error?: string } } };

/* Formato del accessCode de una cajera ("fab25i35"). Un merchant con uno de estos
   es en realidad una cajera a la que el backfill viejo le cambió el rol. */
const CASHIER_CODE_RX = /^[a-z]{3}\d{2}i\d{2}$/i;

const PASSWORD_KEYS = [
  'password',
  'tempPassword',
  'plainPassword',
  'merchantPassword',
  'accessPassword',
  'temporaryPassword',
];

const isPlainText = (value: string) => Boolean(value.trim()) && !/^\$2[aby]\$/.test(value.trim());

/** Busca una contraseña en claro (nunca un hash) en lo que haya devuelto el backend. */
const findPlainPassword = (source: unknown): string => {
  if (!source || typeof source !== 'object') return '';
  const record = source as Record<string, unknown>;

  for (const key of PASSWORD_KEYS) {
    const value = record[key];
    if (typeof value === 'string' && isPlainText(value)) return value.trim();
  }
  for (const [key, value] of Object.entries(record)) {
    if (/hash|salt/i.test(key)) continue;
    if (value && typeof value === 'object') {
      const nested = findPlainPassword(value);
      if (nested) return nested;
    }
  }
  return '';
};

/**
 * El usuario merchant de la tienda. Sólo cuenta el rol `merchant`: la búsqueda
 * trae también a las cajeras, y mostrar una como si fuera el merchant escondía
 * el botón para crear el de verdad.
 */
const fetchMerchantUser = async (storeId: string): Promise<MerchantUser | null> => {
  try {
    const users = (await usersApi.searchUsers({ store: storeId })) as unknown as MerchantUser[];
    if (!Array.isArray(users)) return null;
    return users.find((user) => String(user.role || '').toLowerCase() === 'merchant') ?? null;
  } catch (error) {
    // El backend contesta 404 cuando la tienda no tiene usuarios: no es un fallo de carga.
    if ((error as ApiError)?.response?.status === 404) return null;
    throw error;
  }
};

/** Usuario merchant de la tienda, sus credenciales y las acciones para crearlo/regenerarlo. */
export function useMerchantAccess(store: Store) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const storeId = String(store._id);

  const userQuery = useQuery({
    queryKey: ['store-merchant-user', storeId],
    enabled: Boolean(store._id),
    staleTime: 1000 * 60 * 5,
    queryFn: () => fetchMerchantUser(storeId),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['store-merchant-user', storeId] });
    queryClient.invalidateQueries({ queryKey: ['store', storeId] });
  };

  const create = useMutation({
    // El backend genera el accessCode si la tienda no tiene uno.
    mutationFn: (): Promise<MerchantBackfillResult> => merchantService.backfillFromStore(storeId),
    onSuccess: (result) => {
      refresh();
      const messages: Record<string, string> = {
        created_user: t('merchantAccess.createdUser'),
        updated_existing_merchant: t('merchantAccess.updatedMerchant'),
        updated_merchant_no_phone_due_conflict: t('merchantAccess.updatedNoPhoneConflict'),
        attached_store_updated_role_accessCode_email_and_password: t('merchantAccess.attachedUser'),
        conflict_store_already_taken: t('merchantAccess.conflictStoreTaken'),
      };
      const message =
        messages[result?.action ?? ''] ||
        t('merchantAccess.completedAction', { action: result?.action || 'ok' });
      if (result?.action === 'conflict_store_already_taken') toast(message);
      else toast.success(message);
    },
    onError: (error) => {
      toast.error(
        (error as ApiError)?.response?.data?.error || t('merchantAccess.createUserError')
      );
    },
  });

  const regenerate = useMutation({
    mutationFn: (): Promise<MerchantBackfillResult> => merchantService.regenerateMerchant(storeId),
    onSuccess: (result) => {
      create.reset();
      refresh();
      if (result?.action === 'merchant_not_ex_cashier') {
        toast(result.message || t('merchantAccess.notExCashier'));
        return;
      }
      toast.success(
        result?.restoredCashier
          ? t('merchantAccess.regeneratedWithCashier', { code: result.restoredCashier.accessCode })
          : t('merchantAccess.regenerated')
      );
    },
    onError: (error) => {
      toast.error(
        (error as ApiError)?.response?.data?.error || t('merchantAccess.regenerateError')
      );
    },
  });

  const merchantUser = userQuery.data ?? null;
  const backfillResult = create.data ?? null;

  const credentials = useMemo(
    () => ({
      website: MERCHANT_ORIGIN.replace(/^https?:\/\//, ''),
      phone: merchantUser?.phoneNumber || '',
      // Sólo si el backend la devolvió en claro. No hay contraseña "por defecto" en el
      // cliente: copiar una constante le mandaba la clave equivocada a quien ya la cambió.
      password: findPlainPassword({ merchantUser, backfillResult, store }),
      accessCode: merchantUser?.accessCode || store.accessCode || '',
    }),
    [merchantUser, backfillResult, store]
  );

  return {
    merchantUser,
    isLoading: userQuery.isLoading,
    isError: userQuery.isError,
    credentials,
    storeHasAccessCode: Boolean(store.accessCode),
    looksLikeCashier: Boolean(
      merchantUser?.accessCode && CASHIER_CODE_RX.test(String(merchantUser.accessCode))
    ),
    backfillResult,
    createError: create.isError
      ? (create.error as ApiError)?.response?.data?.error || t('merchantAccess.unexpectedError')
      : null,
    isCreating: create.isPending,
    createMerchant: () => create.mutate(),
    isRegenerating: regenerate.isPending,
    regenerateMerchant: () => regenerate.mutate(),
  };
}

export type MerchantAccess = ReturnType<typeof useMerchantAccess>;
