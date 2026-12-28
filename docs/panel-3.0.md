# Panel admin 3.0: qué se ha hecho

Registro del rediseño del panel administrativo al estilo "3.0". Dice qué pantallas ya cambiaron, qué reglas siguen y qué quedó pendiente. Se actualiza cada vez que un módulo pasa a 3.0.

Última actualización: 27 de diciembre de 2026.

## Estado por módulo

| Módulo | Pantallas | Estado |
|---|---|---|
| Panel de tienda (Store Info) | 13 secciones | En producción |
| Tiendas | Mapa, Marcas, Citas y agenda, Contratos | En producción |
| Campañas | 10 páginas | En producción |
| Sorteos | Sorteos y eventos, Crear, Editar, Resultados, Premios, Tablero de sorteos | En producción |
| Resto del panel | — | Sin empezar |

## Las reglas del 3.0

Salen de lo que el dueño del producto pidió y rechazó al ver el panel en producción. Toda pantalla nueva o rehecha las cumple.

1. **Sin fondos negros ni oscuros** en tarjetas, botones, pestañas ni avisos. Superficies blancas y el rosado de la marca como único acento.
2. **Letra contenida.** Título de página 22 px, texto 13–14 px, cifras grandes sólo en los números del resumen.
3. **Sin frases en MAYÚSCULAS.** Sólo las etiquetas chicas (el rótulo sobre el título y los encabezados de tabla).
4. **Un solo botón rosado por pantalla:** la acción principal. Lo demás va con borde o como texto.
5. **Español simple**, que entienda alguien no técnico. Nada de inglés ni jerga.
6. **Poco scroll y siempre el mismo orden:** título → números del resumen en una fila → pestañas y filtros en una fila → contenido.
7. **Primero el teléfono:** todo se usa a 360 px de ancho, sin scroll horizontal de la página.
8. **Nada que no se entienda:** cada control con su etiqueta; lo que borra o cuesta dinero pide confirmación con palabras claras.

## Cómo está armado

- **El kit** vive en `src/components/application-ui/content-shells/store-managment/panel-kit.tsx`. Piezas: `PageHeader`, `PanelCard`, `SectionHeader`, `FieldGrid`/`Field`, `StatRow`/`StatTile`, `Segmented` (pestañas), `FilterPill`, `StatusPill`, `EmptyBlock` y `kitButton` (`outline` y `primary`). Las pantallas lo importan; no lo copian.
- **Tablas:** estilos y "Ver más" en `store-managment/panel/billing/billing-ui.tsx`.
- **Código limpio** (ver `ARCHITECTURE.md`): la página (`page.tsx`) queda en unas 20 líneas y sólo monta la pantalla; los datos van en hooks propios con React Query; los componentes son chicos y hacen una sola cosa; los formularios usan react-hook-form + zod.
- **Ojo con `variant="caption"`:** el tema global lo pone en mayúsculas. En 3.0 el tamaño se da con `sx`.

## Panel de tienda (Store Info 3.0)

Ruta: `/admin/management/stores/edit/[id]?tag=<sección>`. Fue el primer módulo y el que definió el estilo, calcado sección por sección del diseño "Store Info 3.0".

**Menú lateral de la tienda**, en cuatro grupos:

| Grupo | Secciones |
|---|---|
| La tienda | Perfil · Marca y colores |
| Marketing | Campañas · Circular y listas · Sorteos · Cupones y referidos · Captación · Publicidad |
| Operación | Tablets y equipos · Links y QR · Cajeras |
| Datos y dinero | Clientes · Facturación |

**Qué cambió**

- **Barra superior simple:** "‹ Tiendas" a la izquierda; a la derecha "¿Cómo se usa?" y una sola caja con "Abrir Kiosko" y "Abrir Merchant". El nombre de la tienda está en el menú lateral, no repetido en la barra. Al crear una campaña, la flecha dice "‹ Campañas".
- **Menú lateral** con la tarjeta de la tienda (logo, estado, clientes, número por el que envía), buscador de secciones, y opción de colapsarlo.
- **Cada sección** usa la misma cabecera (grupo, título, para qué sirve, acciones) y el mismo marco.
- **Campañas de la tienda:** números generales en una fila (mensajes enviados por SMS, MMS, etc.), compactos. "Crear campaña" y "RCS" abren en pestaña nueva.
- **Facturación:** pestañas Resumen · Facturas y pagos · Tarifas · QuickBooks. Las tablas muestran 10 filas y "Ver más" (antes 324 filas de una vez).
- **Circular y listas:** cinco pestañas (Hoy · Próximo · Subir · Clientes · Ajustes).
- **Cupones y referidos** quedaron en una sola sección; QuickBooks pasó a ser una pestaña de Facturación. Los enlaces viejos siguen funcionando.
- **Clientes:** primero los que reciben campañas y los más nuevos (el servidor acepta `sort=recent`).
- **Circular y listas → Próximo:** cada producto es una tarjeta grande con foto, oferta y precio regular a la vista, y se corrige ahí mismo. La ficha chica que había que abrir una por una se quitó por pedido de quien revisa los productos. En pantallas de 1400 px o más el flyer queda al lado. "$4.99" → "$4.99/lb" ya no cuenta como cambio de precio.
- **Aviso de cambios sin guardar** al cambiar de sección.
- **Guías "¿Cómo se usa?"** por sección, y el bot (Sweepstouch Bot) conoce la sección abierta para explicarla.
- **El botón flotante del bot** ya no aparece en pantallas de crear o editar (crear campaña, constructor RCS, Perfil, Marca y colores, y rutas `/create`, `/edit`, `/new`), donde tapaba el botón de guardar.

