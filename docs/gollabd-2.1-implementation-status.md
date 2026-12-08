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

**La migración está guardada en el repositorio, pero no se ha ejecutado en el proyecto remoto de Supabase.** Debe ejecutarse después de las migraciones previas de mensajes/denuncias y notificaciones. No se debe publicar la capa nueva como completamente operativa hasta aplicar la migración y comprobar las políticas RLS y Storage en el proyecto real.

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
- La solicitud para unirse a un proyecto y el guardado de proyectos usan el modal propio de Gollab-D, no los cuadros nativos del navegador.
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
