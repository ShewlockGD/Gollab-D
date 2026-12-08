-- Gollab-D 2.1 — corregir invitaciones a grupos y asegurar catálogo/progreso de misiones.
-- Ejecutar después de los cinco scripts principales y del script de logros históricos si ya se instaló.

-- 1) FIX: la función anterior declaraba cinco columnas de notifications,
-- pero solo enviaba cuatro valores. Ahora los cinco campos coinciden.
CREATE OR REPLACE FUNCTION public.gd_notify_group_invite()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
BEGIN
  IF NEW.invited_by IS NOT NULL AND NEW.invited_by <> NEW.user_id THEN
    SELECT name INTO v_name
    FROM public.gd_groups
    WHERE id = NEW.group_id;

    INSERT INTO public.notifications
      (recipient_id, actor_id, type, group_id, preview)
    VALUES
      (NEW.user_id, NEW.invited_by, 'group_invite', NEW.group_id,
       'Te invitaron al grupo: ' || coalesce(v_name, 'Gollab-D'));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS gd_group_invite_notification ON public.gd_group_members;
CREATE TRIGGER gd_group_invite_notification
AFTER INSERT ON public.gd_group_members
FOR EACH ROW
EXECUTE FUNCTION public.gd_notify_group_invite();

-- 2) Asegurar que el catálogo de misiones tenga sus columnas visibles.
ALTER TABLE public.gd_missions
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Comunidad',
  ADD COLUMN IF NOT EXISTS difficulty integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS difficulty_label text NOT NULL DEFAULT 'Inicial',
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

-- Catálogo inicial pequeño y jugable. Se conserva el catálogo de 1,000 misiones
-- si ya existe; estos IDs garantizan que siempre haya retos sencillos disponibles.
INSERT INTO public.gd_missions
  (id, name, description, event_type, target_count, frequency,
   xp_reward, orb_reward, is_active, category, difficulty, difficulty_label, sort_order)
VALUES
 ('starter-post', 'Comparte una publicación', 'Publica una idea o muestra tu trabajo en la comunidad.', 'post', 1, 'daily', 20, 10, true, 'Creación', 1, 'Inicial', 10),
 ('starter-comment', 'Participa en la comunidad', 'Comenta dos publicaciones para apoyar a otros creadores.', 'comment', 2, 'daily', 20, 10, true, 'Comunidad', 1, 'Inicial', 20),
 ('starter-follow', 'Conoce a otro creador', 'Sigue a un creador de Gollab-D.', 'follow', 1, 'daily', 15, 8, true, 'Comunidad', 1, 'Inicial', 30),
 ('starter-message', 'Envía un mensaje', 'Envía un mensaje privado para iniciar una colaboración.', 'message', 1, 'daily', 15, 8, true, 'Colaboración', 1, 'Inicial', 40),
 ('starter-project', 'Inicia un proyecto', 'Crea un proyecto para compartir tu próxima idea.', 'project', 1, 'weekly', 50, 25, true, 'Proyectos', 2, 'Fácil', 50),
 ('daily-post-3', 'Creador constante', 'Comparte tres publicaciones durante el día.', 'post', 3, 'daily', 35, 18, true, 'Creación', 2, 'Fácil', 60),
 ('daily-comment-5', 'Voz de la comunidad', 'Escribe cinco comentarios en publicaciones.', 'comment', 5, 'daily', 35, 18, true, 'Comunidad', 2, 'Fácil', 70),
 ('weekly-follow-5', 'Amplía tu círculo', 'Sigue a cinco creadores durante la semana.', 'follow', 5, 'weekly', 60, 30, true, 'Comunidad', 3, 'Normal', 80),
 ('weekly-message-10', 'Conexiones activas', 'Envía diez mensajes privados durante la semana.', 'message', 10, 'weekly', 70, 35, true, 'Colaboración', 3, 'Normal', 90),
 ('weekly-project-2', 'Constructor de proyectos', 'Crea dos proyectos durante la semana.', 'project', 2, 'weekly', 100, 50, true, 'Proyectos', 4, 'Intermedia', 100)
ON CONFLICT (id) DO UPDATE SET
 name = EXCLUDED.name,
 description = EXCLUDED.description,
 event_type = EXCLUDED.event_type,
 target_count = EXCLUDED.target_count,
 frequency = EXCLUDED.frequency,
 xp_reward = EXCLUDED.xp_reward,
 orb_reward = EXCLUDED.orb_reward,
 is_active = true,
 category = EXCLUDED.category,
 difficulty = EXCLUDED.difficulty,
 difficulty_label = EXCLUDED.difficulty_label,
 sort_order = EXCLUDED.sort_order;

-- 3) Registrar correctamente el progreso para tablas cuyo actor puede llamarse
-- author_id, owner_id, sender_id, follower_id o user_id.
CREATE OR REPLACE FUNCTION public.gd_record_mission_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid;
  v_mission record;
  v_period text;
BEGIN
  v_actor := coalesce(
    nullif(to_jsonb(NEW)->>'author_id', '')::uuid,
    nullif(to_jsonb(NEW)->>'owner_id', '')::uuid,
    nullif(to_jsonb(NEW)->>'sender_id', '')::uuid,
    nullif(to_jsonb(NEW)->>'follower_id', '')::uuid,
    nullif(to_jsonb(NEW)->>'user_id', '')::uuid,
    nullif(to_jsonb(NEW)->>'created_by', '')::uuid
  );

  IF v_actor IS NULL THEN
    RETURN NEW;
  END IF;

  FOR v_mission IN
    SELECT id, frequency, target_count
    FROM public.gd_missions
    WHERE is_active = true AND event_type = TG_ARGV[0]
  LOOP
    v_period := CASE
      WHEN v_mission.frequency = 'daily'
        THEN to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD')
      ELSE to_char(now() AT TIME ZONE 'UTC', 'IYYY-"W"IW')
    END;

    INSERT INTO public.gd_user_mission_progress AS existing
      (user_id, mission_id, period_key, progress)
    VALUES
      (v_actor, v_mission.id, v_period, 1)
    ON CONFLICT (user_id, mission_id, period_key)
    DO UPDATE SET
      progress = LEAST(v_mission.target_count, existing.progress + 1);
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS gd_mission_post ON public.posts;
CREATE TRIGGER gd_mission_post
AFTER INSERT ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('post');

DROP TRIGGER IF EXISTS gd_mission_comment ON public.post_comments;
CREATE TRIGGER gd_mission_comment
AFTER INSERT ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('comment');

DROP TRIGGER IF EXISTS gd_mission_project ON public.projects;
CREATE TRIGGER gd_mission_project
AFTER INSERT ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('project');

DROP TRIGGER IF EXISTS gd_mission_message ON public.direct_messages;
CREATE TRIGGER gd_mission_message
AFTER INSERT ON public.direct_messages
FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('message');

DROP TRIGGER IF EXISTS gd_mission_follow ON public.gd_follows;
CREATE TRIGGER gd_mission_follow
AFTER INSERT ON public.gd_follows
FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('follow');

DROP POLICY IF EXISTS gd_missions_read ON public.gd_missions;
CREATE POLICY gd_missions_read ON public.gd_missions
FOR SELECT TO authenticated USING (is_active = true);
GRANT SELECT ON public.gd_missions TO authenticated;
GRANT SELECT ON public.gd_user_mission_progress TO authenticated;

CREATE INDEX IF NOT EXISTS gd_missions_active_sort_idx
ON public.gd_missions(is_active, sort_order, category, difficulty);

NOTIFY pgrst, 'reload schema';
