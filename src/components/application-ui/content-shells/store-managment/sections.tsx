import type { UserRole } from '@/contexts/auth/user';
import Analytics from '@mui/icons-material/Analytics';
import CampaignsIcon from '@mui/icons-material/AutoAwesomeMosaicTwoTone';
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
  /** Para qué sirve, en una línea: va bajo el título de la sección. */
  description?: string;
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
      {
        id: 'general-info',
        label: 'Perfil',
        description:
          'Quién es la tienda, qué tiene contratado y por dónde se le escribe.',
        icon: <InfoIcon />,
      },
      {
        id: 'brand',
        label: 'Marca y colores',
        description:
          'Cómo se ve la tienda en el formulario del cliente y en los cupones que le llegan por mensaje.',
        icon: <BrandIcon />,
      },
    ],
  },
  {
    title: 'Marketing',
    items: [
      {
        id: 'campaigns',
        label: 'Campañas',
        description:
          'Los mensajes que la tienda le manda a sus clientes. Todas las horas son de Nueva York.',
        icon: <CampaignsIcon />,
      },
      {
        id: 'circular',
        label: 'Circular y listas',
        description:
          'Las ofertas de la semana y los productos con los que el cliente arma su lista.',
        icon: <MenuBookOutlined />,
      },
      {
        id: 'sweepstakes',
        label: 'Sorteos',
        description:
          'El sorteo que corre en la tienda y cuánta gente se está registrando.',
        icon: <RewardIcon />,
      },
      {
        id: 'welcome-coupons',
        label: 'Cupones y referidos',
        description:
          'Dos premios automáticos: uno por suscribirse y otro por traer amigos.',
        icon: <CouponIcon />,
      },
      {
        id: 'opt-in',
        label: 'Captación',
        description:
          'Qué pasa cuando un cliente nuevo se registra, y cuánto cuesta.',
        icon: <SmsIcon />,
      },
      {
        id: 'ads',
        label: 'Publicidad',
        description:
          'Los anuncios que rotan en la tablet, el kiosko y la app de la tienda.',
        icon: <Analytics />,
      },
    ],
  },
  {
    title: 'Operación',
    items: [
      {
        id: 'equipment',
        label: 'Tablets y equipos',
        description:
          'Cómo está cada tablet ahora mismo y qué tiene instalado la tienda. Se actualiza cada 2 minutos.',
        icon: <DevicesIcon />,
      },
      {
        id: 'qr',
        label: 'Links y QR',
        description:
          'Todos los códigos y enlaces de la tienda, con su uso, listos para copiar o imprimir.',
        icon: <QrCode2Outlined />,
      },
      {
        id: 'cajeras',
        label: 'Cajeras',
        description:
          'Quién registra clientes en la caja, cuántos lleva y qué premio le toca.',
        icon: <Woman2 />,
        roles: PEOPLE_ROLES,
      },
    ],
  },
  {
    title: 'Datos y dinero',
    items: [
      {
        id: 'customers',
        label: 'Clientes',
        description:
          'La base de teléfonos de la tienda: quién recibe campañas y quién no.',
        icon: <PeopleIcon />,
        roles: CUSTOMER_ROLES,
      },
      {
        id: 'billing',
        label: 'Facturación',
        description:
          'Cuánto debe la tienda, sus facturas y pagos. La cifra oficial es la de QuickBooks.',
        icon: <MonetizationOn />,
      },
    ],
  },
];

/** Nombre legible de `?action=` dentro de Campañas. */
export const CAMPAIGN_ACTION_LABELS: Record<string, string> = {
  create: 'Nueva campaña',
  'create-rcs': 'Nueva campaña RCS',
};

/**
 * Secciones que el diseño 3.0 juntó en otra. El link viejo (`?tag=quickbooks`)
 * sigue sirviendo: abre la sección nueva en la pestaña que corresponde.
 */
export const SECTION_ALIASES: Record<string, { section: string; tab: string }> = {
  'referral-rewards': { section: 'welcome-coupons', tab: 'referral' },
  quickbooks: { section: 'billing', tab: 'qb' },
};

export function findSection(tag: string): StoreSection | undefined {
  const id = SECTION_ALIASES[tag]?.section ?? tag;
  for (const group of STORE_GROUPS) {
    const found = group.items.find((s) => s.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Grupo del menú al que pertenece una sección ("Marketing"). */
export function findGroupTitle(id: string): string | undefined {
  return STORE_GROUPS.find((g) => g.items.some((s) => s.id === id))?.title;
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
