# Gollab-D
Geometry Dash Collaboration Hub

## Gollab-D 2.1
La rama de continuación de 2.1 amplía colaboración, grupos, biblioteca, colecciones, progresión y personalización.

Consulta [el estado detallado de implementación](docs/gollabd-2.1-implementation-status.md), incluyendo la migración de Supabase y las pruebas que todavía faltan.

**Importante:** el usuario confirmó que ejecutó correctamente los cinco scripts SQL principales en Supabase. Se añadió un sexto script complementario para acreditar logros históricos de cuentas existentes: `supabase/migrations/20261208040000_gollabd_achievement_backfill.sql`. Ejecútalo después de los cinco anteriores si quieres que las acciones realizadas antes de instalar las migraciones también cuenten para los logros. La conexión real y los flujos todavía requieren pruebas desde el navegador; consulta el documento de estado.


Reparaciones adicionales de 2.1: cada artículo de la tienda incluye vista previa; la migración `20261208050000_fix_group_invites_and_missions.sql` corrige invitaciones a grupos y asegura misiones iniciales/progreso. Ejecuta esta migración después de las anteriores en Supabase.


## Gollab-D 2.2
La renovación 2.2 mejora el panel de inicio y recompensas, corrige el renderizado de misiones/logros y permite compartir publicaciones en mensajes privados y grupos. Ejecuta `supabase/migrations/20261208060000_gollabd_22_shared_posts.sql` después de las migraciones 2.1 para activar las referencias a publicaciones compartidas.


## Gollab-D 2.3 — tutorial interactivo
El tutorial público de 21 etapas se inicia automáticamente en la primera visita al nuevo recorrido guiado y funciona de forma contextual: oscurece el fondo, recorta un foco alrededor del elemento explicado, dibuja una flecha y coloca una tarjeta de instrucciones junto al control. Desplaza automáticamente la página cuando el objetivo está fuera de vista y termina invitando a iniciar sesión o crear una cuenta. Se puede repetir en cualquier momento desde «Tutorial» en la barra superior o «Volver a ver el tutorial» en la barra lateral. No requiere migración de Supabase.

**Regla de desarrollo:** cada nueva función pública o cambio importante de navegación debe reflejarse en el tutorial durante la misma actualización.


## Gollab-D 2.4 — recompensas, perfiles y Golli

- Las misiones muestran la recompensa antes de reclamarla: XP, GD Orbs y, en hitos especiales, una vista previa del cosmético.
- La progresión de XP y Orbs escala de forma más notoria con la dificultad y la cantidad de acciones.
- Al reclamar un hito, su cosmético se acredita en el inventario. El usuario puede equiparlo y el perfil público muestra los cosméticos comprados o ganados y señala cuáles están equipados, sin exponer la cartera ni otros datos privados.
- Se añade el artículo legendario Glow y una recompensa emblemática para una misión de proyectos de dificultad máxima.
- Golli es un asistente virtual de Geometry Dash que usa OpenAI Responses API y búsqueda web cuando hacen falta datos actuales. El chat se mantiene en memoria del navegador, requiere sesión, cita fuentes cuando están disponibles y limita inicialmente a 30 preguntas por usuario y día.
- Backend de Golli: supabase/functions/golli-chat/index.ts. La clave OPENAI_API_KEY debe configurarse como secreto de Supabase; nunca se coloca en el HTML o JavaScript público.
- Migración nueva: supabase/migrations/20261208070000_gollabd_24_rewards_profiles.sql. Ejecutarla una vez en Supabase.
- La integración de Golli no responde hasta desplegar la Edge Function y configurar el secreto de OpenAI. El proveedor de IA y sus búsquedas pueden generar cargos de API.


### Activar el backend de Golli

1. Despliega la función desde el directorio del repositorio con `supabase functions deploy golli-chat`.
2. En Supabase Dashboard, abre Edge Functions → Secrets y crea `OPENAI_API_KEY` con una clave de la API de OpenAI.
3. Opcionalmente, configura `OPENAI_MODEL` si necesitas cambiar el modelo predeterminado. No guardes la clave en GitHub, HTML, JavaScript ni en una variable pública.
4. La función requiere una sesión autenticada y permite inicialmente 30 preguntas al día por usuario. El uso de la API y las búsquedas web puede generar cargos.
