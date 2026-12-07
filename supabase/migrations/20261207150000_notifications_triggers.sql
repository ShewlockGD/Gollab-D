-- Gollab-D: notificaciones automáticas para likes, comentarios, respuestas y mensajes
-- Ejecutar después de la migración 20261207130000_private_messages_media_blocks_reports.sql.
-- Es idempotente: crea/actualiza funciones y triggers sin borrar publicaciones ni interacciones.

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  type text NOT NULL,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES public.post_comments(id) ON DELETE CASCADE,
  message_id uuid REFERENCES public.direct_messages(id) ON DELETE CASCADE,
  preview text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS recipient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS type text,
  ADD COLUMN IF NOT EXISTS post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS comment_id uuid REFERENCES public.post_comments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS message_id uuid REFERENCES public.direct_messages(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS preview text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

CREATE INDEX IF NOT EXISTS notifications_recipient_created_idx
  ON public.notifications(recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_recipient_unread_idx
  ON public.notifications(recipient_id, read_at);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated USING (recipient_id = auth.uid());

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

GRANT SELECT, UPDATE ON public.notifications TO authenticated;

CREATE OR REPLACE FUNCTION public.gd_notify_post_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE post_owner uuid;
BEGIN
  SELECT author_id INTO post_owner FROM public.posts WHERE id = NEW.post_id;
  IF post_owner IS NOT NULL AND post_owner <> NEW.user_id THEN
    INSERT INTO public.notifications(recipient_id, actor_id, type, post_id, preview)
    VALUES (post_owner, NEW.user_id, 'like', NEW.post_id, 'Le dio like a tu publicación');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.gd_notify_post_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE post_owner uuid;
DECLARE comment_owner uuid;
DECLARE recipient uuid;
BEGIN
  SELECT author_id INTO post_owner FROM public.posts WHERE id = NEW.post_id;
  recipient := post_owner;

  IF NEW.parent_comment_id IS NOT NULL THEN
    SELECT author_id INTO comment_owner
      FROM public.post_comments WHERE id = NEW.parent_comment_id;
    IF comment_owner IS NOT NULL AND comment_owner <> NEW.author_id THEN
      recipient := comment_owner;
    END IF;
  END IF;

  IF recipient IS NOT NULL AND recipient <> NEW.author_id THEN
    INSERT INTO public.notifications(recipient_id, actor_id, type, post_id, comment_id, preview)
    VALUES (
      recipient,
      NEW.author_id,
      CASE WHEN NEW.parent_comment_id IS NULL THEN 'comment' ELSE 'reply' END,
      NEW.post_id,
      NEW.id,
      left(coalesce(NEW.content, ''), 240)
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.gd_notify_direct_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.receiver_id IS NOT NULL AND NEW.receiver_id <> NEW.sender_id THEN
    INSERT INTO public.notifications(recipient_id, actor_id, type, message_id, preview)
    VALUES (NEW.receiver_id, NEW.sender_id, 'message', NEW.id, left(coalesce(NEW.content, 'Archivo adjunto'), 240));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS gd_post_like_notification ON public.post_likes;
CREATE TRIGGER gd_post_like_notification
AFTER INSERT ON public.post_likes
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_post_like();

DROP TRIGGER IF EXISTS gd_post_comment_notification ON public.post_comments;
CREATE TRIGGER gd_post_comment_notification
AFTER INSERT ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_post_comment();

DROP TRIGGER IF EXISTS gd_direct_message_notification ON public.direct_messages;
CREATE TRIGGER gd_direct_message_notification
AFTER INSERT ON public.direct_messages
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_direct_message();

NOTIFY pgrst, 'reload schema';
