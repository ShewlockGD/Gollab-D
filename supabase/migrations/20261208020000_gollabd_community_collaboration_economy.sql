-- Gollab-D 2.1 — colaboración, comunidad, biblioteca y progresión
-- Migración ADITIVA. No elimina tablas ni datos existentes.
-- Aplicar en Supabase SQL Editor después de las migraciones anteriores.

-- 1) Seguidores
CREATE TABLE IF NOT EXISTS public.gd_follows (
  follower_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  followed_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followed_id),
  CHECK (follower_id <> followed_id)
);
CREATE INDEX IF NOT EXISTS gd_follows_followed_idx ON public.gd_follows(followed_id, created_at DESC);
ALTER TABLE public.gd_follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_follows_read ON public.gd_follows;
CREATE POLICY gd_follows_read ON public.gd_follows FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS gd_follows_insert_own ON public.gd_follows;
CREATE POLICY gd_follows_insert_own ON public.gd_follows FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid() AND followed_id <> auth.uid());
DROP POLICY IF EXISTS gd_follows_delete_own ON public.gd_follows;
CREATE POLICY gd_follows_delete_own ON public.gd_follows FOR DELETE TO authenticated USING (follower_id = auth.uid());
GRANT SELECT, INSERT, DELETE ON public.gd_follows TO authenticated;

-- 2) Solicitudes de colaboración en proyectos
CREATE TABLE IF NOT EXISTS public.gd_project_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 1200),
  roles text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, applicant_id)
);
CREATE INDEX IF NOT EXISTS gd_project_applications_project_idx ON public.gd_project_applications(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS gd_project_applications_applicant_idx ON public.gd_project_applications(applicant_id, created_at DESC);
ALTER TABLE public.gd_project_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_project_applications_read ON public.gd_project_applications;
CREATE POLICY gd_project_applications_read ON public.gd_project_applications FOR SELECT TO authenticated
USING (
  applicant_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);
DROP POLICY IF EXISTS gd_project_applications_insert ON public.gd_project_applications;
CREATE POLICY gd_project_applications_insert ON public.gd_project_applications FOR INSERT TO authenticated
WITH CHECK (
  applicant_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.is_public = true AND p.owner_id <> auth.uid())
);
DROP POLICY IF EXISTS gd_project_applications_update_owner ON public.gd_project_applications;
CREATE POLICY gd_project_applications_update_owner ON public.gd_project_applications FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()));
DROP POLICY IF EXISTS gd_project_applications_delete_own ON public.gd_project_applications;
CREATE POLICY gd_project_applications_delete_own ON public.gd_project_applications FOR DELETE TO authenticated
USING (applicant_id = auth.uid() AND status IN ('pending','withdrawn'));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gd_project_applications TO authenticated;

