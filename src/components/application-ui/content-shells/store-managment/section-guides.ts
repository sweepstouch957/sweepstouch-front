/**
 * Guía de cada sección del panel de tienda, en palabras simples. Una sola
 * fuente: la muestra el botón "¿Cómo se usa?" de la cabecera y es el contexto
 * que recibe Sweepstouch Bot para explicar la pantalla.
 */
export interface SectionGuide {
  /** Para qué sirve la sección, en una o dos frases. */
  what: string;
  /** Lo que se puede hacer acá, paso a paso. */
  steps: string[];
  /** Un cuidado a tener, si lo hay. */
  tip?: string;
}

export const SECTION_GUIDES: Record<string, SectionGuide> = {
  'general-info': {
    what: 'La ficha de la tienda: nombre, dirección, teléfonos, ubicación en el mapa, datos del kiosko y el acceso del dueño a su portal.',
    steps: [
      'Cada tarjeta se edita por separado: toca "Editar" en la que quieras cambiar.',
      'Cambia el dato y toca "Guardar". Si te arrepientes, "Cancelar" deja todo como estaba.',
      'Para mover la tienda en el mapa, arrastra el marcador en la tarjeta de ubicación.',
    ],
    tip: 'Los cambios delicados (como desactivar la tienda) piden confirmación antes de guardarse.',
  },
  brand: {
    what: 'Los colores y el logo de la tienda. Así se ven sus páginas para el cliente.',
    steps: [
      'Sube el logo y elige los colores.',
      'Mira el teléfono de la derecha: muestra cómo va quedando.',
      'Toca "Guardar" cuando te guste. Sin guardar, nada cambia para el cliente.',
    ],
  },
  campaigns: {
    what: 'Los mensajes que la tienda le manda a sus clientes. Arriba ves el resumen (enviados, cuántos llegaron, costo) y abajo la lista de campañas.',
    steps: [
      '"Crear campaña" abre una pestaña nueva para armar un mensaje de texto o con imagen.',
      '"RCS" arma un mensaje con botones y carrusel. "Rápida" repite la última campaña con pocos toques.',
      '"Generador MMS" ayuda a preparar la imagen. "Plantillas de mensaje" guarda textos para reusar.',
      'En la lista puedes filtrar por fecha o estado y abrir una campaña para ver su detalle.',
      '"¿Qué significa cada número?" explica el resumen. "Compactar" lo hace más pequeño.',
    ],
    tip: 'Una campaña programada sale sola en su fecha y hora. Revisa el mensaje antes de programarla.',
  },
  circular: {
    what: 'El circular semanal de la tienda (el folleto de ofertas) y la lista de productos que ven los clientes.',
    steps: [
      'Pestaña "Circular": sube el folleto de la semana y revisa sus fechas.',
      'Pestaña "Hoy en la lista": los productos que el cliente ve hoy. "Próximas ofertas": lo que entra después.',
      'Pestañas "Listas", "Compras" y "Mensajes": lo que los clientes armaron, compraron y recibieron.',
      '"Sincronizar lista" pone al día lo que ve el cliente con lo que hay en el panel.',
    ],
    tip: 'Los robots cargan los productos del folleto solos; aquí se revisa y corrige lo que haga falta.',
  },
  sweepstakes: {
    what: 'El sorteo en el que participa la tienda y cuánta gente se ha registrado.',
    steps: [
      'Arriba eliges o cambias el sorteo activo de la tienda.',
      'Las gráficas muestran cuántas personas participaron; puedes filtrar por fechas.',
      'Abajo está la lista de las participaciones más recientes.',
    ],
  },
  'welcome-coupons': {
    what: 'El cupón que recibe un cliente nuevo al registrarse en la tienda.',
    steps: [
      'Escribe el mensaje del cupón o sube su imagen (hace falta al menos uno de los dos).',
      'Revisa la vista previa.',
      'Guarda y luego actívalo. Con cambios sin guardar no se puede activar.',
    ],
  },
  'referral-rewards': {
    what: 'El premio para el cliente que invita a sus amigos a registrarse.',
    steps: [
      'Pon el monto del premio (mayor que cero) y guarda.',
      'Activa el programa cuando la configuración esté guardada.',
      'Abajo ves los resultados: quién invitó a más personas.',
    ],
  },
  'opt-in': {
    what: 'Los mensajes de confirmación que recibe quien se registra en la tienda, y su historial.',
    steps: [
      'Revisa cuántos registros recibieron su mensaje de confirmación.',
      'Mira el historial de los últimos 6 meses para ver si sube o baja.',
    ],
  },
  ads: {
    what: 'Los anuncios (imagen o video) que rotan en la tablet de la tienda.',
    steps: [
      'Crea un anuncio: sube la imagen o el video y pon las fechas de inicio y fin.',
      'Usa los filtros para ver sólo los activos, los pendientes o los que ya terminaron.',
      'Toca un anuncio para verlo en grande o editarlo.',
    ],
    tip: 'La fecha de fin no puede ser anterior a la de inicio.',
  },
  equipment: {
    what: 'Las tablets de la tienda y el resto de su equipo.',
    steps: [
      'Cada tablet muestra su batería y si está conectada.',
      'Toca una tablet para ver su detalle. "Captura" toma una foto de su pantalla en ese momento.',
      'Puedes ponerle un nombre a cada tablet y avisar a la tienda si la batería está baja.',
    ],
    tip: 'Las acciones se mandan a la tablet de verdad: revisa que sea la correcta.',
  },
  qr: {
    what: 'Los códigos QR y enlaces de la tienda para imprimir o compartir.',
    steps: [
      'Elige el QR que necesitas y ábrelo en grande para revisarlo.',
      'Descárgalo para imprimirlo o compartirlo.',
      'También están el QR de Raspa y gana y el enlace corto de la tienda, listo para copiar.',
    ],
  },
  cajeras: {
    what: 'Las cajeras de la tienda y cuántos clientes registró cada una.',
    steps: [
      'Elige el rango de fechas (abre en la semana actual, de lunes a domingo).',
      '"Crear cajera" pide nombre y apellido.',
      'Revisa los registros y premios de cada cajera, y la revisión de mensajes.',
    ],
  },
  customers: {
    what: 'Todos los clientes (números de teléfono) de la tienda.',
    steps: [
      'Busca un cliente por su número.',
      'Puedes importar una lista de números, exportarla o revisar cuáles ya no sirven.',
      'Un cliente inactivo no recibe campañas.',
    ],
    tip: 'Quien respondió STOP pidió no recibir mensajes: no se puede reactivar.',
  },
  billing: {
    what: 'Lo que la tienda debe y lo que ha pagado.',
    steps: [
      'Arriba ves el resumen de la deuda.',
      '"Nueva factura" crea una factura. "Registrar pago" anota un pago recibido.',
      'En la tabla, toca una factura para ver sus pagos.',
      'La tarjeta de precios guarda cuánto se le cobra a esta tienda.',
    ],
  },
  quickbooks: {
    what: 'La conexión de la tienda con QuickBooks, el programa de contabilidad.',
    steps: [
      'Vincula la tienda con su cliente de QuickBooks para ver sus facturas y pagos.',
      'Antes de sincronizar, revisa la vista previa: muestra qué va a cambiar.',
      'Confirma sólo si la vista previa se ve correcta.',
    ],
  },
};

/** Tope de la guía que viaja al bot como contexto (el servidor recorta más allá). */
export const GUIDE_CONTEXT_MAX = 1200;

/** La guía en un párrafo: el contexto que lee el bot. */
export function guideText(sectionId: string): string {
  const guide = SECTION_GUIDES[sectionId];
  if (!guide) return '';
  const text = [guide.what, ...guide.steps, guide.tip].filter(Boolean).join(' ');
  return text.slice(0, GUIDE_CONTEXT_MAX);
}
