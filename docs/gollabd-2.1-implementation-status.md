# Gollab-D 2.1 — estado de implementación

Esta rama continúa la versión 2.1 existente. No cambia la numeración del producto.

## Cambios incorporados en esta rama

- Separación de la nueva capa de funciones en `gollabd-2.1-completion.js` y `gollabd-2.1-completion.css`.
- Navegación para Biblioteca y panel de Moderación (este último solo aparece si `app_metadata.role = 'admin'`).
- Grupos públicos/privados, membresías, invitaciones de administradores y chat grupal.
- Solicitudes para unirse a proyectos; el propietario puede aceptar o rechazar solicitudes.
- Seguimiento de creadores.
- Guardado de publicaciones y organización en colecciones.
- Biblioteca privada de archivos con carpetas, carga, búsqueda, apertura y eliminación.
- Inventario de cosméticos, compra segura con RPC y equipamiento de objetos.
- Cartera, misiones diarias/semanales, recompensas y logros por primeras acciones.
- Suscripciones Realtime para notificaciones, mensajes privados y chat grupal, manteniendo el refresco periódico de mensajes como respaldo.
- Recibos de lectura en mensajes privados (estado enviado/leído), con actualización de lectura restringida al destinatario.
- Corrección de la dirección bidireccional del chat: se elimina el valor CSS inválido `direction:auto`, se usa `dir="auto"` para el texto y la vista previa muestra el contenido sin alterarlo.
- Tutorial actualizado para describir las funciones nuevas.

## Migración de base de datos

Archivo nuevo:

`supabase/migrations/20261208020000_gollabd_community_collaboration_economy.sql`

Es una migración aditiva. Añade tablas, políticas RLS, funciones RPC y políticas privadas de Storage para:
- seguidores y solicitudes de colaboración;
- grupos, integrantes y mensajes;
- guardados y colecciones;
- biblioteca privada;
- cartera, transacciones, catálogo e inventario;
- misiones, progreso y logros;
- permisos de moderación por rol de JWT.

Las migraciones están guardadas en el repositorio. El usuario confirmó el 8 de diciembre de 2026 que ejecutó los cinco scripts requeridos en su proyecto Supabase. La ejecución remota no puede verificarse desde este repositorio; todavía hacen falta pruebas funcionales con cuentas reales para confirmar permisos RLS, Storage y flujos de extremo a extremo.

## Verificaciones realizadas en esta rama

- Se volvió a descargar y revisar el `index.html` de `main` y el historial de commits hasta `d47223f`.
- Se comprobó sintácticamente el archivo JavaScript nuevo con el parser de JavaScript.
- Se verificó que el HTML enlaza los nuevos archivos, que los botones de solicitud de proyecto están presentes y que no queda `direction:auto` en el CSS.
- Se revisaron estáticamente las funciones RPC, las políticas RLS y los triggers de la migración.

## Pendiente de prueba real / alcance restante

Estas funciones no deben anunciarse como terminadas hasta probarlas con cuentas de prueba y el esquema real:
- edición/eliminación de mensajes, reacciones, respuestas, confirmación de entrega, presencia y estado de escritura;
- chat y archivos privados por proyecto, asignación de tareas e historial de cambios;
- adjuntos grupales, historial de cambios de roles y controles de invitación más avanzados;
- portadas de perfil, privacidad granular, estadísticas completas y portafolios;
- compartir colecciones y guardar proyectos dentro de colecciones desde su ficha;
- filtros avanzados de creadores por experiencia/actividad, tendencias y recomendaciones personalizadas;
- preferencias de notificaciones y tutorial con resaltado contextual de cada control;
- panel completo de administración, revisión de contenido, apelaciones y auditoría;
- pruebas de extremo a extremo en escritorio, móvil y tablet, accesibilidad, rendimiento, restauración de copias y despliegue.

La versión 2.1 existente ya contiene feed multimedia, likes/comentarios/respuestas, perfiles editables, directorio de creadores, proyectos con galería, mensajes privados con adjuntos, bloqueo/denuncia y notificaciones. Esta rama amplía esas bases; no reemplaza esas funciones.


