# Gollab-D
Geometry Dash Collaboration Hub

## Gollab-D 2.1
La rama de continuación de 2.1 amplía colaboración, grupos, biblioteca, colecciones, progresión y personalización.

Consulta [el estado detallado de implementación](docs/gollabd-2.1-implementation-status.md), incluyendo la migración de Supabase y las pruebas que todavía faltan.

**Importante:** el usuario confirmó que ejecutó correctamente los cinco scripts SQL principales en Supabase. Se añadió un sexto script complementario para acreditar logros históricos de cuentas existentes: `supabase/migrations/20261208040000_gollabd_achievement_backfill.sql`. Ejecútalo después de los cinco anteriores si quieres que las acciones realizadas antes de instalar las migraciones también cuenten para los logros. La conexión real y los flujos todavía requieren pruebas desde el navegador; consulta el documento de estado.


Reparaciones adicionales de 2.1: cada artículo de la tienda incluye vista previa; la migración `20261208050000_fix_group_invites_and_missions.sql` corrige invitaciones a grupos y asegura misiones iniciales/progreso. Ejecuta esta migración después de las anteriores en Supabase.