-- 3) Grupos y chat grupal
CREATE TABLE IF NOT EXISTS public.gd_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 48),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 600),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.gd_group_members (
  group_id uuid NOT NULL REFERENCES public.gd_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX IF NOT EXISTS gd_group_members_user_idx ON public.gd_group_members(user_id, joined_at DESC);
CREATE TABLE IF NOT EXISTS public.gd_group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.gd_groups(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gd_group_messages_thread_idx ON public.gd_group_messages(group_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.gd_is_group_member(p_group_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.gd_group_members WHERE group_id = p_group_id AND user_id = auth.uid()) $$;
CREATE OR REPLACE FUNCTION public.gd_can_manage_group(p_group_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.gd_group_members WHERE group_id = p_group_id AND user_id = auth.uid() AND role IN ('owner','admin')) $$;
REVOKE ALL ON FUNCTION public.gd_is_group_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.gd_can_manage_group(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_is_group_member(uuid), public.gd_can_manage_group(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.gd_add_group_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ BEGIN
  INSERT INTO public.gd_group_members(group_id,user_id,role) VALUES (NEW.id,NEW.owner_id,'owner')
  ON CONFLICT (group_id,user_id) DO NOTHING;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS gd_group_owner_membership ON public.gd_groups;
CREATE TRIGGER gd_group_owner_membership AFTER INSERT ON public.gd_groups
FOR EACH ROW EXECUTE FUNCTION public.gd_add_group_owner();

ALTER TABLE public.gd_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_group_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_groups_read ON public.gd_groups;
CREATE POLICY gd_groups_read ON public.gd_groups FOR SELECT TO authenticated
USING (visibility = 'public' OR owner_id = auth.uid() OR public.gd_is_group_member(id));
DROP POLICY IF EXISTS gd_groups_insert ON public.gd_groups;
CREATE POLICY gd_groups_insert ON public.gd_groups FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS gd_groups_update ON public.gd_groups;
CREATE POLICY gd_groups_update ON public.gd_groups FOR UPDATE TO authenticated
USING (public.gd_can_manage_group(id)) WITH CHECK (public.gd_can_manage_group(id));
DROP POLICY IF EXISTS gd_groups_delete ON public.gd_groups;
CREATE POLICY gd_groups_delete ON public.gd_groups FOR DELETE TO authenticated USING (owner_id = auth.uid());

DROP POLICY IF EXISTS gd_group_members_read ON public.gd_group_members;
CREATE POLICY gd_group_members_read ON public.gd_group_members FOR SELECT TO authenticated
USING (public.gd_is_group_member(group_id) OR EXISTS (SELECT 1 FROM public.gd_groups g WHERE g.id = group_id AND g.visibility = 'public'));
DROP POLICY IF EXISTS gd_group_members_insert ON public.gd_group_members;
CREATE POLICY gd_group_members_insert ON public.gd_group_members FOR INSERT TO authenticated
WITH CHECK (
  role = 'member' AND (
    (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.gd_groups g WHERE g.id = group_id AND g.visibility = 'public'))
    OR public.gd_can_manage_group(group_id)
  )
);
DROP POLICY IF EXISTS gd_group_members_update ON public.gd_group_members;
CREATE POLICY gd_group_members_update ON public.gd_group_members FOR UPDATE TO authenticated
USING (public.gd_can_manage_group(group_id)) WITH CHECK (public.gd_can_manage_group(group_id));
DROP POLICY IF EXISTS gd_group_members_delete ON public.gd_group_members;
CREATE POLICY gd_group_members_delete ON public.gd_group_members FOR DELETE TO authenticated
USING ((user_id = auth.uid() AND role <> 'owner') OR (public.gd_can_manage_group(group_id) AND role <> 'owner'));

DROP POLICY IF EXISTS gd_group_messages_read ON public.gd_group_messages;
CREATE POLICY gd_group_messages_read ON public.gd_group_messages FOR SELECT TO authenticated USING (public.gd_is_group_member(group_id));
DROP POLICY IF EXISTS gd_group_messages_insert ON public.gd_group_messages;
CREATE POLICY gd_group_messages_insert ON public.gd_group_messages FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid() AND public.gd_is_group_member(group_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gd_groups, public.gd_group_members TO authenticated;
GRANT SELECT, INSERT ON public.gd_group_messages TO authenticated;

-- 4) Guardados y colecciones
CREATE TABLE IF NOT EXISTS public.gd_saved_posts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);
CREATE TABLE IF NOT EXISTS public.gd_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 48),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.gd_collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.gd_collections(id) ON DELETE CASCADE,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(post_id,project_id) = 1)
);
CREATE UNIQUE INDEX IF NOT EXISTS gd_collection_post_unique ON public.gd_collection_items(collection_id,post_id) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS gd_collection_project_unique ON public.gd_collection_items(collection_id,project_id) WHERE project_id IS NOT NULL;
ALTER TABLE public.gd_saved_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_collection_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_saved_posts_own ON public.gd_saved_posts;
CREATE POLICY gd_saved_posts_own ON public.gd_saved_posts FOR ALL TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS gd_collections_read ON public.gd_collections;
CREATE POLICY gd_collections_read ON public.gd_collections FOR SELECT TO authenticated USING (is_public OR owner_id = auth.uid());
DROP POLICY IF EXISTS gd_collections_insert ON public.gd_collections;
CREATE POLICY gd_collections_insert ON public.gd_collections FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS gd_collections_update ON public.gd_collections;
CREATE POLICY gd_collections_update ON public.gd_collections FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS gd_collections_delete ON public.gd_collections;
CREATE POLICY gd_collections_delete ON public.gd_collections FOR DELETE TO authenticated USING (owner_id = auth.uid());
DROP POLICY IF EXISTS gd_collection_items_read ON public.gd_collection_items;
CREATE POLICY gd_collection_items_read ON public.gd_collection_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.gd_collections c WHERE c.id = collection_id AND (c.is_public OR c.owner_id = auth.uid())));
DROP POLICY IF EXISTS gd_collection_items_insert ON public.gd_collection_items;
CREATE POLICY gd_collection_items_insert ON public.gd_collection_items FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.gd_collections c WHERE c.id = collection_id AND c.owner_id = auth.uid()));
DROP POLICY IF EXISTS gd_collection_items_delete ON public.gd_collection_items;
CREATE POLICY gd_collection_items_delete ON public.gd_collection_items FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.gd_collections c WHERE c.id = collection_id AND c.owner_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gd_saved_posts, public.gd_collections, public.gd_collection_items TO authenticated;