## Reparación integral y catálogo ampliado (8 de diciembre de 2026)

- Se incorporó la sección Amistades con solicitudes enviadas/recibidas y aceptación/rechazo.
- El selector de miembros de grupos solo ofrece amistades aceptadas o personas con mensajes intercambiados en ambas direcciones. La base de datos valida esta regla al insertar miembros; no depende solo del filtro visual.
- La solicitud para unirse a un proyecto y el guardado de proyectos usan el modal propio de Gollab-D, no los cuadros nativos del navegador. El guardado de proyectos se corrigió para eliminar el último `prompt()` que quedaba en el módulo.
- Las solicitudes de colaboración muestran un estado vacío explícito y tarjetas desplazables horizontalmente.
- La tienda y las misiones tienen búsqueda, filtros y paginación.
- El inventario aparece también en la tienda y permite equipar un artículo por categoría; la aplicación visual incluye tema, color de interfaz, tipografía y fondo de perfil con valores validados.
- Se añadió una migración social y de catálogos que crea amistades, asegura columnas/bucket y genera 1,000 cosméticos y 1,000 misiones escalonadas en diez dificultades.
- **Importante:** los cambios de código están en `main`, pero la migración SQL debe ejecutarse en el proyecto Supabase real. Sin ella, las tablas, columnas, políticas y bucket no existen en producción. No se afirma que el backend esté operativo hasta ejecutar las migraciones y hacer pruebas con cuentas reales.


### Corrección de migración SQL

Durante la revisión se encontraron y corrigieron delimitadores de funciones PostgreSQL en la migración 2.1 (`AS $` / `$;` pasaron a delimitadores válidos `AS $$` / `$$;`). Los scripts anteriores de mensajes, notificaciones y bloqueo no presentaron ese problema en la revisión estática.

Para activar el backend, ejecutar los cinco archivos SQL en este orden, desde el SQL Editor del proyecto Supabase:
1. `20261207130000_private_messages_media_blocks_reports.sql`
2. `20261207150000_notifications_triggers.sql`
3. `20261208010000_repair_user_blocks_access.sql`
4. `20261208020000_gollabd_community_collaboration_economy.sql`
5. `20261208030000_gollabd_social_catalogs_and_repairs.sql`

No ejecutar el quinto antes del cuarto: el sistema de amistades y los catálogos extendidos dependen de las tablas base de 2.1.
\n\n### Verificación posterior a la ejecución del usuario\n\n- El usuario confirmó que los cinco scripts SQL terminaron correctamente.\n- Se corrigió el guardado de proyectos en colecciones para usar un modal interno y se validó sintácticamente `gollabd-2.1-completion.js` después del cambio.\n- Se añadió el script complementario `20261208040000_gollabd_achievement_backfill.sql` para acreditar primeras acciones históricas y sus recompensas sin duplicar logros ya otorgados.\n- No se ha realizado una prueba autenticada contra el proyecto Supabase real ni una prueba visual completa del sitio; no se debe afirmar que todos los módulos funcionan hasta que se validen en el navegador.\n

### Reparaciones solicitadas (8 de diciembre de 2026)

- La tienda muestra un botón de vista previa en cada artículo del catálogo; abre una simulación visual de cómo podría verse el cosmético en la interfaz de Gollab-D y permite comprarlo desde esa ventana.
- Se corrigió la función SQL de notificación de invitaciones a grupos: el INSERT ahora envía los cinco valores correspondientes a las cinco columnas (recipient_id, actor_id, type, group_id, preview).
- Se añadió una migración de reparación que garantiza misiones iniciales jugables y corrige la detección del usuario que realiza cada evento para el progreso de misiones.
- Migración adicional: supabase/migrations/20261208050000_fix_group_invites_and_missions.sql. Debe ejecutarse en Supabase después de las migraciones anteriores.
- Validación estática: JavaScript parseado correctamente y CSS con llaves balanceadas. No se ha ejecutado una prueba autenticada de compra, reclamación de misiones o invitación de miembros contra el proyecto Supabase remoto.


