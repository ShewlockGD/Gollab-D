-- Gollab-D 2.2 — publicaciones compartidas en conversaciones privadas y grupos.
-- Migración aditiva e idempotente. Ejecutar después de las migraciones 2.1.
-- No modifica ni elimina mensajes existentes.

ALTER TABLE public.direct_messages
  ADD COLUMN IF NOT EXISTS shared_post_id uuid
    REFERENCES public.posts(id) ON DELETE SET NULL;

ALTER TABLE public.gd_group_messages
  ADD COLUMN IF NOT EXISTS shared_post_id uuid
    REFERENCES public.posts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS direct_messages_shared_post_idx
  ON public.direct_messages(shared_post_id)
  WHERE shared_post_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS gd_group_messages_shared_post_idx
  ON public.gd_group_messages(shared_post_id)
  WHERE shared_post_id IS NOT NULL;

-- Los permisos de tabla existentes para participantes siguen aplicando.
-- Se limita el contenido de los mensajes compartidos a un resumen breve;
-- el post original conserva sus permisos y su contenido completo.
NOTIFY pgrst, 'reload schema';
