-- Gollab-D 2.4 — recompensas mejores, premios cosméticos y cosméticos públicos equipados.
-- Ejecutar una sola vez en Supabase SQL Editor después de las migraciones 2.1/2.2 existentes.

ALTER TABLE public.gd_missions
  ADD COLUMN IF NOT EXISTS reward_item_id text
  REFERENCES public.gd_catalog_items(id) ON DELETE SET NULL;

INSERT INTO public.gd_catalog_items
  (id,name,description,category,price,is_active,appearance,rarity,sort_order)
VALUES
  ('name-style-glow','Glow','Estilo de nombre con resplandor violeta para destacar en tu perfil.',
   'name_style',420,true,
   '{"color":"#b18cff","glow":"0 0 16px #b18cff","motif":"Glow"}'::jsonb,
   'legendary',12001)
ON CONFLICT (id) DO UPDATE SET
  name=EXCLUDED.name, description=EXCLUDED.description, category=EXCLUDED.category,
  price=EXCLUDED.price, is_active=true, appearance=EXCLUDED.appearance,
  rarity=EXCLUDED.rarity, sort_order=EXCLUDED.sort_order;

-- Inicial: 48 XP / 36 Orbs. Extrema: 305 XP / 220 Orbs.
UPDATE public.gd_missions
SET xp_reward = 25 + split_part(id,'-',3)::integer * 18 + split_part(id,'-',4)::integer * 5,
    orb_reward = 20 + split_part(id,'-',3)::integer * 12 + split_part(id,'-',4)::integer * 4
WHERE id ~ '^mission-(post|comment|project|message|follow)-[0-9]+-[0-9]+$';

UPDATE public.gd_missions
SET xp_reward = CASE id
  WHEN 'starter-post' THEN 35 WHEN 'starter-comment' THEN 40
  WHEN 'starter-follow' THEN 25 WHEN 'starter-message' THEN 25
  WHEN 'starter-project' THEN 100 WHEN 'daily-post' THEN 35
  WHEN 'daily-comment' THEN 30 WHEN 'daily-follow' THEN 25
  WHEN 'daily-message' THEN 30 WHEN 'weekly-project' THEN 100
  WHEN 'daily-post-3' THEN 75
  WHEN 'daily-comment-5' THEN 75 WHEN 'weekly-follow-5' THEN 130
  WHEN 'weekly-message-10' THEN 150 WHEN 'weekly-project-2' THEN 220
  ELSE xp_reward END,
    orb_reward = CASE id
  WHEN 'starter-post' THEN 30 WHEN 'starter-comment' THEN 35
  WHEN 'starter-follow' THEN 25 WHEN 'starter-message' THEN 25
  WHEN 'starter-project' THEN 80 WHEN 'daily-post' THEN 30
  WHEN 'daily-comment' THEN 25 WHEN 'daily-follow' THEN 20
  WHEN 'daily-message' THEN 25 WHEN 'weekly-project' THEN 80
  WHEN 'daily-post-3' THEN 65
  WHEN 'daily-comment-5' THEN 65 WHEN 'weekly-follow-5' THEN 100
  WHEN 'weekly-message-10' THEN 120 WHEN 'weekly-project-2' THEN 180
  ELSE orb_reward END
WHERE id IN (
  'starter-post','starter-comment','starter-follow','starter-message','starter-project',
  'daily-post','daily-comment','daily-follow','daily-message','weekly-project','daily-post-3','daily-comment-5','weekly-follow-5','weekly-message-10','weekly-project-2'
);

-- Los hitos 1, 10 y 20 de cada dificultad entregan un cosmético real.
-- Variantes 1/10/20 corresponden a ediciones 1/5/10 del catálogo.
UPDATE public.gd_missions
SET reward_item_id =
  'cosmetic-' ||
  CASE split_part(id,'-',2)
    WHEN 'post' THEN 'name_style' WHEN 'comment' THEN 'badge'
    WHEN 'project' THEN 'profile_background' WHEN 'message' THEN 'ui_accent'
    WHEN 'follow' THEN 'profile_frame'
  END || '-' || split_part(id,'-',3) || '-' ||
  CASE split_part(id,'-',4)
    WHEN '1' THEN '1' WHEN '10' THEN '5' WHEN '20' THEN '10'
  END
WHERE id ~ '^mission-(post|comment|project|message|follow)-[1-9][0-9]?-(1|10|20)$';

UPDATE public.gd_missions
SET reward_item_id='name-style-glow'
WHERE id='mission-project-10-20';

