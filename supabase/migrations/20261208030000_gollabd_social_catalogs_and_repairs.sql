-- Gollab-D 2.1 — reparación de esquema, amistades y catálogos extensos
-- Ejecutar DESPUÉS de 20261208020000_gollabd_community_collaboration_economy.sql.
-- Idempotente: puede volver a ejecutarse sin duplicar amistades, misiones ni cosméticos.

-- Asegurar columnas que consulta el frontend 2.1.
ALTER TABLE public.direct_messages ADD COLUMN IF NOT EXISTS read_at timestamptz;
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES public.gd_groups(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS application_id uuid REFERENCES public.gd_project_applications(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS notifications_project_idx ON public.notifications(project_id,created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_group_idx ON public.notifications(group_id,created_at DESC);

-- Crear/verificar bucket privado para la biblioteca (no público).
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('gollabd-library','gollabd-library',false,52428800,
 ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/ogg','audio/mp4','application/pdf','application/zip','text/plain'])
ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=52428800,allowed_mime_types=EXCLUDED.allowed_mime_types;

-- Amistades: solo se convierten en amistad después de aceptar una solicitud.
CREATE TABLE IF NOT EXISTS public.gd_friend_requests(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 receiver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 responded_at timestamptz,
 CHECK(sender_id<>receiver_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS gd_friend_requests_pending_pair_idx
 ON public.gd_friend_requests(LEAST(sender_id,receiver_id),GREATEST(sender_id,receiver_id))
 WHERE status='pending';
CREATE INDEX IF NOT EXISTS gd_friend_requests_receiver_idx
 ON public.gd_friend_requests(receiver_id,status,created_at DESC);

CREATE TABLE IF NOT EXISTS public.gd_friendships(
 user_low_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 user_high_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_low_id,user_high_id),
 CHECK(user_low_id<user_high_id)
);
ALTER TABLE public.gd_friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_friendships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_friend_requests_read_participant ON public.gd_friend_requests;
CREATE POLICY gd_friend_requests_read_participant ON public.gd_friend_requests
 FOR SELECT TO authenticated USING(sender_id=auth.uid() OR receiver_id=auth.uid());
DROP POLICY IF EXISTS gd_friend_requests_send_own ON public.gd_friend_requests;
CREATE POLICY gd_friend_requests_send_own ON public.gd_friend_requests
 FOR INSERT TO authenticated WITH CHECK(sender_id=auth.uid() AND receiver_id<>auth.uid());
DROP POLICY IF EXISTS gd_friend_requests_respond ON public.gd_friend_requests;
CREATE POLICY gd_friend_requests_respond ON public.gd_friend_requests
 FOR UPDATE TO authenticated USING(receiver_id=auth.uid() AND status='pending')
 WITH CHECK(receiver_id=auth.uid() AND status IN ('accepted','rejected'));
DROP POLICY IF EXISTS gd_friendships_read_participant ON public.gd_friendships;
CREATE POLICY gd_friendships_read_participant ON public.gd_friendships
 FOR SELECT TO authenticated USING(user_low_id=auth.uid() OR user_high_id=auth.uid());
GRANT SELECT,INSERT ON public.gd_friend_requests TO authenticated;
REVOKE UPDATE ON public.gd_friend_requests FROM authenticated;
GRANT UPDATE(status,responded_at) ON public.gd_friend_requests TO authenticated;
GRANT SELECT ON public.gd_friendships TO authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.gd_friendships FROM anon,authenticated;

CREATE OR REPLACE FUNCTION public.gd_create_friendship_on_accept()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
BEGIN
 IF NEW.status='accepted' AND OLD.status='pending' THEN
  INSERT INTO public.gd_friendships(user_low_id,user_high_id)
  VALUES(LEAST(NEW.sender_id,NEW.receiver_id),GREATEST(NEW.sender_id,NEW.receiver_id))
  ON CONFLICT DO NOTHING;
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS gd_friend_request_accepted ON public.gd_friend_requests;
CREATE TRIGGER gd_friend_request_accepted AFTER UPDATE OF status ON public.gd_friend_requests
 FOR EACH ROW EXECUTE FUNCTION public.gd_create_friendship_on_accept();

CREATE OR REPLACE FUNCTION public.gd_notify_friend_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
BEGIN
 INSERT INTO public.notifications(recipient_id,actor_id,type,preview)
 VALUES(NEW.receiver_id,NEW.sender_id,'friend_request','Te envió una solicitud de amistad');
 RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.gd_notify_friend_accept()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
BEGIN
 IF NEW.status='accepted' AND OLD.status='pending' THEN
  INSERT INTO public.notifications(recipient_id,actor_id,type,preview)
  VALUES(NEW.sender_id,NEW.receiver_id,'friend_accept','Aceptó tu solicitud de amistad');
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS gd_friend_request_notification ON public.gd_friend_requests;
CREATE TRIGGER gd_friend_request_notification AFTER INSERT ON public.gd_friend_requests
 FOR EACH ROW EXECUTE FUNCTION public.gd_notify_friend_request();
DROP TRIGGER IF EXISTS gd_friend_accept_notification ON public.gd_friend_requests;
CREATE TRIGGER gd_friend_accept_notification AFTER UPDATE OF status ON public.gd_friend_requests
 FOR EACH ROW EXECUTE FUNCTION public.gd_notify_friend_accept();

-- No se puede invitar a un usuario arbitrario a un grupo. Debe existir amistad
-- aceptada o mensajes intercambiados en ambas direcciones.
CREATE OR REPLACE FUNCTION public.gd_guard_group_member_eligibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE v_actor uuid:=auth.uid(); v_low uuid; v_high uuid;
BEGIN
 IF NEW.role='owner' AND NEW.invited_by IS NULL THEN RETURN NEW; END IF;
 IF NEW.user_id=v_actor THEN RETURN NEW; END IF;
 IF v_actor IS NULL OR NEW.invited_by IS DISTINCT FROM v_actor
    OR NOT public.gd_can_manage_group(NEW.group_id) THEN
  RAISE EXCEPTION 'No tienes permiso para invitar a este contacto.';
 END IF;
 v_low:=LEAST(v_actor,NEW.user_id);v_high:=GREATEST(v_actor,NEW.user_id);
 IF NOT EXISTS(SELECT 1 FROM public.gd_friendships f
   WHERE f.user_low_id=v_low AND f.user_high_id=v_high)
 AND NOT (
   EXISTS(SELECT 1 FROM public.direct_messages m WHERE m.sender_id=v_actor AND m.receiver_id=NEW.user_id)
   AND EXISTS(SELECT 1 FROM public.direct_messages m WHERE m.sender_id=NEW.user_id AND m.receiver_id=v_actor)
 ) THEN
  RAISE EXCEPTION 'Solo puedes añadir amistades o contactos con mensajes mutuos.';
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS gd_group_member_eligibility ON public.gd_group_members;
CREATE TRIGGER gd_group_member_eligibility BEFORE INSERT ON public.gd_group_members
 FOR EACH ROW EXECUTE FUNCTION public.gd_guard_group_member_eligibility();

-- Ampliar categorías equipables y atributos visuales.
ALTER TABLE public.gd_catalog_items DROP CONSTRAINT IF EXISTS gd_catalog_items_category_check;
ALTER TABLE public.gd_catalog_items
 ADD CONSTRAINT gd_catalog_items_category_check CHECK(category IN
 ('theme','frame','badge','effect','decoration','site_theme','profile_background',
  'font','name_style','profile_frame','avatar_effect','layout','ui_accent'));
ALTER TABLE public.gd_catalog_items ADD COLUMN IF NOT EXISTS appearance jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.gd_catalog_items ADD COLUMN IF NOT EXISTS rarity text NOT NULL DEFAULT 'common';
ALTER TABLE public.gd_catalog_items ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS gd_catalog_items_sort_idx ON public.gd_catalog_items(is_active,sort_order,category);
CREATE INDEX IF NOT EXISTS gd_inventory_equipped_idx ON public.gd_user_inventory(user_id,equipped);

-- 1,000 cosméticos originales inspirados en estética geométrica/neón de GD.
-- 10 categorías x 10 motivos visuales x 10 ediciones = 1,000 artículos.
WITH categories(category,cat_label,cat_rank) AS (
 VALUES
 ('site_theme','Tema Gollab-D',1),('profile_background','Fondo de perfil',2),
 ('font','Tipografía',3),('name_style','Estilo de nombre',4),
 ('profile_frame','Marco de perfil',5),('avatar_effect','Efecto de avatar',6),
 ('badge','Insignia',7),('decoration','Decoración',8),
 ('layout','Diseño de perfil',9),('ui_accent','Color de interfaz',10)
),
motifs(motif,motif_label,motif_rank) AS (
 VALUES (1,'Neón',1),(2,'Aqua',2),(3,'Solar',3),(4,'Violeta',4),(5,'Glitch',5),
 (6,'Prisma',6),(7,'Circuito',7),(8,'Galaxia',8),(9,'Volcánico',9),(10,'Cristal',10)
),
palette AS (
 SELECT ARRAY['#45e6d0','#53a9ff','#ffd45a','#b18cff','#ff6f91','#70e0a4','#f08cff','#8bd5ff','#ff985f','#c6f27b']::text[] AS colors
)
INSERT INTO public.gd_catalog_items(id,name,description,category,price,is_active,appearance,rarity,sort_order)
SELECT
 'cosmetic-'||c.category||'-'||m.motif||'-'||v,
 m.motif_label||' · '||c.cat_label||' '||lpad(v::text,2,'0'),
 'Personalización original de Gollab-D. Colección geométrica inspirada en los colores, formas y energía de Geometry Dash.',
 c.category,
 40+(c.cat_rank*13)+(m.motif_rank*7)+(v*5),
 true,
 CASE
  WHEN c.category='site_theme' THEN jsonb_build_object('background',CASE WHEN v%2=0 THEN '#101827' ELSE '#151126' END,'accent',palette.colors[((m.motif_rank-1)%10)+1],'text','#f4f8ff')
  WHEN c.category='profile_background' THEN jsonb_build_object('background','linear-gradient(135deg,'||palette.colors[((m.motif_rank-1)%10)+1]||'33,#101827 72%)')
  WHEN c.category='font' THEN jsonb_build_object('font_family',(ARRAY['Arial','Verdana','Trebuchet MS','Georgia','Tahoma','Courier New','Impact','system-ui','Arial','Verdana'])[v])
  WHEN c.category='name_style' THEN jsonb_build_object('color',palette.colors[((m.motif_rank-1)%10)+1])
  WHEN c.category='ui_accent' THEN jsonb_build_object('accent',palette.colors[((m.motif_rank-1)%10)+1])
  ELSE jsonb_build_object('motif',m.motif_label,'edition',v,'accent',palette.colors[((m.motif_rank-1)%10)+1])
 END,
 CASE WHEN v>=9 THEN 'legendary' WHEN v>=7 THEN 'epic' WHEN v>=4 THEN 'rare' ELSE 'common' END,
 (c.cat_rank*1000)+(m.motif_rank*10)+v
FROM categories c CROSS JOIN motifs m CROSS JOIN generate_series(1,10) AS editions(v) CROSS JOIN palette
ON CONFLICT(id) DO NOTHING;

-- Dificultad y categorías para las 1,000 misiones.
ALTER TABLE public.gd_missions ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Comunidad';
ALTER TABLE public.gd_missions ADD COLUMN IF NOT EXISTS difficulty integer NOT NULL DEFAULT 1 CHECK(difficulty BETWEEN 1 AND 10);
ALTER TABLE public.gd_missions ADD COLUMN IF NOT EXISTS difficulty_label text NOT NULL DEFAULT 'Inicial';
ALTER TABLE public.gd_missions ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS gd_missions_catalog_idx ON public.gd_missions(is_active,sort_order,category,difficulty);

-- Cinco líneas de progreso reales con 200 retos cada una. Los objetivos escalan
-- desde iniciales hasta extremos; todos son semanales para permitir progreso.
WITH event_catalog(event_type,category,verb,object_name) AS (
 VALUES
 ('post','Creación','publica','publicaciones'),
 ('comment','Comunidad','comenta','comentarios'),
 ('project','Colaboración','crea','proyectos'),
 ('message','Mensajes','envía','mensajes privados'),
 ('follow','Seguidores','sigue','creadores')
),
difficulty AS (
 SELECT n,CASE n WHEN 1 THEN 'Inicial' WHEN 2 THEN 'Fácil' WHEN 3 THEN 'Normal'
 WHEN 4 THEN 'Intermedia' WHEN 5 THEN 'Avanzada' WHEN 6 THEN 'Difícil'
 WHEN 7 THEN 'Experta' WHEN 8 THEN 'Élite' WHEN 9 THEN 'Maestra' ELSE 'Extrema' END AS label
 FROM generate_series(1,10) AS levels(n)
),
variants AS (SELECT n FROM generate_series(1,20) AS variants(n))
INSERT INTO public.gd_missions(id,name,description,event_type,target_count,frequency,xp_reward,orb_reward,is_active,category,difficulty,difficulty_label,sort_order)
SELECT
 'mission-'||e.event_type||'-'||d.n||'-'||v.n,
 'Rango '||d.n||' · '||e.category||' · Desafío '||lpad(v.n::text,2,'0'),
 'Completa el objetivo de '||e.verb||' '||(d.n*v.n)||' '||e.object_name||
 '. Este reto forma parte de la ruta '||d.label||' de Gollab-D.',
 e.event_type,d.n*v.n,'weekly',
 10+(d.n*4)+(v.n*2),5+(d.n*2)+v.n,true,e.category,d.n,d.label,
 (CASE e.event_type WHEN 'post' THEN 10000 WHEN 'comment' THEN 20000 WHEN 'project' THEN 30000 WHEN 'message' THEN 40000 ELSE 50000 END)+(d.n*100)+v.n
FROM event_catalog e CROSS JOIN difficulty d CROSS JOIN variants v
ON CONFLICT(id) DO NOTHING;

-- Mantener visible el esquema nuevo para PostgREST.
NOTIFY pgrst,'reload schema';
