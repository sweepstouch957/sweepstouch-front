import type { UserRole } from '@/contexts/auth/user';
import {
  AccountBalanceRounded,
  AccountTreeRounded,
  AdsClickOutlined,
  AutoAwesomeRounded,
  BookOutlined,
  BrushRounded,
  BuildRounded,
  CalendarMonthRounded,
  Campaign,
  DescriptionRounded,
  Diversity3Rounded,
  EventRounded,
  EmailOutlined,
  GroupAddRounded,
  GroupsRounded,
  HowToRegRounded,
  BalanceRounded,
  HandymanRounded,
  HomeRounded,
  InsightsRounded,
  LinkRounded,
  WhatsApp,
  ListAltRounded,
  LockOpenRounded,
  LocalOfferRounded,
  LocalPlayRounded,
  MapRounded,
  PendingActionsRounded,
  PhoneCallbackRounded,
  PointOfSaleRounded,
  QrCode2Rounded,
  QueryStatsRounded,
  ReceiptLongRounded,
  RuleRounded,
  SearchRounded,
  ShareRounded,
  SlideshowRounded,
  Store,
  TuneRounded,
  TaskAltRounded,
  ViewKanbanRounded,
} from '@mui/icons-material';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import SmartToyRoundedIcon from '@mui/icons-material/SmartToyRounded';
import { MenuItem } from 'src/router/menuItem';
import { routes } from 'src/router/routes';

/**
 * Espejo de STAFF_ROLES del api-gateway (routes/index.js). Es el equipo interno:
 * lo que cuelga de la seccion General (AI, Dashboards, Applications) pega contra
 * /api/tasks, /api/hub y /api/ai, y todos exigen este set. Sin este filtro un
 * cashier o una promotora veian el menu completo y cada click volvia 403.
 * Si se toca alla, se toca aca.
 */
export const STAFF_ROLES: UserRole[] = [
  'admin', 'general_manager', 'campaign_manager', 'design', 'marketing',
  'it', 'tecnico', 'support', 'billing', 'operations', 'assistant',
  'promotor_manager', 'merchant_manager',
];

/** Roles con acceso completo al panel administrativo. */
const ADMIN_ACCESS_ROLES: UserRole[] = ['admin', 'general_manager'];

/**
 * Criterio del sidebar — si agregás algo, seguilo:
 *
 * 1. Todo en español. Antes convivían "Listing/Create/Prizes" con "Listado de
 *    tiendas/Crear tienda/Marcas" en la misma columna.
 * 2. Crear NO es un ítem de menú. Es un botón del listado. Cuatro entradas
 *    "Crear X" eran ruido puro; las rutas siguen existiendo para quien las tenga
 *    guardadas.
 * 3. Ícono en el módulo siempre. En los hijos, sólo si distingue: seis títulos
 *    sueltos se reconocen mejor con ícono, pero el mismo `<List />` repetido
 *    cinco veces no informa nada.
 * 4. Dos niveles como máximo. Un submenú dentro de un submenú esconde cosas.
 * 5. Un destino, un ítem. Nada de la misma ruta en dos módulos.
 * 6. Un módulo con una sola página va como ruta directa, sin submenú.
 */
const buildMenu = (
  title: string,
  icon: React.ReactNode,
  subMenu: MenuItem[] = [],
  route?: string,
  roles?: UserRole[]
): MenuItem => ({ title, icon, subMenu, route, roles });

/* ═══════════════════════ General ═══════════════════════ */

// Todas las métricas del negocio en un solo lugar. "Promotoras" vivía acá Y en
// el módulo Promotoras apuntando a la misma ruta; queda sólo acá.
const dashboardsMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Métricas'), <InsightsRounded />, [
    // Ingresos, costo de Infobip y margen: sólo dirección y finanzas (el backend también lo exige).
    { title: t('Tablero del CEO'), route: routes.admin.dashboards.ceo, roles: ADMIN_ACCESS_ROLES },
    { title: t('Reportes'), route: routes.admin.dashboards.reports },
    { title: t('Correo semanal a tiendas'), route: routes.admin.dashboards['weekly-report'] },
    { title: t('Sorteos'), route: routes.admin.dashboards.sweepstakes },
    { title: t('Mensajes enviados'), route: routes.admin.dashboards['messages-sent'] },
    { title: t('Audiencia'), route: routes.admin.dashboards.audience },
    { title: t('Listas Pre-RCS'), route: routes.admin.dashboards['lists-analytics'] },
    { title: t('Productos promocionados'), route: routes.admin.dashboards['promoted-products'] },
    { title: t('Promotoras'), route: routes.admin.management.promotors.metrics },
  ], undefined, STAFF_ROLES);