-- Entrega de Orbs/XP y artículo en inventario dentro de la misma transacción.
CREATE OR REPLACE FUNCTION public.gd_claim_mission(p_mission_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_mission public.gd_missions%ROWTYPE;
  v_period text;
  v_progress public.gd_user_mission_progress%ROWTYPE;
  v_balance integer;
  v_item_rows integer := 0;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Debes iniciar sesión.'; END IF;
  SELECT * INTO v_mission FROM public.gd_missions
    WHERE id=p_mission_id AND is_active=true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Misión no disponible.'; END IF;

  v_period := CASE WHEN v_mission.frequency='daily'
    THEN to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD')
    ELSE to_char(now() AT TIME ZONE 'UTC','IYYY-"W"IW') END;

  SELECT * INTO v_progress FROM public.gd_user_mission_progress
    WHERE user_id=v_user AND mission_id=p_mission_id AND period_key=v_period
    FOR UPDATE;
  IF NOT FOUND OR v_progress.progress < v_mission.target_count THEN
    RAISE EXCEPTION 'Todavía no has completado esta misión.';
  END IF;
  IF v_progress.claimed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Ya reclamaste esta recompensa.';
  END IF;

  INSERT INTO public.gd_wallets(user_id) VALUES(v_user)
    ON CONFLICT(user_id) DO NOTHING;
  UPDATE public.gd_user_mission_progress SET claimed_at=now()
    WHERE user_id=v_user AND mission_id=p_mission_id AND period_key=v_period;

  UPDATE public.gd_wallets
    SET balance=balance+v_mission.orb_reward,
        experience=experience+v_mission.xp_reward,
        level=GREATEST(1,FLOOR((experience+v_mission.xp_reward)/100.0)::integer+1),
        updated_at=now()
    WHERE user_id=v_user RETURNING balance INTO v_balance;

  INSERT INTO public.gd_wallet_transactions(user_id,amount,reason,reference_id)
    VALUES(v_user,v_mission.orb_reward,'mission_reward',p_mission_id);

  IF v_mission.reward_item_id IS NOT NULL THEN
    INSERT INTO public.gd_user_inventory(user_id,item_id)
      VALUES(v_user,v_mission.reward_item_id)
      ON CONFLICT(user_id,item_id) DO NOTHING;
    GET DIAGNOSTICS v_item_rows = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('success',true,'balance',v_balance,
    'experience',v_mission.xp_reward,'item_awarded',(v_item_rows > 0),
    'reward_item_id',v_mission.reward_item_id);
END;
$$;
REVOKE ALL ON FUNCTION public.gd_claim_mission(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_claim_mission(text) TO authenticated;

-- RPC pública de cosméticos adquiridos/ganados. No revela cartera, mensajes ni otros datos privados.
-- El campo equipped distingue la personalización activa de los objetos en colección.
CREATE OR REPLACE FUNCTION public.gd_public_cosmetics(p_user_id uuid)
RETURNS TABLE(id text,name text,description text,category text,appearance jsonb,rarity text,equipped boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id,c.name,c.description,c.category,c.appearance,c.rarity,i.equipped
  FROM public.gd_user_inventory AS i
  JOIN public.gd_catalog_items AS c ON c.id=i.item_id
  WHERE i.user_id=p_user_id AND c.is_active=true
  ORDER BY i.equipped DESC,c.category,c.name
  LIMIT 60;
$$;
REVOKE ALL ON FUNCTION public.gd_public_cosmetics(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_public_cosmetics(uuid) TO anon,authenticated;

-- Límite diario para contener gastos del asistente Golli.
CREATE TABLE IF NOT EXISTS public.gd_golli_daily_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day_key date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  requests integer NOT NULL DEFAULT 0 CHECK(requests >= 0),
  PRIMARY KEY(user_id,day_key)
);
ALTER TABLE public.gd_golli_daily_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gd_golli_daily_usage FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.gd_consume_golli_quota(p_max integer DEFAULT 30)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_limit integer := LEAST(60,GREATEST(1,COALESCE(p_max,30)));
  v_count integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Debes iniciar sesión.'; END IF;
  INSERT INTO public.gd_golli_daily_usage AS golli_usage(user_id,day_key,requests)
    VALUES(v_user,(now() AT TIME ZONE 'UTC')::date,1)
    ON CONFLICT(user_id,day_key)
    DO UPDATE SET requests=golli_usage.requests+1
      WHERE golli_usage.requests < v_limit
    RETURNING requests INTO v_count;
  RETURN v_count IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.gd_consume_golli_quota(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gd_consume_golli_quota(integer) TO authenticated;

NOTIFY pgrst,'reload schema';