-- 5) Biblioteca privada de archivos
CREATE TABLE IF NOT EXISTS public.gd_library_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  object_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 52428800),
  folder_path text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gd_library_files_owner_folder_idx ON public.gd_library_files(owner_id,folder_path,created_at DESC);
ALTER TABLE public.gd_library_files ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_library_files_own ON public.gd_library_files;
CREATE POLICY gd_library_files_own ON public.gd_library_files FOR ALL TO authenticated
USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gd_library_files TO authenticated;

INSERT INTO storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
VALUES ('gollabd-library','gollabd-library',false,52428800,
 ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/ogg','audio/mp4','application/pdf','application/zip','text/plain'])
ON CONFLICT (id) DO UPDATE SET public=false,file_size_limit=52428800,allowed_mime_types=EXCLUDED.allowed_mime_types;
DROP POLICY IF EXISTS gd_library_storage_read ON storage.objects;
CREATE POLICY gd_library_storage_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='gollabd-library' AND (storage.foldername(name))[1]=auth.uid()::text);
DROP POLICY IF EXISTS gd_library_storage_insert ON storage.objects;
CREATE POLICY gd_library_storage_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='gollabd-library' AND (storage.foldername(name))[1]=auth.uid()::text);
DROP POLICY IF EXISTS gd_library_storage_delete ON storage.objects;
CREATE POLICY gd_library_storage_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='gollabd-library' AND (storage.foldername(name))[1]=auth.uid()::text);