/**
 * Antes esto era un módulo "Aplicaciones" con nueve hijos sin relación entre sí:
 * un cajón de sastre que había que abrir para ver qué tenía adentro. Ahora las
 * dos mitades son secciones propias, planas, al estilo de la consola de AWS:
 * el encabezado agrupa y los ítems se ven de una.
 */
const workItems = (t: (token: string) => string): MenuItem[] => [
  { title: t('Flujo nuevo cliente'), route: routes.admin.applications['client-flow'], icon: <AccountTreeRounded />, roles: STAFF_ROLES },
  { title: t('Tareas'), route: routes.admin.applications.tasks, icon: <TaskAltRounded />, roles: STAFF_ROLES },
  { title: t('Proyectos'), route: routes.admin.applications['projects-board'], icon: <ViewKanbanRounded />, roles: STAFF_ROLES },
  { title: t('Reuniones'), route: routes.admin.applications.meetings, icon: <GroupsRounded />, roles: STAFF_ROLES },
  { title: t('Calendario'), route: routes.admin.applications.calendar, icon: <CalendarMonthRounded />, roles: STAFF_ROLES },
  { title: t('Calendario festivo'), route: routes.admin.applications['holiday-calendar'], icon: <EventRounded />, roles: STAFF_ROLES },
];

/**
 * Herramientas sueltas, colapsadas en un módulo. Planas ocupaban cinco filas
 * fijas que empujaban todo lo demás abajo del fold; se entra a ellas una vez
 * por semana, no vale la pantalla que costaban.
 */
const toolsMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Herramientas'), <HandymanRounded />, [
    { title: t('Enviar reporte por correo'), route: routes.admin.applications['email-test'], icon: <EmailOutlined />, roles: STAFF_ROLES },
    { title: t('Optin Cajeros'), route: routes.admin.applications['optin-cashiers'], icon: <PointOfSaleRounded /> },
    { title: t('Códigos QR'), route: routes.admin.management.qr, icon: <QrCode2Rounded /> },
    // El primo del QR: mismo destino (el linktree de la tienda), formato link.
    { title: t('Links de tiendas'), route: routes.admin.management['short-links'], icon: <LinkRounded /> },
    // Saludo de 3 opciones a los clientes de la tienda + lo que contestan.
    { title: t('WhatsApp de clientes'), route: routes.admin.management['shopper-whatsapp'], icon: <WhatsApp /> },
    { title: t('Buscar número'), route: routes.admin.applications['debug-numbers'], icon: <SearchRounded /> },
    { title: t('Demos'), route: routes.admin.applications.demos, icon: <SlideshowRounded /> },
    { title: t('Utilidades'), route: routes.admin.applications.utilities, icon: <TuneRounded /> },
    { title: t('Compartir base'), route: routes.admin.applications['audience-share'], icon: <ShareRounded /> },
  ], undefined, STAFF_ROLES);

const designsMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(
    t('Estudio de diseño'),
    <BrushRounded />,
    [
      // Workspace de diseño: gestión de producción de flyers MMS (reemplaza el
      // tablero de Notion). Era una sección propia con un solo ítem: puro scroll.
      { title: t('Workspace'), route: routes.admin.workspace.design, roles: ['admin', 'design'] },
      { title: t('Flyers'), route: routes.admin.designs.flyers },
      { title: t('Shelfsigns'), route: routes.admin.designs.shelfsigns },
    ],
    undefined,
    [...ADMIN_ACCESS_ROLES, 'design']
  );

/* ═══════════════════════ Management ═══════════════════════ */

const storesMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Tiendas'), <Store />, [
    { title: t('Listado'), route: routes.admin.management.stores.listing, icon: <ListAltRounded /> },
    { title: t('Mapa'), route: routes.admin.applications.maps, icon: <MapRounded /> },
    { title: t('Marcas'), route: routes.admin.management.stores.brands, icon: <LocalOfferRounded /> },
    { title: t('Citas y agenda'), route: routes.admin.management.stores.appointments, icon: <EventRounded /> },
    { title: t('Contratos'), route: routes.admin.management.stores.contracts, icon: <DescriptionRounded /> },
  ]);

/**
 * Varias pantallas hermanas en UNA fila del menú; se cambia entre ellas arriba de la
 * página. La ruta de la fila es la de la primera que el rol puede ver (filterByRole).
 */