**Lo que el diseño pide y todavía no existe** (necesita servidor o datos): activar o desactivar un cliente por tienda (hoy es global); "Duplicar" cualquier campaña (hoy sólo la última); nombre del cliente en QuickBooks, acuerdo sugerido y membresía mensual; monto del premio de cajera y editar o desactivar cajera; "Cambiar de tienda", "Usar colores de la marca" y "Activar en Juegos".

## Tiendas

Las cuatro páginas del módulo además del Listado.

| Página | Ruta | Cómo quedó |
|---|---|---|
| Mapa | `/admin/applications/maps` | Cuatro números (Tiendas, Activas, Clientes, Sin ubicación), una fila de filtros y el mapa ocupando el resto de la pantalla, con leyenda de colores. "Descargar en Excel" funciona (antes había un botón "Export" que no hacía nada). |
| Marcas | `/admin/management/brands` | Números en una fila, buscador con Todas / Activas / Inactivas, tabla con logo, estado y tiendas activas. Botón principal: "Nueva marca". |
| Citas y agenda | `/admin/management/stores/appointments` | Cuatro números, pestañas Citas / Calendario / Mis horarios, fechas en español. Botón principal: "Agregar horario", con un diálogo de día y hora. |
| Contratos | `/admin/management/stores/contracts` | Cinco números, buscador con pastillas de estado, estados en español. Botón principal: "Nuevo contrato". El desglose del costo está en "Ver detalle". |

**Cambios de comportamiento**

- Citas: se quitó el selector de duración (30 min, 1 h, 2 h) porque nunca se enviaba al servidor; los horarios duran una hora.
- Marcas: el diálogo ya no acepta arrastrar la imagen ni `.mp4` como logo. El mismo diálogo se usa en "Crear tienda".
- Contratos: el buscador espera a que se termine de escribir antes de buscar.
- Mapa: "Tiendas candidatas" (módulo Promotoras) comparte el mapa y muestra los marcadores nuevos.

**Etiquetas por confirmar:** "Por firmar" para contratos creados; "Ya es cliente" y "Ya se le contactó" en citas; "cadenas" en la descripción de Marcas.

## Campañas

Las diez páginas del módulo. Todas abren igual: rótulo "Campañas", título, una frase que dice para qué sirve, los números del resumen y luego el contenido.

**Menú compacto: 6 opciones en vez de 10** (27 de diciembre). Las pantallas del mismo tema comparten una opción y se cambia entre ellas con el botón doble de la barra de arriba. Ninguna página ni dirección cambió; el buscador (Ctrl+K) las sigue encontrando por su nombre.

| Orden | Opción | Pantallas |
|---|---|---|
| 1 | Listado | Ver y crear campañas |
| 2 | Mensajes | Mensajes de confirmación · Generador MMS |
| 3 | Solicitudes | Lo que piden las tiendas por WhatsApp |
| 4 | RCS | Monitoreo RCS · Matriz RCS |
| 5 | Promociones | Anuncios · Ventas secretas |
| 6 | Audiencia | Relleno audiencia · Recaptura de números (sólo administración) |

Si un rol sólo puede ver una de las dos pantallas, le sale esa con su propio nombre.

**Navegación de todo el panel** (mismo día): en la barra lateral queda abierto el módulo en el que estás y se cierra al pasar a otro; "Inicio" ya no muestra una flecha que no abría nada; las pestañas de arriba van más juntas y en el teléfono se deslizan con el dedo, sin flechas, con la activa siempre completa.

Los permisos por rol no cambiaron.

**Página por página**

