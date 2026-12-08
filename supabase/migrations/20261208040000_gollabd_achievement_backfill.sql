-- Gollab-D 2.1 — completar logros históricos para cuentas existentes.
-- Ejecutar UNA VEZ después de 20261208030000_gollabd_social_catalogs_and_repairs.sql.
-- Idempotente: solo recompensa logros que aún no estaban registrados para cada usuario.

INSERT INTO public.gd_achievements(id,name,description,xp_reward,orb_reward) VALUES
 ('first-post','Primera publicación','Comparte tu primera publicación.',20,10),
 ('first-project','Primer proyecto','Crea tu primer proyecto.',40,20),
 ('community-member','Parte de la comunidad','Empieza a seguir a otros creadores.',15,5),
 ('team-player','En equipo','Únete a un grupo de Gollab-D.',25,10)
ON CONFLICT(id) DO NOTHING;

WITH eligible AS (
  SELECT DISTINCT author_id AS user_id,'first-post'::text AS achievement_id
  FROM public.posts WHERE author_id IS NOT NULL
  UNION
  SELECT DISTINCT owner_id,'first-project'::text
  FROM public.projects WHERE owner_id IS NOT NULL
  UNION
  SELECT DISTINCT follower_id,'community-member'::text
  FROM public.gd_follows WHERE follower_id IS NOT NULL
  UNION
  SELECT DISTINCT user_id,'team-player'::text
  FROM public.gd_group_members WHERE user_id IS NOT NULL
),
awarded AS (
  INSERT INTO public.gd_user_achievements(user_id,achievement_id)
  SELECT user_id,achievement_id FROM eligible
  ON CONFLICT(user_id,achievement_id) DO NOTHING
  RETURNING user_id,achievement_id
),
reward_rows AS (
  SELECT a.user_id,a.achievement_id,g.xp_reward,g.orb_reward
  FROM awarded a
  JOIN public.gd_achievements g ON g.id=a.achievement_id
),
totals AS (
  SELECT user_id,sum(xp_reward)::integer AS xp,sum(orb_reward)::integer AS orbs
  FROM reward_rows GROUP BY user_id
),
wallet_updates AS (
  INSERT INTO public.gd_wallets(user_id,balance,experience,level,updated_at)
  SELECT user_id,orbs,xp,GREATEST(1,FLOOR(xp/100.0)::integer+1),now()
  FROM totals
  ON CONFLICT(user_id) DO UPDATE SET
    balance=public.gd_wallets.balance+EXCLUDED.balance,
    experience=public.gd_wallets.experience+EXCLUDED.experience,
    level=GREATEST(1,FLOOR((public.gd_wallets.experience+EXCLUDED.experience)/100.0)::integer+1),
    updated_at=now()
  RETURNING user_id
),
transaction_rows AS (
  INSERT INTO public.gd_wallet_transactions(user_id,amount,reason,reference_id)
  SELECT user_id,orb_reward,'achievement_backfill',achievement_id
  FROM reward_rows WHERE orb_reward>0
  RETURNING id
)
SELECT count(*) AS historical_achievements_awarded FROM awarded;

NOTIFY pgrst,'reload schema';