const buildTabs = (title: string, icon: React.ReactNode, tabs: MenuItem[]): MenuItem => ({
  title,
  icon,
  tabs,
  route: tabs[0].route,
});

// Orden del módulo, de arriba abajo como se trabaja: armar y enviar → seguir lo
// enviado por RCS → piezas de la tienda → audiencia, que es sólo de admin. Eran diez
// filas; las que son del mismo tema comparten una.
const campaignsMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Campañas'), <Campaign />, [
    { title: t('Listado'), route: routes.admin.management.campaings.listing, icon: <ListAltRounded /> },
    // Enviar prueba salió del menú: es una acción sobre campañas, no una sección.
    // Vive en el botón "Enviar prueba" de la portada del listado.
    { title: t('Solicitudes'), route: routes.admin.management['campaign-requests'].listing, icon: <PendingActionsRounded />, roles: ['admin', 'campaign_manager', 'design', 'general_manager'] },
    buildTabs(t('Mensajes'), <AutoAwesomeRounded />, [
      { title: t('Mensajes de confirmación'), route: routes.admin.management.campaings.optin, icon: <HowToRegRounded />, roles: ['admin', 'general_manager', 'campaign_manager'] },
      { title: t('Generador MMS'), route: routes.admin.management.campaings.mms, icon: <AutoAwesomeRounded />, roles: ADMIN_ACCESS_ROLES },
    ]),
    buildTabs(t('RCS'), <QueryStatsRounded />, [
      { title: t('Monitoreo RCS'), route: routes.admin.dashboards['campaign-analytics'], icon: <QueryStatsRounded />, roles: ADMIN_ACCESS_ROLES },
      // Matriz RCS: el árbol de llamadas. Quién compró hoy, en qué tienda, en qué
      // estado quedó su orden y por dónde se le contacta. Mismos roles que el
      // resto de campañas más soporte, que es quien termina llamando.
      {
        title: t('Matriz RCS'),
        route: routes.admin.management.campaings['rcs-matrix'],
        icon: <AccountTreeRounded />,
        roles: [...ADMIN_ACCESS_ROLES, 'campaign_manager', 'support', 'operations'],
      },
    ]),
    // Las piezas de la tienda: las arma la misma gente (admin, dirección y marketing).
    buildTabs(t('Promociones'), <AdsClickOutlined />, [
      { title: t('Anuncios'), route: routes.admin.management.promos.listing, icon: <AdsClickOutlined />, roles: [...ADMIN_ACCESS_ROLES, 'marketing'] },
      // Secret Sales: el flyer que se desbloquea escaneando el QR de la tienda.
      { title: t('Ventas secretas'), route: routes.admin.management.promos['secret-sales'], icon: <LockOpenRounded />, roles: [...ADMIN_ACCESS_ROLES, 'marketing'] },
    ]),
    buildTabs(t('Audiencia'), <GroupAddRounded />, [
      // Relleno de audiencia: repone lo depurado con clientes indirectos. ESCRIBE clientes → sólo admin.
      { title: t('Relleno audiencia'), route: routes.admin.management.campaings['audience-experiment'], icon: <GroupAddRounded />, roles: ['admin'] },
      // Recaptura: agenda campañas a números de tiendas inactivas → sólo admin.
      { title: t('Recaptura de números'), route: routes.admin.management.campaings.recapture, icon: <PhoneCallbackRounded />, roles: ['admin'] },
    ]),
  ]);

const circularsMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Circulares'), <BookOutlined />, [
    { title: t('Panel'), route: routes.admin.management.circulars['info-dashboard'] },
    { title: t('Gestionar'), route: routes.admin.management.circulars.manage },
    { title: t('Programar'), route: routes.admin.management.circulars.schedule },
  ]);

// Eventos va acá adentro: un evento ES un sweepstake, el de optinType
// 'event'/'nsa'. Como módulo aparte quedaban dos entradas pegadas diciendo
// casi lo mismo. Lo único distinto es su tienda, y eso se ve dentro de Eventos.
const sweepstakesMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Sorteos y eventos'), <LocalPlayRounded />, [
    // Sorteos y eventos comparten pantalla (interruptor arriba): un evento es un sorteo.
    { title: t('Sorteos y eventos'), route: routes.admin.management.sweepstakes.listing },
    { title: t('Premios'), route: routes.admin.management.prizes.listing },
  ]);