| Página | Ruta | Cómo quedó |
|---|---|---|
| Listado | `/admin/management/campaings` | Título "Todas las campañas". Números generales (enviados, entrega, SMS, MMS, costo), pestañas por estado, buscador por título (nuevo en pantalla; el servidor ya lo aceptaba) y "Más filtros" con etiqueta. Botón principal: "Nueva campaña". |
| Solicitudes | `/admin/management/campaign-requests` | Seis números por estado, filtros de tienda y estado, y la lista. El detalle abre aparte y se edita en un diálogo. No tiene botón rosado: aquí no se crea nada, las solicitudes llegan por WhatsApp. |
| Generador MMS | `/admin/management/mms` | Cuatro pasos numerados: Tienda y flyer → Productos → Recetas → Prueba y envío, con la vista previa del teléfono al lado. La página pasó de 956 líneas a 10. |
| Mensajes de confirmación | `/admin/management/campaings/optin` | Reporte de sólo lectura: período (este mes, mes pasado… o las fechas "Desde" y "Hasta", siempre a la vista), cuatro números y la tabla por tienda, que se ordena por columna. Botón principal: "Descargar reporte". |
| Monitoreo RCS | `/admin/dashboards/campaign-analytics` | Cuatro números, un solo juego de filtros (tienda y período) para toda la página, y pestañas Resumen · Campañas · Productos · Clientes · Tienda · En vivo. La página pasó de 685 líneas a 10. |
| Matriz RCS | `/admin/management/rcs-matrix` | Cuatro números, filtro de período y de respuesta al WhatsApp, tiendas a la izquierda y "Personas por atender" a la derecha, separadas en "Sin pagar" y "Con lista". Botón principal: "Enviar WhatsApp a todas". |
| Anuncios | `/admin/management/ads` | Cuatro números (todos, activos, programados, terminados), buscador con pastillas de estado y tabla con la imagen, las fechas en palabras y dónde se muestra. Botón principal: "Nuevo anuncio". |
| Ventas secretas | `/admin/management/secret-sales` | Primero se elige la tienda; después salen sus ventas, sus números y los registros. Botón principal: "Nueva venta secreta" (apagado hasta elegir tienda). |
| Relleno audiencia | `/admin/management/campaings/audience-experiment` | Explica en una frase qué hace, muestra si está prendido o apagado, los números del mes y el historial. Ajustes en su propia pestaña. |
| Recaptura de números | `/admin/management/campaings/recapture` | Cinco números y tres pasos numerados: tienda inactiva → tienda activa cercana → preparar la invitación. Botón principal: "Preparar la invitación". |

**Confirmaciones nuevas** (regla 8: lo que escribe o cuesta dinero pregunta primero). Son sólo de pantalla; el servidor no cambió.

- Relleno audiencia: antes de "Reponer lo de hoy" (agrega clientes a tiendas).
- Generador MMS: antes de "Generar MMS para todos".
- Monitoreo RCS: antes de mandar el WhatsApp al dueño de la tienda.
- Ventas secretas: antes de pausar una venta.

**Otros cambios de comportamiento**

- Monitoreo RCS: el período arranca en "Todo" en todas las pestañas. Antes Tienda, Cliente y Comparar arrancaban en 30 días. Se quitaron cuatro consultas repetidas al servidor.
- Solicitudes: se quitaron los botones "Aprobar" y "Cambios" que no hacían nada; la lista trae 25 por página, fijo; las fechas muestran el día correcto (salían un día antes).
- Matriz RCS: en el archivo descargado cambiaron un poco los textos de "Estado" y el formato de fecha. Se quitó el modo "enviar a un número escrito a mano", al que no se podía llegar.
- Recaptura: el diálogo de agendar valida al enviar y dice qué falta.
- Anuncios: el diálogo de carga masiva por imagen sólo cambió de textos y estilo.
- Monitoreo RCS, pestaña "En vivo": la consola de pedidos pasó de fondo oscuro tipo terminal a fondo claro. Es la misma del tablero de Soporte, que también cambia.
- Menú lateral y vista previa del saludo de WhatsApp: se corrigió una búsqueda que partía el texto por la letra "s" en vez de por espacios.

**Ajustes del 24 de diciembre, tras verlo en producción**

- Listado: la tienda es la primera columna, con logo y nombre completo (hasta dos líneas). Antes iba segunda y cortada.
- Listado: las acciones de cada fila (ver, editar, eliminar) son iconos con su nombre al pasar el mouse, en la misma línea del tipo de mensaje.
- Crear campaña: la franja de arriba dice primero el nombre de la tienda y debajo "Sale por" con el número.

