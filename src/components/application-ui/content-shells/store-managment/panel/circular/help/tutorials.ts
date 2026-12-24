/**
 * Guías de «Cómo se hace» del panel de circular y listas: una guía por tarea, paso a paso, con las
 * palabras exactas de los botones. `video` (URL mp4 o de Cloudinary) es opcional: cuando se
 * grabe el video de una guía se pega acá y el modal lo reproduce arriba de los pasos.
 */
import type { PanelTab } from '../header/tabs';

export type Tutorial = {
  id: string;
  title: string;
  /** Para qué sirve, en una línea. */
  goal: string;
  /** Pestañas donde esta guía es la que se abre primero. */
  tabs: PanelTab[];
  video?: string;
  steps: { do: string; why?: string }[];
};

export const TUTORIALS: Tutorial[] = [
  {
    id: 'review',
    title: 'Revisar la lista de hoy',
    goal: 'Que lo que ven los clientes coincida con el flyer: los productos salen solos, tú los revisas y corriges.',
    tabs: ['products'],
    steps: [
      {
        do: 'Entra a «Hoy». La tarjeta de arriba dice qué flyer o circular manda hoy, hasta qué fecha y cuál entra después.',
        why: 'Las fechas las lleva la IA: cuando algo vence, esos productos se ocultan solos.',
      },
      {
        do: 'Toca el botón flotante «Ver flyer o circular» para tener el arte a la vista mientras revisas.',
      },
      {
        do: 'Compara fila por fila: nombre, precio de oferta, precio regular, letra chica y foto. Lo que ves en la tabla ya lo ve el cliente.',
        why: 'Los productos salen solos en la fecha del flyer; no hay que aprobar nada para que salgan.',
      },
      {
        do: 'Si algo está mal, haz clic encima y corrígelo ahí mismo. Enter guarda, Esc deshace.',
        why: 'Cada corrección queda protegida y la IA aprende de ella para la próxima semana.',
      },
      {
        do: '¿Se ven productos de un flyer viejo o repetidos? Toca «Más herramientas» → «Sincronizar lista», marca la casilla de confirmación y elige "Dejar sólo el flyer" (o "Dejar sólo el circular"). Otra forma: «Arreglar con IA», en la tarjeta de arriba.',
        why: 'Deja visible sólo lo de la pieza vigente, quita los repetidos y registra quién verificó la lista.',
      },
    ],
  },
  {
    id: 'edit-row',
    title: 'Corregir un producto',
    goal: 'Arreglar lo que la IA leyó mal sin salir de la tabla.',
    tabs: [],
    steps: [
      { do: 'Haz clic en el dato que quieres cambiar: nombre, marca, tamaño o cualquier precio.' },
      {
        do: 'Letra chica: escribe la condición tal como sale en el flyer ("2 for $5", "with $20 purchase").',
      },
      {
        do: 'Caja: si sólo se vende por caja, escribe cuánto trae ("15 lb"). Límite: el máximo por cliente. "Mostrador": un clic lo marca o lo quita.',
        why: 'Es lo que el cliente reclama en la caja si no sale en su lista.',
      },
      {
        do: 'Para cambiar la foto toca el lápiz junto al nombre: puedes subir, pegar, recortar del circular o crearla con IA.',
      },
      {
        do: 'El interruptor de «En la lista» decide si el cliente lo ve (Visible) o no (Oculto). Deja el cursor quieto sobre cualquier campo y aparece una ayuda que dice para qué sirve.',
      },
    ],
  },
  {
    id: 'find',
    title: 'Buscar productos vencidos o viejos',
    goal: 'Encontrar algo que ya no sale en la lista por defecto.',
    tabs: [],
    steps: [
      {
        do: '«Hoy» abre en «Visibles»: lo que el cliente ve ahora. Lo de flyers vencidos no aparece ahí.',
      },
      { do: 'Escribe el nombre en «Buscar producto»: busca en todos, vencidos incluidos.' },
      {
        do: 'O cambia a «Ocultos» o «Todo» para verlos sin buscar. En «Más herramientas» hay más formas de ver: por revisar, esperan fecha, sólo lo de hoy.',
      },
    ],
  },
  {
    id: 'upcoming',
    title: 'Revisar la semana que viene',
    goal: 'Dejar corregido el próximo flyer antes de que salga solo en su fecha.',
    tabs: ['upcoming'],
    steps: [
      {
        do: 'Entra a «Próximo». Cada tarjeta es un flyer o circular con el día en que sale.',
      },
      { do: 'Toca un producto para corregir nombre, precio o foto antes de que salga.' },
      {
        do: 'No hay que aprobar nada: la tarjeta dice «Salen solos ese día» y ese día se publican solos.',
        why: 'Lo que corrijas antes de la fecha es lo que va a ver el cliente.',
      },
      {
        do: '¿Urge? «Sacarlos hoy» publica toda la tarjeta sin esperar la fecha. Dentro de un producto, «Sacarlo hoy mismo» publica sólo ése y «No sacar este producto» lo quita.',
      },
    ],
  },
  {
    id: 'circular',
    title: 'Subir el circular de la semana',
    goal: 'Cargar el PDF del circular para que la IA lea los productos.',
    tabs: ['circular'],
    steps: [
      {
        do: 'En «Subir», arrastra el PDF (o toca «Traer del link»), pon «Empieza» y «Termina» y toca «Subir y leer productos».',
      },
      {
        do: 'La IA lee cada página, carga los productos y revisa su propio trabajo. La pantalla avisa cuando termina; el detalle está en Ajustes → «Avanzado · agentes de IA».',
      },
      {
        do: 'Si sale un aviso de que la lectura falló, toca "Reintentar ahora".',
      },
      { do: 'Cuando termine, ve a «Hoy» y sigue la guía "Revisar la lista de hoy".' },
    ],
  },
  {
    id: 'campaign-list',
    title: 'Campaña con la lista escrita del cliente',
    goal: 'Usar la lista que manda la tienda como la fuente más confiable.',
    tabs: [],
    steps: [
      { do: 'En Campañas → crear campaña, sube el arte (imagen) como siempre.' },
      {
        do: 'Pega en "Lista de productos (opcional)" el texto tal cual lo mandó la tienda.',
        why: 'Esa lista manda: nombres y precios salen de ahí; el arte sólo aporta las fotos.',
      },
      {
        do: 'Al agendar, la IA carga los productos con la fecha de la campaña y avisa qué no cuadra entre la lista y el arte.',
      },
      { do: 'Sale solo en la fecha de la campaña: revísalo y corrígelo como cualquier flyer.' },
    ],
  },
  {
    id: 'lists',
    title: 'Ver listas y compras de clientes',
    goal: 'Saber qué arman y qué compran los clientes de la tienda.',
    tabs: ['lists', 'purchases', 'messages', 'postcard'],
    steps: [
      {
        do: 'En «Clientes» están las listas que armaron los clientes: quién, en qué estado, cuántos productos, sus puntos y cuándo vence.',
      },
      {
        do: 'Toca una lista para ver sus productos. «Validar» le da los puntos al cliente.',
      },
      { do: '«Ver compras» abre debajo lo que compraron y los productos más pedidos.' },
      {
        do: '«Enviarme una prueba» arma la lista de un cliente y le manda el mensaje con su link, para ver cómo llega.',
      },
    ],
  },
  {
    id: 'agents',
    title: 'Qué hace la IA',
    goal: 'Entender quién hace qué y dónde ver si algo falló.',
    tabs: ['agents', 'config'],
    steps: [
      {
        do: 'En Ajustes → «Avanzado · agentes de IA» ves qué leyó cada agente, qué corrigió y quién verificó la lista.',
      },
      {
        do: 'Ellos manejan las fechas: publican cada flyer o circular en su día y ocultan lo vencido.',
        why: 'Por eso conviene revisar «Próximo» antes de la fecha: sale tal como esté.',
      },
      {
        do: 'Si una tienda no quiere lista o es «Sólo flyer», se cambia en «Ajustes» y se guarda con «Guardar ajustes».',
      },
    ],
  },
];

/** La guía que se abre primero según la pestaña en la que está la persona. */
export const tutorialFor = (tab: PanelTab) =>
  TUTORIALS.find((t) => t.tabs.includes(tab)) ?? TUTORIALS[0];