-- 6) Cartera, tienda e inventario. El saldo nunca se modifica directamente desde el navegador.
CREATE TABLE IF NOT EXISTS public.gd_wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  experience integer NOT NULL DEFAULT 0 CHECK (experience >= 0),
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.gd_wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount integer NOT NULL CHECK (amount <> 0),
  reason text NOT NULL,
  reference_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.gd_catalog_items (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('theme','frame','badge','effect','decoration')),
  price integer NOT NULL CHECK (price > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.gd_user_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id text NOT NULL REFERENCES public.gd_catalog_items(id),
  equipped boolean NOT NULL DEFAULT false,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id,item_id)
);
CREATE INDEX IF NOT EXISTS gd_wallet_transactions_user_idx ON public.gd_wallet_transactions(user_id,created_at DESC);
ALTER TABLE public.gd_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_user_inventory ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_wallets_read_own ON public.gd_wallets;
CREATE POLICY gd_wallets_read_own ON public.gd_wallets FOR SELECT TO authenticated USING (user_id=auth.uid());
DROP POLICY IF EXISTS gd_wallet_transactions_read_own ON public.gd_wallet_transactions;
CREATE POLICY gd_wallet_transactions_read_own ON public.gd_wallet_transactions FOR SELECT TO authenticated USING (user_id=auth.uid());
DROP POLICY IF EXISTS gd_catalog_read_active ON public.gd_catalog_items;
CREATE POLICY gd_catalog_read_active ON public.gd_catalog_items FOR SELECT TO authenticated USING (is_active=true);
DROP POLICY IF EXISTS gd_inventory_read_own ON public.gd_user_inventory;
CREATE POLICY gd_inventory_read_own ON public.gd_user_inventory FOR SELECT TO authenticated USING (user_id=auth.uid());
GRANT SELECT ON public.gd_wallets,public.gd_wallet_transactions,public.gd_user_inventory TO authenticated;
GRANT SELECT ON public.gd_catalog_items TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.gd_create_wallet()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ BEGIN
  INSERT INTO public.gd_wallets(user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS gd_auth_user_wallet ON auth.users;
CREATE TRIGGER gd_auth_user_wallet AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.gd_create_wallet();
INSERT INTO public.gd_wallets(user_id) SELECT id FROM auth.users ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.gd_catalog_items(id,name,description,category,price,is_active) VALUES
 ('theme-neon-grid','Neon Grid','Tema oscuro con acentos neón.','theme',120,true),
 ('theme-aurora','Aurora','Tema suave inspirado en luces de color.','theme',180,true),
 ('frame-cyan','Marco Cian','Marco brillante para tu avatar.','frame',90,true),
 ('badge-builder','Insignia Builder','Insignia para creadores activos.','badge',150,true),
 ('effect-pulse','Efecto Pulse','Acento visual animado de perfil.','effect',220,true),
 ('decoration-cube','Cubo decorativo','Decoración geométrica para tu perfil.','decoration',75,true)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.gd_purchase_item(p_item_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user uuid := auth.uid(); v_item public.gd_catalog_items%ROWTYPE; v_wallet public.gd_wallets%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Debes iniciar sesión.'; END IF;
  SELECT * INTO v_item FROM public.gd_catalog_items WHERE id=p_item_id AND is_active=true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Este objeto no está disponible.'; END IF;
  INSERT INTO public.gd_wallets(user_id) VALUES(v_user) ON CONFLICT(user_id) DO NOTHING;
  SELECT * INTO v_wallet FROM public.gd_wallets WHERE user_id=v_user FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.gd_user_inventory WHERE user_id=v_user AND item_id=p_item_id) THEN
    RAISE EXCEPTION 'Ya tienes este objeto.';
  END IF;
  IF v_wallet.balance < v_item.price THEN RAISE EXCEPTION 'No tienes suficientes GD Orbs.'; END IF;
  UPDATE public.gd_wallets SET balance=balance-v_item.price,updated_at=now() WHERE user_id=v_user;
  INSERT INTO public.gd_user_inventory(user_id,item_id) VALUES(v_user,p_item_id);
  INSERT INTO public.gd_wallet_transactions(user_id,amount,reason,reference_id)
  VALUES(v_user,-v_item.price,'purchase',p_item_id);
  RETURN jsonb_build_object('success',true,'item_id',p_item_id,'balance',v_wallet.balance-v_item.price);
END;
$$;
REVOKE ALL ON FUNCTION public.gd_purchase_item(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_purchase_item(text) TO authenticated;

-- 7) Misiones y logros. El progreso se registra desde eventos reales de la base de datos.
CREATE TABLE IF NOT EXISTS public.gd_missions (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  event_type text NOT NULL,
  target_count integer NOT NULL CHECK (target_count > 0),
  frequency text NOT NULL CHECK (frequency IN ('daily','weekly')),
  xp_reward integer NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
  orb_reward integer NOT NULL DEFAULT 0 CHECK (orb_reward >= 0),
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS public.gd_user_mission_progress (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mission_id text NOT NULL REFERENCES public.gd_missions(id) ON DELETE CASCADE,
  period_key text NOT NULL,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  claimed_at timestamptz,
  PRIMARY KEY (user_id,mission_id,period_key)
);
CREATE TABLE IF NOT EXISTS public.gd_achievements (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  xp_reward integer NOT NULL DEFAULT 0,
  orb_reward integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS public.gd_user_achievements (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES public.gd_achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id,achievement_id)
);
ALTER TABLE public.gd_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_user_mission_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gd_user_achievements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gd_missions_read ON public.gd_missions;
CREATE POLICY gd_missions_read ON public.gd_missions FOR SELECT TO authenticated USING (is_active=true);
DROP POLICY IF EXISTS gd_mission_progress_read_own ON public.gd_user_mission_progress;
CREATE POLICY gd_mission_progress_read_own ON public.gd_user_mission_progress FOR SELECT TO authenticated USING (user_id=auth.uid());
DROP POLICY IF EXISTS gd_achievements_read ON public.gd_achievements;
CREATE POLICY gd_achievements_read ON public.gd_achievements FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS gd_user_achievements_read ON public.gd_user_achievements;
CREATE POLICY gd_user_achievements_read ON public.gd_user_achievements FOR SELECT TO authenticated USING (user_id=auth.uid());
GRANT SELECT ON public.gd_missions,public.gd_user_mission_progress,public.gd_achievements,public.gd_user_achievements TO authenticated;

INSERT INTO public.gd_missions(id,name,description,event_type,target_count,frequency,xp_reward,orb_reward) VALUES
 ('daily-post','Comparte una idea','Publica algo en la comunidad.','post',1,'daily',20,10),
 ('daily-comment','Participa','Comenta una publicación.','comment',2,'daily',15,8),
 ('daily-follow','Conecta','Sigue a un creador.','follow',1,'daily',10,5),
 ('weekly-project','Impulsa un proyecto','Crea un proyecto público.','project',1,'weekly',60,30),
 ('daily-message','Colabora','Envía un mensaje privado.','message',2,'daily',15,8)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.gd_achievements(id,name,description,xp_reward,orb_reward) VALUES
 ('first-post','Primera publicación','Comparte tu primera publicación.',20,10),
 ('first-project','Primer proyecto','Crea tu primer proyecto.',40,20),
 ('community-member','Parte de la comunidad','Empieza a seguir a otros creadores.',15,5),
 ('team-player','En equipo','Únete a un grupo de Gollab-D.',25,10)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.gd_record_mission_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_actor uuid; v_mission record; v_period text;
BEGIN
  v_actor := coalesce(
    nullif(to_jsonb(NEW)->>'author_id','')::uuid,
    nullif(to_jsonb(NEW)->>'owner_id','')::uuid,
    nullif(to_jsonb(NEW)->>'sender_id','')::uuid,
    nullif(to_jsonb(NEW)->>'follower_id','')::uuid
  );
  IF v_actor IS NULL THEN RETURN NEW; END IF;
  FOR v_mission IN SELECT id,frequency,target_count FROM public.gd_missions
    WHERE is_active=true AND event_type=TG_ARGV[0]
  LOOP
    v_period := CASE WHEN v_mission.frequency='daily'
      THEN to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD')
      ELSE to_char(now() AT TIME ZONE 'UTC','IYYY-"W"IW') END;
    INSERT INTO public.gd_user_mission_progress AS existing(user_id,mission_id,period_key,progress)
    VALUES(v_actor,v_mission.id,v_period,1)
    ON CONFLICT(user_id,mission_id,period_key)
    DO UPDATE SET progress=LEAST(v_mission.target_count,existing.progress+1);
  END LOOP;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS gd_mission_post ON public.posts;
CREATE TRIGGER gd_mission_post AFTER INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('post');
DROP TRIGGER IF EXISTS gd_mission_comment ON public.post_comments;
CREATE TRIGGER gd_mission_comment AFTER INSERT ON public.post_comments FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('comment');
DROP TRIGGER IF EXISTS gd_mission_project ON public.projects;
CREATE TRIGGER gd_mission_project AFTER INSERT ON public.projects FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('project');
DROP TRIGGER IF EXISTS gd_mission_message ON public.direct_messages;
CREATE TRIGGER gd_mission_message AFTER INSERT ON public.direct_messages FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('message');
DROP TRIGGER IF EXISTS gd_mission_follow ON public.gd_follows;
CREATE TRIGGER gd_mission_follow AFTER INSERT ON public.gd_follows FOR EACH ROW EXECUTE FUNCTION public.gd_record_mission_progress('follow');

CREATE OR REPLACE FUNCTION public.gd_claim_mission(p_mission_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user uuid := auth.uid(); v_mission public.gd_missions%ROWTYPE; v_period text; v_progress public.gd_user_mission_progress%ROWTYPE; v_balance integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Debes iniciar sesión.'; END IF;
  SELECT * INTO v_mission FROM public.gd_missions WHERE id=p_mission_id AND is_active=true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Misión no disponible.'; END IF;
  v_period := CASE WHEN v_mission.frequency='daily'
    THEN to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD')
    ELSE to_char(now() AT TIME ZONE 'UTC','IYYY-"W"IW') END;
  SELECT * INTO v_progress FROM public.gd_user_mission_progress
    WHERE user_id=v_user AND mission_id=p_mission_id AND period_key=v_period FOR UPDATE;
  IF NOT FOUND OR v_progress.progress < v_mission.target_count THEN RAISE EXCEPTION 'Todavía no has completado esta misión.'; END IF;
  IF v_progress.claimed_at IS NOT NULL THEN RAISE EXCEPTION 'Ya reclamaste esta recompensa.'; END IF;
  INSERT INTO public.gd_wallets(user_id) VALUES(v_user) ON CONFLICT(user_id) DO NOTHING;
  UPDATE public.gd_user_mission_progress SET claimed_at=now()
    WHERE user_id=v_user AND mission_id=p_mission_id AND period_key=v_period;
  UPDATE public.gd_wallets SET balance=balance+v_mission.orb_reward,
    experience=experience+v_mission.xp_reward,
    level=GREATEST(1,FLOOR((experience+v_mission.xp_reward)/100.0)::integer+1),updated_at=now()
    WHERE user_id=v_user RETURNING balance INTO v_balance;
  INSERT INTO public.gd_wallet_transactions(user_id,amount,reason,reference_id)
  VALUES(v_user,v_mission.orb_reward,'mission_reward',p_mission_id);
  RETURN jsonb_build_object('success',true,'balance',v_balance,'experience',v_mission.xp_reward);
END;
$$;
REVOKE ALL ON FUNCTION public.gd_claim_mission(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_claim_mission(text) TO authenticated;


-- Desbloqueo automático de logros por primeras acciones verificables.
CREATE OR REPLACE FUNCTION public.gd_award_first_achievement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
DECLARE v_actor uuid; v_achievement text; v_awarded uuid; v_xp integer; v_orbs integer;
BEGIN
  v_actor := coalesce(
    nullif(to_jsonb(NEW)->>'author_id','')::uuid,
    nullif(to_jsonb(NEW)->>'owner_id','')::uuid,
    nullif(to_jsonb(NEW)->>'follower_id','')::uuid,
    nullif(to_jsonb(NEW)->>'user_id','')::uuid
  );
  IF v_actor IS NULL THEN RETURN NEW; END IF;
  IF TG_ARGV[0]='post' AND (SELECT count(*) FROM public.posts WHERE author_id=v_actor)=1 THEN v_achievement:='first-post'; END IF;
  IF TG_ARGV[0]='project' AND (SELECT count(*) FROM public.projects WHERE owner_id=v_actor)=1 THEN v_achievement:='first-project'; END IF;
  IF TG_ARGV[0]='follow' AND (SELECT count(*) FROM public.gd_follows WHERE follower_id=v_actor)=1 THEN v_achievement:='community-member'; END IF;
  IF TG_ARGV[0]='group' THEN v_achievement:='team-player'; END IF;
  IF v_achievement IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.gd_user_achievements(user_id,achievement_id)
  VALUES(v_actor,v_achievement) ON CONFLICT DO NOTHING RETURNING user_id INTO v_awarded;
  IF v_awarded IS NOT NULL THEN
    SELECT xp_reward,orb_reward INTO v_xp,v_orbs FROM public.gd_achievements WHERE id=v_achievement;
    INSERT INTO public.gd_wallets(user_id) VALUES(v_actor) ON CONFLICT(user_id) DO NOTHING;
    UPDATE public.gd_wallets SET balance=balance+coalesce(v_orbs,0),
      experience=experience+coalesce(v_xp,0),
      level=GREATEST(1,FLOOR((experience+coalesce(v_xp,0))/100.0)::integer+1),
      updated_at=now() WHERE user_id=v_actor;
    IF coalesce(v_orbs,0)>0 THEN
      INSERT INTO public.gd_wallet_transactions(user_id,amount,reason,reference_id)
      VALUES(v_actor,v_orbs,'achievement_reward',v_achievement);
    END IF;
  END IF;
  RETURN NEW;
END;
$;
REVOKE ALL ON FUNCTION public.gd_award_first_achievement() FROM PUBLIC;
DROP TRIGGER IF EXISTS gd_achievement_post ON public.posts;
CREATE TRIGGER gd_achievement_post AFTER INSERT ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.gd_award_first_achievement('post');
DROP TRIGGER IF EXISTS gd_achievement_project ON public.projects;
CREATE TRIGGER gd_achievement_project AFTER INSERT ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.gd_award_first_achievement('project');
DROP TRIGGER IF EXISTS gd_achievement_follow ON public.gd_follows;
CREATE TRIGGER gd_achievement_follow AFTER INSERT ON public.gd_follows
FOR EACH ROW EXECUTE FUNCTION public.gd_award_first_achievement('follow');
DROP TRIGGER IF EXISTS gd_achievement_group ON public.gd_group_members;
CREATE TRIGGER gd_achievement_group AFTER INSERT ON public.gd_group_members
FOR EACH ROW EXECUTE FUNCTION public.gd_award_first_achievement('group');

-- La cola de denuncias solo es visible y editable para administradores definidos
-- en app_metadata.role (campo que no puede modificar el usuario desde el cliente).
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_reports_admin_read ON public.user_reports;
CREATE POLICY user_reports_admin_read ON public.user_reports FOR SELECT TO authenticated
USING ((auth.jwt()->'app_metadata'->>'role')='admin');
DROP POLICY IF EXISTS user_reports_admin_update ON public.user_reports;
CREATE POLICY user_reports_admin_update ON public.user_reports FOR UPDATE TO authenticated
USING ((auth.jwt()->'app_metadata'->>'role')='admin')
WITH CHECK ((auth.jwt()->'app_metadata'->>'role')='admin');
GRANT UPDATE ON public.user_reports TO authenticated;


CREATE OR REPLACE FUNCTION public.gd_equip_item(p_item_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
DECLARE v_user uuid := auth.uid(); v_category text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Debes iniciar sesión.'; END IF;
  SELECT c.category INTO v_category
  FROM public.gd_user_inventory i JOIN public.gd_catalog_items c ON c.id=i.item_id
  WHERE i.user_id=v_user AND i.item_id=p_item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'No tienes este objeto.'; END IF;
  UPDATE public.gd_user_inventory i SET equipped=false
  FROM public.gd_catalog_items c
  WHERE i.user_id=v_user AND i.item_id=c.id AND c.category=v_category;
  UPDATE public.gd_user_inventory SET equipped=true WHERE user_id=v_user AND item_id=p_item_id;
  RETURN jsonb_build_object('success',true,'item_id',p_item_id,'category',v_category);
END;
$;
REVOKE ALL ON FUNCTION public.gd_equip_item(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_equip_item(text) TO authenticated;

DO $
DECLARE t text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime') THEN
    FOREACH t IN ARRAY ARRAY['notifications','direct_messages','gd_group_messages'] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename=t
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I',t);
      END IF;
    END LOOP;
  END IF;
END $;


-- Notificaciones para seguidores, solicitudes de proyectos e invitaciones a grupos.
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES public.gd_groups(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS application_id uuid REFERENCES public.gd_project_applications(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS notifications_project_idx ON public.notifications(project_id,created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_group_idx ON public.notifications(group_id,created_at DESC);

CREATE OR REPLACE FUNCTION public.gd_notify_follow()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
BEGIN
  IF NEW.follower_id <> NEW.followed_id THEN
    INSERT INTO public.notifications(recipient_id,actor_id,type,preview)
    VALUES(NEW.followed_id,NEW.follower_id,'follow','Empezó a seguirte');
  END IF;
  RETURN NEW;
END;
$;
DROP TRIGGER IF EXISTS gd_follow_notification ON public.gd_follows;
CREATE TRIGGER gd_follow_notification AFTER INSERT ON public.gd_follows
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_follow();

CREATE OR REPLACE FUNCTION public.gd_notify_project_application()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
DECLARE v_owner uuid; v_title text;
BEGIN
  SELECT owner_id,title INTO v_owner,v_title FROM public.projects WHERE id=NEW.project_id;
  IF v_owner IS NOT NULL AND v_owner<>NEW.applicant_id THEN
    INSERT INTO public.notifications(recipient_id,actor_id,type,project_id,application_id,preview)
    VALUES(v_owner,NEW.applicant_id,'project_application',NEW.project_id,NEW.id,'Nueva solicitud para: '||coalesce(v_title,'tu proyecto'));
  END IF;
  RETURN NEW;
END;
$;
DROP TRIGGER IF EXISTS gd_project_application_notification ON public.gd_project_applications;
CREATE TRIGGER gd_project_application_notification AFTER INSERT ON public.gd_project_applications
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_project_application();

CREATE OR REPLACE FUNCTION public.gd_notify_application_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
DECLARE v_owner uuid; v_title text;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('accepted','rejected') THEN
    SELECT owner_id,title INTO v_owner,v_title FROM public.projects WHERE id=NEW.project_id;
    INSERT INTO public.notifications(recipient_id,actor_id,type,project_id,application_id,preview)
    VALUES(NEW.applicant_id,v_owner,'application_'||NEW.status,NEW.project_id,NEW.id,
      CASE WHEN NEW.status='accepted' THEN 'Tu solicitud fue aceptada: ' ELSE 'Tu solicitud fue rechazada: ' END||coalesce(v_title,'proyecto'));
  END IF;
  RETURN NEW;
END;
$;
DROP TRIGGER IF EXISTS gd_application_status_notification ON public.gd_project_applications;
CREATE TRIGGER gd_application_status_notification AFTER UPDATE OF status ON public.gd_project_applications
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_application_status();

CREATE OR REPLACE FUNCTION public.gd_notify_group_invite()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
DECLARE v_name text;
BEGIN
  IF NEW.invited_by IS NOT NULL AND NEW.invited_by<>NEW.user_id THEN
    SELECT name INTO v_name FROM public.gd_groups WHERE id=NEW.group_id;
    INSERT INTO public.notifications(recipient_id,actor_id,type,group_id,preview)
    VALUES(NEW.user_id,NEW.invited_by,'group_invite','Te invitaron al grupo: '||coalesce(v_name,'Gollab-D'));
  END IF;
  RETURN NEW;
END;
$;
DROP TRIGGER IF EXISTS gd_group_invite_notification ON public.gd_group_members;
CREATE TRIGGER gd_group_invite_notification AFTER INSERT ON public.gd_group_members
FOR EACH ROW EXECUTE FUNCTION public.gd_notify_group_invite();


-- Evita transferencias de propiedad o creación de propietarios duplicados desde el cliente.
CREATE OR REPLACE FUNCTION public.gd_protect_group_ownership()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $
BEGIN
  IF TG_TABLE_NAME='gd_groups' THEN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'La propiedad del grupo no se puede cambiar desde esta acción.';
    END IF;
  ELSIF TG_TABLE_NAME='gd_group_members' THEN
    IF OLD.role='owner' OR NEW.role='owner' THEN
      RAISE EXCEPTION 'El rol de propietario está protegido.';
    END IF;
  END IF;
  RETURN NEW;
END;
$;
REVOKE ALL ON FUNCTION public.gd_protect_group_ownership() FROM PUBLIC;
DROP TRIGGER IF EXISTS gd_groups_protect_owner ON public.gd_groups;
CREATE TRIGGER gd_groups_protect_owner BEFORE UPDATE ON public.gd_groups
FOR EACH ROW EXECUTE FUNCTION public.gd_protect_group_ownership();
DROP TRIGGER IF EXISTS gd_members_protect_owner ON public.gd_group_members;
CREATE TRIGGER gd_members_protect_owner BEFORE UPDATE ON public.gd_group_members
FOR EACH ROW EXECUTE FUNCTION public.gd_protect_group_ownership();


-- Estados de lectura y edición limitada de mensajes privados.
ALTER TABLE public.direct_messages
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS edited_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
DROP POLICY IF EXISTS direct_messages_mark_read ON public.direct_messages;
CREATE POLICY direct_messages_mark_read ON public.direct_messages FOR UPDATE TO authenticated
USING (receiver_id=auth.uid()) WITH CHECK (receiver_id=auth.uid());
DROP POLICY IF EXISTS direct_messages_edit_own ON public.direct_messages;
CREATE POLICY direct_messages_edit_own ON public.direct_messages FOR UPDATE TO authenticated
USING (sender_id=auth.uid() AND created_at>now()-interval '15 minutes' AND deleted_at IS NULL)
WITH CHECK (sender_id=auth.uid() AND created_at>now()-interval '15 minutes');
REVOKE UPDATE ON public.direct_messages FROM authenticated;
GRANT UPDATE (read_at) ON public.direct_messages TO authenticated;
GRANT UPDATE (content,edited_at,deleted_at) ON public.direct_messages TO authenticated;

NOTIFY pgrst, 'reload schema';