// Plano. Antes eran dos submenús anidados ("Personnel management" / "shift
// management") con `<List />` repetido en cada nieto: tres niveles para llegar a
// un listado.
const promotorsMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Promotoras'), <Diversity3Rounded />, [
    { title: t('Listado'), route: routes.admin.management.promotors.listing },
    { title: t('Postulaciones'), route: routes.admin.management.solicitudes.promotoras },
    { title: t('Turnos'), route: routes.admin.management.promotors.turnos },
    { title: t('Solicitudes de turno'), route: routes.admin.management.solicitudes.turnos },
    { title: t('Plan de ganancias'), route: routes.admin.management.promotors.earningsTiers },
    { title: t('Tiendas candidatas'), route: routes.admin.management.promotors.featuredStores },
  ]);

const supportMenu = (t: (token: string) => string, includeSupport = true): MenuItem =>
  buildMenu(t('Soporte Técnico'), <BuildRounded />, [
    ...(includeSupport ? [
      { title: t('Panel'), route: routes.admin.management.support.dashboard },
      { title: t('Tickets'), route: routes.admin.management.support.tickets },
      { title: t('Visitas'), route: routes.admin.management.support.visits },
    ] : []),
    { title: t('Control de materiales'), route: routes.admin.management.support.materials },
  ]);

/** Facturación y QuickBooks. Es la URL que Intuit tiene registrada en el perfil de la app. */
const billingMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Facturación'), <AccountBalanceRounded />, [
    { title: t('Resumen'), route: routes.admin.dashboards.billing, icon: <InsightsRounded /> },
    { title: t('Cartera'), route: routes.admin.management['billing-receivables'], icon: <ReceiptLongRounded /> },
    { title: t('Cuadre'), route: routes.admin.management['billing-cuadre'], icon: <BalanceRounded /> },
    { title: t('Prefacturas'), route: routes.admin.management['billing-drafts'], icon: <PendingActionsRounded /> },
    { title: t('Conciliación'), route: routes.admin.management['billing-reconcile'], icon: <RuleRounded /> },
  ]);

const usersMenu = (t: (token: string) => string): MenuItem =>
  buildMenu(t('Usuarios'), <PeopleRoundedIcon />, [
    { title: t('Listado'), route: routes.admin.management.users.listing },
    { title: t('Merchants'), route: routes.admin.management.merchants.listing },
    { title: t('Departamentos'), route: routes.admin.management.departments.listing },
  ]);

/**
 * Aplica el `roles` de cada ítem. Estaba en el tipo pero nadie lo leía: "MMS
 * Generator" y "RCS Monitoring" decían ser sólo de admin y los veía cualquiera
 * que tuviera el menú de campañas.
 */
const filterByRole = (role: UserRole) => {
  const keep = (item: MenuItem): MenuItem | null => {
    if (item.roles && !item.roles.includes(role)) return null;
    if (item.tabs) {
      const tabs = item.tabs.map(keep).filter(Boolean) as MenuItem[];
      // Con una sola pantalla visible no hay entre qué cambiar: queda como fila normal.
      return tabs.length > 1 ? { ...item, tabs, route: tabs[0].route } : tabs[0] || null;
    }
    if (!item.subMenu?.length) return item;
    const subMenu = item.subMenu.map(keep).filter(Boolean) as MenuItem[];
    // Un padre que se quedó sin hijos y sin ruta propia no lleva a ningún lado
    if (!subMenu.length && !item.route) return null;
    return { ...item, subMenu };
  };
  return (items: MenuItem[]) => items.map(keep).filter(Boolean) as MenuItem[];
};

type MenuFactory = (t: (token: string) => string) => MenuItem;

/**
 * Secciones de Management, en orden. Cada módulo vive en UNA sección; el rol
 * decide cuáles ve (roleModules), la sección decide dónde caen. Antes había un
 * solo encabezado "Management" con ocho módulos apilados sin criterio.
 */
const MANAGEMENT_SECTIONS: { title: string; modules: MenuFactory[] }[] = [
  // Lo que se produce y se le manda al súper: campañas, circulares, la tienda
  { title: 'Producción', modules: [storesMenu, campaignsMenu, circularsMenu] },
  // Cómo entran los números a la base
  { title: 'Captación', modules: [sweepstakesMenu, promotorsMenu] },
  // Se toca una vez por semana, no todos los días
  { title: 'Administración', modules: [billingMenu, usersMenu, supportMenu] },
];

/**
 * Qué módulos ve cada rol. Mismo conjunto que antes — sólo cambió que ahora se
 * listan las factories y no los items ya construidos, para poder agruparlos por
 * sección sin duplicar la lista.
 */