## Renovación 2.2 (8 de diciembre de 2026)
- Corregido el fallo de misiones: el renderizador intentaba escribir en los controles `gd21MissionCount`, `gd21MissionPrev` y `gd21MissionNext`, que no existían en el HTML dinámico. La excepción detenía también el renderizado posterior de logros. La vista ahora crea esos controles y el renderizador tolera su ausencia.
- Panel de progreso renovado con explicación de cómo obtener GD Orbs, nivel, XP, saldo, filtros y paginación de misiones.
- Nueva capa visual 2.2 para inicio, accesos rápidos, pulso de comunidad, tarjetas y recompensas.
- Compartir publicaciones desde el feed en mensajes privados o grupos, con tarjetas de vista previa en las conversaciones.
- Requiere ejecutar `supabase/migrations/20261208060000_gollabd_22_shared_posts.sql` una vez para añadir `shared_post_id` a `direct_messages` y `gd_group_messages`.
- Pendiente de prueba funcional real: ejecutar la migración 2.2, probar compartir en DM y grupo, revisar misiones/logros con una sesión real y confirmar publicación de GitHub Pages. No se declara validación de base de datos ni despliegue hasta que se compruebe en el navegador.


## Gollab-D 2.3 — tutorial público y permanente
- Se reemplazó el tutorial anterior, que dependía de iniciar sesión y consultar `profiles.tutorial_completed`, por un recorrido público que se presenta automáticamente en la primera visita del navegador.
- El recorrido contiene 21 etapas explicativas, agrupadas por bienvenida, navegación, descubrimiento, creadores, colaboración, mensajes, grupos, notificaciones, colección, tienda, GD Orbs, misiones, experiencia, biblioteca y seguridad.
- Al terminar se muestra el mensaje solicitado: «Inicia sesión para disfrutar de toda esta experiencia que te espera», con acceso al inicio de sesión/registro y opción de explorar primero.
- El tutorial se puede volver a abrir siempre desde el botón de la barra superior o el botón de la barra lateral, incluso después de haberlo terminado o saltado.
- No requiere sesión ni migración SQL; el indicador de primera visita se guarda localmente en el navegador.
- **Regla permanente de mantenimiento:** cada vez que se añada, retire o cambie una función visible de Gollab-D, actualizar las etapas, ejemplos y navegación del tutorial en el mismo ciclo de implementación. No esperar a que el usuario lo solicite.
- Validaciones estáticas: JavaScript parsea correctamente, CSS con llaves equilibradas, 21 etapas presentes, CTA final, arranque de primera visita y dos accesos persistentes verificados. Falta validar el flujo visual y de interacción en navegador real y confirmar el despliegue de GitHub Pages.



### Mejora del tutorial guiado contextual (8 de diciembre de 2026)

- El recorrido de 21 etapas deja de mostrar únicamente una ventana central durante las explicaciones.
- Cada etapa apunta a un control o sección real de Gollab-D mediante una máscara de enfoque con recorte, contorno luminoso y flecha direccional.
- La tarjeta explicativa se posiciona cerca del elemento señalado, con controles para avanzar, retroceder o salir.
- La guía intenta activar la página correspondiente y desplaza el elemento al centro de la vista antes de mostrar el foco.
- Se mantiene la bienvenida inicial, el cierre con invitación a iniciar sesión, el acceso persistente desde la barra superior/lateral y el almacenamiento local de la primera visita.
- La guía es solo de interfaz: no requiere nuevas tablas ni migraciones de Supabase.
- Verificación estática: JavaScript parseado con `new Function` y objetivos conectados a las secciones actuales del HTML. La experiencia visual, la posición de cada foco en escritorio/móvil y la publicación de GitHub Pages aún requieren prueba en navegador.



### Ajustes de estabilidad y primera visita del tutorial (8 de diciembre de 2026)