**Comparte código con el panel de tienda.** El listado de campañas y el diálogo "Enviar prueba" del MMS son los mismos de la sección Campañas de cada tienda, así que sus mejoras (estados de carga y error, barra de progreso, "Más filtros" con etiqueta) se ven en los dos lados.

**Limpieza.** Se borraron 31 archivos sin uso, entre ellos `src/components/campaign-requests/`, `src/components/analytics/`, `src/components/monitor/` y unas 2,350 líneas muertas de la Matriz RCS. Cada página nueva vive en su carpeta de `content-shells/` (`campaign-requests`, `optin-mms`, `mms-generator`, `rcs-monitor`, `rcs-matrix`, `secret-sales`, `audience-experiment`, `recapture`), con su hook de datos y sus pruebas.

**Pendiente en Campañas**

- `STATUS_LABELS` y `STATUS_COLORS` de `campaign-request.service.ts` quedaron sin uso.
- Nada de lo que guarda, envía o borra se probó contra el servidor: la revisión fue de sólo lectura. Hay que probar a mano: crear campaña, editar una solicitud, generar un MMS, reponer el relleno, agendar una recaptura, crear un anuncio y una venta secreta.

## Sorteos

| Página | Ruta | Cómo quedó |
|---|---|---|
| Sorteos y eventos | `/admin/management/sweepstakes` | Dos vistas: Sorteos de tiendas y Eventos (`?vista=eventos`). Tres números y la tabla. Abre en "En curso". |
| Crear | `…/sweepstakes/create` | Cuatro pasos: Lo básico · Premios · Participación · Imágenes. Cada campo dice para qué sirve. Al lado, "Así va tu sorteo": qué falta y cómo le llega el mensaje al cliente. |
| Editar | `…/sweepstakes/[id]/checklist` | Tres pestañas: Datos del sorteo · Pasos · Mensaje. Los datos usan el mismo formulario de Crear. |
| Resultados | `…/sweepstakes/[id]/stats` | Cinco números, dos filtros y las pestañas Resumen · Por tienda · Participantes. |
| Premios | `/admin/management/prizes` y `/create` | Lista con foto y buscador; formulario corto para crear. |
| Tablero | `/admin/dashboards/sweepstakes` | Registros de hoy contra ayer, por sorteo y tiendas por revisar. |

**Por qué no se entendían los filtros.** Dos opciones buscaban estados que el servidor no tiene (`n progress` y `draft`), así que siempre salían vacías; el tablero hacía lo mismo con `active` y `finished`. El servidor sólo conoce tres: `in progress`, `completed` y `cancelled`. Ahora son botones a la vista: En curso · Terminados · Cancelados · Todos. Si una búsqueda no encuentra nada, ofrece buscar en todos.

**Cambios de comportamiento**

- Nada se crea hasta el último paso, y un doble clic en "Siguiente" no crea el sorteo.
- La imagen principal de más de 500 KB se achica sola.
- "Cuántos ganadores" se guarda al editar. Antes el servidor no lo devolvía ni lo guardaba. **Se publica primero el panel y después el servidor**: con el formulario viejo, el servidor nuevo guardaría siempre 1.

**Pendiente**

- Resultados: la fecha "Hasta" no incluye ese día, y "hoy" corta cerca de las 7 pm de Nueva York.
- Resultados: la lista de participantes no respeta el filtro "Cómo se registraron".
- Premios: no se pueden editar, sólo crear y eliminar.

**Dónde está el código:** `content-shells/sweepstakes/` (`list`, `form`, `manage`), `event-stores`, `prizes`, `sweepstake-stats` y `sweepstakes-dashboard`.

## Cómo se prueba

| Qué | Comando |
|---|---|
| Tipos | `npx tsc --noEmit -p .` |
| Estilo de código | `npx eslint --quiet <archivos>` |
| Pruebas de componentes (Jest + Testing Library) | `npm test` |
| Pruebas en navegador (Playwright) | `npm run test:e2e`, con `E2E_EMAIL`, `E2E_PASSWORD` y `E2E_STORE_ID` |
| Compilación de producción | `npm run build` |

Las pruebas de navegador cortan toda llamada que no sea de lectura, para no escribir en producción. Por eso guardar, enviar y borrar se prueban a mano.

## Pendiente general

- React Doctor avisa "staged regressions" en cada commit del rediseño. No bloquea y no se ha revisado.
- Las pruebas de Playwright del panel de tienda existen pero no se han corrido.
- Archivos viejos sin uso por limpiar: `panel/sweepstakes/OptinConfirmationCard.tsx`, `panel/sweepstakes/CampaignHoldCard.tsx`, `tables/customers/customers-grid.tsx` y los componentes viejos de `tables/cashiers/`.