const ALL_MODULES: MenuFactory[] = MANAGEMENT_SECTIONS.flatMap((s) => s.modules);

const roleModules: Record<UserRole, MenuFactory[]> = {
  admin: ALL_MODULES,
  general_manager: ALL_MODULES,
  promotor_manager: [storesMenu, sweepstakesMenu, promotorsMenu, circularsMenu],
  campaign_manager: [storesMenu, campaignsMenu, circularsMenu],
  marketing: [storesMenu, campaignsMenu, circularsMenu],
  cashier: [],
  merchant: [],
  promotor: [storesMenu],
  design: [storesMenu, circularsMenu],
  merchant_manager: [storesMenu],
  tecnico: [supportMenu],

  // Roles del organigrama nuevo. Sin entrada acá el panel abría sin sección
  // Management y la persona sólo veía Métricas y las herramientas.
  operations: [storesMenu, campaignsMenu, circularsMenu, promotorsMenu, supportMenu],
  it: [storesMenu, campaignsMenu, supportMenu, usersMenu],
  support: [supportMenu, storesMenu],
  billing: [billingMenu, storesMenu],
  assistant: [storesMenu, campaignsMenu, promotorsMenu, supportMenu],
};

export const useMenuItemsCollapsedShells = (
  t: (token: string) => string,
  role: UserRole
): MenuItem[] => {
  const aiSubItems: MenuItem[] = [
    { title: t('Chat'), route: routes.admin.applications['ai-assistant'] },
    ...(ADMIN_ACCESS_ROLES.includes(role)
      ? [{ title: t('Configuración'), route: routes.admin.applications['ai-config'] }]
      : []),
  ];

  const allowed = new Set(roleModules[role] || []);

  /**
   * Orden de la barra: primero lo que se abre todos los días.
   *
   * Estaba al revés de cómo se usa. Arriba iban AI Assistant, Métricas, Designs y
   * Herramientas, y Tiendas y Campañas —el trabajo real del día— quedaban a media
   * pantalla de scroll, debajo de Tareas y Proyectos. Ahora la producción
   * (Tiendas · Campañas · Circulares) abre la barra, después va Captación, luego
   * el trabajo interno y al final las herramientas y la administración, que se
   * tocan de a ratos.
   */
  const managementSections = MANAGEMENT_SECTIONS.map((section) => ({
    title: t(section.title),
    // Materiales está disponible para cualquier cuenta con sesión iniciada.
    subMenu: section.modules
      .filter((m) => m === supportMenu || allowed.has(m))
      .map((m) => m === supportMenu ? supportMenu(t, allowed.has(m)) : m(t)),
  }));
  const isAdminSection = (s: { title: string }) => s.title === t('Administración');

  /**
   * Trabajo interno en UNA fila desplegable, no cuatro sueltas. Tareas, Proyectos,
   * Reuniones y Calendario son del equipo, no del negocio: ocupaban cuatro renglones
   * y empujaban Tiendas y Campañas fuera de la vista.
   */
  const workMenu: MenuItem = buildMenu(
    t('Trabajo'),
    <TaskAltRounded />,
    workItems(t).map(({ icon, ...item }) => item),
    undefined,
    STAFF_ROLES
  );

  const sections: MenuItem[] = [
    {
      title: t('Panel'),
      subMenu: [
        // El gateway permite merchant en /api/ai, no en el resto del staff-only.
        // Inicio: números del día y todos los módulos. Es a donde se llega al entrar.
        buildMenu(t('Inicio'), <HomeRounded />, [], routes.admin.home),
        buildMenu(t('Asistente IA'), <SmartToyRoundedIcon />, aiSubItems, undefined, [
          ...STAFF_ROLES,
          'merchant',
        ]),
        dashboardsMenu(t),
        designsMenu(t),
        toolsMenu(t),
        // El trabajo del equipo, compacto, al pie del panel.
        workMenu,
      ],
    },
    // Lo que se produce y se le manda al súper.
    ...managementSections.filter((s) => !isAdminSection(s)),
    // Facturación, usuarios y soporte: una vez por semana, al pie.
    ...managementSections.filter(isAdminSection),
  ];

  // Una sección sin items es un encabezado huérfano: el rol no llega a nada de
  // lo que agrupa. Se cae entera.
  const visible = filterByRole(role);
  return sections
    .map((section) => ({ ...section, subMenu: visible(section.subMenu || []) }))
    .filter((section) => section.subMenu.length > 0);

};

export default useMenuItemsCollapsedShells;