- El recorrido contextual se inicia automáticamente en la primera visita, sin requerir pulsar «Comenzar».
- Se utiliza una clave local de primera visita específica para la versión guiada, para que quienes ya vieron la presentación anterior también reciban una vez el nuevo recorrido automático.
- Al cerrar o completar el recorrido se registra la visita; el botón Tutorial permite volver a iniciarlo manualmente.
- El foco y la flecha se recalculan mediante `requestAnimationFrame`, eventos de desplazamiento/redimensionamiento y `ResizeObserver`, con reajustes tras el desplazamiento suave.
- La capa SVG deja de capturar clics sobre la página; el usuario puede interactuar con la interfaz resaltada sin que la capa decorativa bloquee los controles.
- Se renuevan los botones de navegación con gradientes, bordes luminosos, estados hover/active/focus y soporte para movimiento reducido.
- Verificación estática: JavaScript parseado correctamente; falta la prueba visual en navegador y confirmar despliegue de GitHub Pages.


## Gollab-D 2.4 — recompensas, cosméticos públicos y Golli (8 de diciembre de 2026)

- Se incrementó la escala de XP y GD Orbs en las 1,000 misiones generadas y en las misiones iniciales.
- Los hitos seleccionados entregan un cosmético concreto además de XP/Orbs. La recompensa se acredita a gd_user_inventory de forma transaccional dentro de gd_claim_mission.
- Cada misión muestra automáticamente los detalles del premio cosmético (nombre, rareza y categoría) o, cuando no tiene objeto especial, los importes de XP y GD Orbs.
- Se agregó el artículo legendario Glow (name-style-glow) y se asignó como premio a mission-project-10-20.
- Se agregó gd_public_equipped_cosmetics(uuid), una función de lectura pública que devuelve la colección de cosméticos adquiridos o ganados e indica cuáles están equipados. No expone cartera ni otros datos privados.
- Los perfiles públicos integran los cosméticos adquiridos/ganados y marcan cuáles están equipados; el estilo Glow se aplica al nombre solo cuando está equipado.
- Se agregó el chat flotante Golli y la Edge Function supabase/functions/golli-chat/index.ts. La función valida sesión, aplica una cuota de 30 mensajes diarios por usuario, llama a OpenAI Responses API con búsqueda web disponible y desactiva el almacenamiento de la respuesta (store=false). El historial del chat permanece solamente en memoria de la página.
- Migración requerida: supabase/migrations/20261208070000_gollabd_24_rewards_profiles.sql.
- Configuración de servidor requerida: desplegar la función golli-chat y añadir OPENAI_API_KEY a los secretos del proyecto Supabase. OPENAI_MODEL es opcional; el valor predeterminado en el código es gpt-6.2-astra. La clave no debe añadirse al frontend ni al repositorio.
- La búsqueda web y el uso de modelos de OpenAI pueden generar cargos en la cuenta de API. La cuota diaria inicial limita el uso, pero no garantiza un coste cero.
- El tutorial guiado pasa de 21 a 24 etapas y se inicia una vez con una nueva clave local de primera visita.
- Validaciones pendientes antes de dar por cerrada la versión: ejecutar la migración en Supabase, desplegar la Edge Function, configurar OPENAI_API_KEY, probar reclamo de objetos, perfiles públicos con varios cosméticos, límite diario de Golli y chat con fuentes. No hay prueba visual de navegador ni verificación del despliegue de Pages en este cambio.


### Activar el backend de Golli

1. Despliega la función desde el directorio del repositorio con `supabase functions deploy golli-chat`.
2. En Supabase Dashboard, abre Edge Functions → Secrets y crea `OPENAI_API_KEY` con una clave de la API de OpenAI.
3. Opcionalmente, configura `OPENAI_MODEL` si necesitas cambiar el modelo predeterminado. No guardes la clave en GitHub, HTML, JavaScript ni en una variable pública.
4. La función requiere una sesión autenticada y permite inicialmente 30 preguntas al día por usuario. El uso de la API y las búsquedas web puede generar cargos.
