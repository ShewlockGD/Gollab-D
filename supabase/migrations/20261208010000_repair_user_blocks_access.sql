-- Gollab-D: reparación del acceso a la tabla de bloqueos
-- Ejecutar en Supabase > SQL Editor si aparece "No se pudo verificar el estado del contacto".
-- No borra bloqueos ni conversaciones existentes.

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_blocks_read_participant ON public.user_blocks;
CREATE POLICY user_blocks_read_participant
ON public.user_blocks
FOR SELECT TO authenticated
USING (blocker_id = auth.uid() OR blocked_id = auth.uid());

DROP POLICY IF EXISTS user_blocks_insert_own ON public.user_blocks;
CREATE POLICY user_blocks_insert_own
ON public.user_blocks
FOR INSERT TO authenticated
WITH CHECK (blocker_id = auth.uid() AND blocked_id <> auth.uid());

DROP POLICY IF EXISTS user_blocks_delete_own ON public.user_blocks;
CREATE POLICY user_blocks_delete_own
ON public.user_blocks
FOR DELETE TO authenticated
USING (blocker_id = auth.uid());

GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
NOTIFY pgrst, 'reload schema';
