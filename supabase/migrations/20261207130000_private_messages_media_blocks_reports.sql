-- Gollab-D: mensajes privados multimedia, bloqueos y denuncias
-- Ejecuta este archivo UNA SOLA VEZ desde Supabase > SQL Editor.
-- No elimina mensajes ni archivos existentes.

ALTER TABLE public.direct_messages
  ALTER COLUMN content SET DEFAULT '';

ALTER TABLE public.direct_messages
  DROP CONSTRAINT IF EXISTS direct_messages_content_check;

ALTER TABLE public.direct_messages
  ADD CONSTRAINT direct_messages_content_check
  CHECK (char_length(content) <= 2000);

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reported_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 80),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 1500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewing','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (reporter_id <> reported_id)
);

CREATE TABLE IF NOT EXISTS public.direct_message_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.direct_messages(id) ON DELETE CASCADE,
  uploader_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bucket_id text NOT NULL DEFAULT 'gollabd-private-messages',
  object_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image','video','audio','file')),
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 52428800),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx ON public.user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS user_reports_created_idx ON public.user_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS dm_media_message_idx ON public.direct_message_media(message_id);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direct_message_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_blocks_read_participant ON public.user_blocks;
CREATE POLICY user_blocks_read_participant ON public.user_blocks
  FOR SELECT TO authenticated
  USING (blocker_id = auth.uid() OR blocked_id = auth.uid());

DROP POLICY IF EXISTS user_blocks_insert_own ON public.user_blocks;
CREATE POLICY user_blocks_insert_own ON public.user_blocks
  FOR INSERT TO authenticated
  WITH CHECK (blocker_id = auth.uid() AND NOT EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE b.blocker_id = auth.uid() AND b.blocked_id = user_blocks.blocker_id
      AND b.blocked_id = user_blocks.blocked_id
  ));

DROP POLICY IF EXISTS user_blocks_delete_own ON public.user_blocks;
CREATE POLICY user_blocks_delete_own ON public.user_blocks
  FOR DELETE TO authenticated
  USING (blocker_id = auth.uid());

DROP POLICY IF EXISTS user_reports_insert_own ON public.user_reports;
CREATE POLICY user_reports_insert_own ON public.user_reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid() AND reported_id <> auth.uid());

DROP POLICY IF EXISTS user_reports_read_own ON public.user_reports;
CREATE POLICY user_reports_read_own ON public.user_reports
  FOR SELECT TO authenticated
  USING (reporter_id = auth.uid());

DROP POLICY IF EXISTS dm_media_read_participant ON public.direct_message_media;
CREATE POLICY dm_media_read_participant ON public.direct_message_media
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.direct_messages m
      WHERE m.id = message_id
        AND (m.sender_id = auth.uid() OR m.receiver_id = auth.uid())
        AND NOT EXISTS (
          SELECT 1 FROM public.user_blocks b
          WHERE (b.blocker_id = m.sender_id AND b.blocked_id = m.receiver_id)
             OR (b.blocker_id = m.receiver_id AND b.blocked_id = m.sender_id)
        )
    )
  );

DROP POLICY IF EXISTS dm_media_insert_sender ON public.direct_message_media;
CREATE POLICY dm_media_insert_sender ON public.direct_message_media
  FOR INSERT TO authenticated
  WITH CHECK (
    uploader_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.direct_messages m
      WHERE m.id = message_id AND m.sender_id = auth.uid()
        AND NOT EXISTS (
          SELECT 1 FROM public.user_blocks b
          WHERE (b.blocker_id = m.sender_id AND b.blocked_id = m.receiver_id)
             OR (b.blocker_id = m.receiver_id AND b.blocked_id = m.sender_id)
        )
    )
  );

-- Mensajes: los bloqueos impiden leer y enviar mensajes en ambas direcciones.
DROP POLICY IF EXISTS direct_messages_read ON public.direct_messages;
CREATE POLICY direct_messages_read ON public.direct_messages
  FOR SELECT TO authenticated
  USING (
    (sender_id = auth.uid() OR receiver_id = auth.uid())
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.blocker_id = direct_messages.sender_id AND b.blocked_id = direct_messages.receiver_id)
         OR (b.blocker_id = direct_messages.receiver_id AND b.blocked_id = direct_messages.sender_id)
    )
  );

DROP POLICY IF EXISTS direct_messages_insert ON public.direct_messages;
CREATE POLICY direct_messages_insert ON public.direct_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND receiver_id <> auth.uid()
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.blocker_id = direct_messages.sender_id AND b.blocked_id = direct_messages.receiver_id)
         OR (b.blocker_id = direct_messages.receiver_id AND b.blocked_id = direct_messages.sender_id)
    )
  );

GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT SELECT, INSERT ON public.user_reports TO authenticated;
GRANT SELECT, INSERT ON public.direct_message_media TO authenticated;

-- Bucket privado para adjuntos de mensajes (no reutiliza el bucket público).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gollabd-private-messages',
  'gollabd-private-messages',
  false,
  52428800,
  ARRAY[
    'image/jpeg','image/png','image/webp','image/gif','image/avif',
    'video/mp4','video/webm','video/quicktime',
    'audio/mpeg','audio/wav','audio/ogg','audio/mp4','audio/aac',
    'application/pdf','application/zip','text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS dm_private_storage_read ON storage.objects;
CREATE POLICY dm_private_storage_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'gollabd-private-messages'
    AND EXISTS (
      SELECT 1 FROM public.direct_message_media a
      JOIN public.direct_messages m ON m.id = a.message_id
      WHERE a.object_path = storage.objects.name
        AND (m.sender_id = auth.uid() OR m.receiver_id = auth.uid())
        AND NOT EXISTS (
          SELECT 1 FROM public.user_blocks b
          WHERE (b.blocker_id = m.sender_id AND b.blocked_id = m.receiver_id)
             OR (b.blocker_id = m.receiver_id AND b.blocked_id = m.sender_id)
        )
    )
  );

DROP POLICY IF EXISTS dm_private_storage_insert ON storage.objects;
CREATE POLICY dm_private_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'gollabd-private-messages'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.direct_messages m
      WHERE m.id::text = (storage.foldername(name))[2]
        AND m.sender_id = auth.uid()
        AND NOT EXISTS (
          SELECT 1 FROM public.user_blocks b
          WHERE (b.blocker_id = m.sender_id AND b.blocked_id = m.receiver_id)
             OR (b.blocker_id = m.receiver_id AND b.blocked_id = m.sender_id)
        )
    )
  );

DROP POLICY IF EXISTS dm_private_storage_delete ON storage.objects;
CREATE POLICY dm_private_storage_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'gollabd-private-messages'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Actualiza el esquema de PostgREST desde el panel si Supabase tarda en reconocer las tablas.
