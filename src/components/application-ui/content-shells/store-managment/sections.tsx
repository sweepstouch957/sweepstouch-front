import type { UserRole } from '@/contexts/auth/user';
import AccountBalanceIcon from '@mui/icons-material/AccountBalanceTwoTone';
import Analytics from '@mui/icons-material/Analytics';
import CampaignsIcon from '@mui/icons-material/AutoAwesomeMosaicTwoTone';
import CardGiftcardRounded from '@mui/icons-material/CardGiftcardRounded';
import CouponIcon from '@mui/icons-material/ConfirmationNumberTwoTone';
import DevicesIcon from '@mui/icons-material/DevicesOtherTwoTone';
import InfoIcon from '@mui/icons-material/InfoTwoTone';
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined';
import MonetizationOn from '@mui/icons-material/MonetizationOn';
import BrandIcon from '@mui/icons-material/PaletteTwoTone';
import PeopleIcon from '@mui/icons-material/People';
import QrCode2Outlined from '@mui/icons-material/QrCode2Outlined';
import RewardIcon from '@mui/icons-material/RedeemTwoTone';
import SmsIcon from '@mui/icons-material/SmsTwoTone';
import Woman2 from '@mui/icons-material/Woman2';
import type { ReactNode } from 'react';

/**
 * Secciones del panel de tienda: la única lista. De acá salen el rail, la ruta
 * de la cabecera y el permiso de cada pantalla, así un nombre o un permiso no
 * puede decir una cosa en el menú y otra al entrar por URL.
 */
export interface StoreSection {
  /** Valor de `?tag=` en la URL. */
  id: string;
  label: string;
  icon: ReactNode;
  /** Roles que pueden entrar. Sin lista, entra cualquier rol del panel. */
  roles?: readonly UserRole[];
}

export interface StoreSectionGroup {
  title: string;
  items: StoreSection[];
}

const PEOPLE_ROLES: readonly UserRole[] = ['admin', 'promotor_manager'];
// Campaign manager arma las campañas: necesita ver la base de clientes, no las cajeras.
const CUSTOMER_ROLES: readonly UserRole[] = [...PEOPLE_ROLES, 'campaign_manager'];

export const DEFAULT_SECTION = 'general-info';

/** Listado de tiendas: a donde vuelve la flecha de la cabecera. */
export const STORES_HREF = '/admin/management/stores';

/** Agrupadas por lo que la persona viene a hacer, no en una lista plana. */
export const STORE_GROUPS: StoreSectionGroup[] = [
  {
    title: 'La tienda',
    items: [
      { id: 'general-info', label: 'Perfil de la tienda', icon: <InfoIcon /> },
      { id: 'brand', label: 'Marca y arte', icon: <BrandIcon /> },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { id: 'campaigns', label: 'Campañas', icon: <CampaignsIcon /> },
      { id: 'circular', label: 'Circular & Listas', icon: <MenuBookOutlined /> },
      { id: 'sweepstakes', label: 'Sorteos', icon: <RewardIcon /> },
      { id: 'welcome-coupons', label: 'Cupones de bienvenida', icon: <CouponIcon /> },
      { id: 'referral-rewards', label: 'Recompensa por referidos', icon: <CardGiftcardRounded /> },
      { id: 'opt-in', label: 'Captación de opt-in', icon: <SmsIcon /> },
      { id: 'ads', label: 'Publicidad en kiosko', icon: <Analytics /> },
    ],
  },
  {
    title: 'Operación',
    items: [
      { id: 'equipment', label: 'Tablets y equipos', icon: <DevicesIcon /> },
      { id: 'qr', label: 'Códigos QR', icon: <QrCode2Outlined /> },
      { id: 'cajeras', label: 'Cajeras', icon: <Woman2 />, roles: PEOPLE_ROLES },
    ],
  },
  {
    title: 'Datos y dinero',
    items: [
      { id: 'customers', label: 'Clientes', icon: <PeopleIcon />, roles: CUSTOMER_ROLES },
      { id: 'billing', label: 'Facturación', icon: <MonetizationOn /> },
      { id: 'quickbooks', label: 'QuickBooks', icon: <AccountBalanceIcon /> },
    ],
  },
];

/** Nombre legible de `?action=` dentro de Campañas. */
export const CAMPAIGN_ACTION_LABELS: Record<string, string> = {
  create: 'Nueva campaña',
  'create-rcs': 'Nueva campaña RCS',
};

export function findSection(id: string): StoreSection | undefined {
  for (const group of STORE_GROUPS) {
    const found = group.items.find((s) => s.id === id);
    if (found) return found;
  }
  return undefined;
}

export function canAccessSection(section: StoreSection, role?: UserRole): boolean {
  return !section.roles || (!!role && section.roles.includes(role));
}

/** Los grupos que ve un rol, sin los que le quedan vacíos. */
export function groupsForRole(role?: UserRole): StoreSectionGroup[] {
  return STORE_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((s) => canAccessSection(s, role)),
  })).filter((g) => g.items.length > 0);
}
