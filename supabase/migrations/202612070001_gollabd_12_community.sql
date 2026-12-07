-- Gollab-D 1.2 · expansión de comunidad
-- Ejecutar UNA sola vez en Supabase > SQL Editor.
-- Esta migración es aditiva: no elimina tablas ni publicaciones existentes.

begin;

-- Publicaciones: clasificación y adjuntos.
alter table public.posts
  add column if not exists post_type text not null default 'showcase',
  add column if not exists tags text[] not null default '{}',
  add column if not exists media_path text,
  add column if not exists media_type text;

alter table public.posts
  drop constraint if exists posts_post_type_check;
alter table public.posts
  add constraint posts_post_type_check
  check (post_type in ('showcase','progress','collaboration','resource'));

-- Proyectos: información adicional para su ficha.
alter table public.projects
  add column if not exists banner_path text,
  add column if not exists level_id text,
  add column if not exists video_url text,
  add column if not exists updated_at timestamptz not null default now();

-- Perfil ampliado. Se mantienen los campos existentes.
alter table public.profiles
  add column if not exists display_name text,
  add column if not exists subtitle text,
  add column if not exists avatar_path text,
  add column if not exists banner_path text,
  add column if not exists specialties text[] not null default '{}',
  add column if not exists gd_player_id text,
  add column if not exists is_private boolean not null default false;

-- Habilidades/roles públicos de cada creador.
create table if not exists public.creator_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill text not null,
  experience_level text not null default 'intermediate'
    check (experience_level in ('beginner','intermediate','advanced')),
  created_at timestamptz not null default now(),
  unique(user_id, skill)
);

-- Comentarios de publicaciones.
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.post_comments(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Notificaciones. La app podrá leerlas; su creación se hará desde acciones
-- verificadas en el backend para evitar que un usuario fabrique avisos.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null,
  entity_type text,
  entity_id uuid,
  message text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Conversaciones privadas y participantes.
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  is_group boolean not null default false,
  title text,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

-- Grupos/comunidades.
create table if not exists public.community_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 60),
  description text not null default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.community_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);


-- Al crear una conversación o grupo, el creador queda inscrito automáticamente.
create or replace function public.gollabd_add_conversation_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.conversation_members (conversation_id, user_id)
  values (new.id, new.created_by)
  on conflict do nothing;
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_conversation_creator_member on public.conversations;
create trigger gollabd_conversation_creator_member
after insert on public.conversations
for each row execute function public.gollabd_add_conversation_creator();

create or replace function public.gollabd_add_group_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_group_owner_member on public.community_groups;
create trigger gollabd_group_owner_member
after insert on public.community_groups
for each row execute function public.gollabd_add_group_owner();


-- Adjuntos de proyectos.
create table if not exists public.project_attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  file_path text not null,
  media_type text not null check (media_type in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm')),
  created_at timestamptz not null default now()
);
create index if not exists project_attachments_project_idx
  on public.project_attachments(project_id, created_at);

alter table public.project_attachments enable row level security;
drop policy if exists "Public project attachments are visible" on public.project_attachments;
create policy "Public project attachments are visible" on public.project_attachments for select
  using (exists (select 1 from public.projects p
    where p.id = project_id and (p.is_public or p.owner_id = auth.uid())));
drop policy if exists "Project owners add attachments" on public.project_attachments;
create policy "Project owners add attachments" on public.project_attachments for insert
  with check (uploaded_by = auth.uid() and exists (
    select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()
  ));
drop policy if exists "Uploaders delete own attachments" on public.project_attachments;
create policy "Uploaders delete own attachments" on public.project_attachments for delete
  using (uploaded_by = auth.uid());

-- Crear una notificación cuando alguien comenta una publicación.
create or replace function public.gollabd_notify_post_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
declare
  post_owner uuid;
begin
  select p.author_id into post_owner
  from public.posts p where p.id = new.post_id;

  if post_owner is not null and post_owner <> new.author_id then
    insert into public.notifications
      (recipient_id, actor_id, kind, entity_type, entity_id, message)
    values
      (post_owner, new.author_id, 'comment', 'post', new.post_id,
       'Alguien comentó tu publicación.');
  end if;
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_post_comment_notification on public.post_comments;
create trigger gollabd_post_comment_notification
after insert on public.post_comments
for each row execute function public.gollabd_notify_post_comment();


-- Solicitudes para participar en proyectos.
create table if not exists public.project_applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  applicant_id uuid not null references auth.users(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 1500),
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, applicant_id)
);
create index if not exists project_applications_project_idx
  on public.project_applications(project_id, created_at desc);

alter table public.project_applications enable row level security;
drop policy if exists "Applicants and owners read applications" on public.project_applications;
create policy "Applicants and owners read applications" on public.project_applications for select
  using (applicant_id = auth.uid() or exists (
    select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()
  ));
drop policy if exists "Users apply to public projects" on public.project_applications;
create policy "Users apply to public projects" on public.project_applications for insert
  with check (applicant_id = auth.uid() and exists (
    select 1 from public.projects p
    where p.id = project_id and p.is_public and p.owner_id <> auth.uid()
  ));
drop policy if exists "Project owners review applications" on public.project_applications;
create policy "Project owners review applications" on public.project_applications for update
  using (exists (select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid()));
drop policy if exists "Applicants withdraw own applications" on public.project_applications;
create policy "Applicants withdraw own applications" on public.project_applications for delete
  using (applicant_id = auth.uid() and status = 'pending');

create or replace function public.gollabd_notify_project_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
declare
  project_owner uuid;
begin
  select p.owner_id into project_owner
  from public.projects p where p.id = new.project_id;
  if project_owner is not null and project_owner <> new.applicant_id then
    insert into public.notifications
      (recipient_id, actor_id, kind, entity_type, entity_id, message)
    values
      (project_owner, new.applicant_id, 'project_application', 'project', new.project_id,
       'Alguien ha solicitado colaborar en tu proyecto.');
  end if;
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_project_application_notification on public.project_applications;
create trigger gollabd_project_application_notification
after insert on public.project_applications
for each row execute function public.gollabd_notify_project_application();


-- Seguimientos y reacciones a publicaciones.
create table if not exists public.user_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.user_follows enable row level security;
alter table public.post_likes enable row level security;
drop policy if exists "Follow relationships are public" on public.user_follows;
create policy "Follow relationships are public" on public.user_follows for select using (true);
drop policy if exists "Users follow from their own account" on public.user_follows;
create policy "Users follow from their own account" on public.user_follows for insert
  with check (follower_id = auth.uid());
drop policy if exists "Users unfollow from their own account" on public.user_follows;
create policy "Users unfollow from their own account" on public.user_follows for delete
  using (follower_id = auth.uid());
drop policy if exists "Post likes are public" on public.post_likes;
create policy "Post likes are public" on public.post_likes for select using (true);
drop policy if exists "Users like posts from their own account" on public.post_likes;
create policy "Users like posts from their own account" on public.post_likes for insert
  with check (user_id = auth.uid());
drop policy if exists "Users remove their own post likes" on public.post_likes;
create policy "Users remove their own post likes" on public.post_likes for delete
  using (user_id = auth.uid());

create or replace function public.gollabd_notify_new_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.notifications
    (recipient_id, actor_id, kind, entity_type, entity_id, message)
  values
    (new.following_id, new.follower_id, 'follow', 'profile', new.follower_id,
     'Alguien comenzó a seguirte.');
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_new_follow_notification on public.user_follows;
create trigger gollabd_new_follow_notification
after insert on public.user_follows
for each row execute function public.gollabd_notify_new_follow();


-- Progresión, GD Orbs y cosméticos virtuales (sin compras con dinero real).
create table if not exists public.gollabd_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  orbs integer not null default 0 check (orbs >= 0),
  level integer not null default 1 check (level >= 1),
  updated_at timestamptz not null default now()
);
create table if not exists public.gollabd_reward_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  source_id uuid not null,
  xp_awarded integer not null default 0,
  orbs_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  unique(user_id,event_type,source_id)
);
create table if not exists public.gollabd_cosmetics (
  id text primary key,
  name text not null,
  description text not null default '',
  cosmetic_type text not null check (cosmetic_type in ('theme','frame','badge','font','sticker')),
  rarity text not null default 'common' check (rarity in ('common','rare','epic','legendary')),
  price_orbs integer not null default 0 check (price_orbs >= 0),
  config jsonb not null default '{}'::jsonb,
  active boolean not null default true
);
create table if not exists public.gollabd_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cosmetic_id text not null references public.gollabd_cosmetics(id) on delete cascade,
  equipped boolean not null default false,
  purchased_at timestamptz not null default now(),
  unique(user_id,cosmetic_id)
);

alter table public.gollabd_wallets enable row level security;
alter table public.gollabd_reward_events enable row level security;
alter table public.gollabd_cosmetics enable row level security;
alter table public.gollabd_inventory enable row level security;
drop policy if exists "Users read own wallet" on public.gollabd_wallets;
create policy "Users read own wallet" on public.gollabd_wallets for select using (user_id = auth.uid());
drop policy if exists "Users read own reward history" on public.gollabd_reward_events;
create policy "Users read own reward history" on public.gollabd_reward_events for select using (user_id = auth.uid());
drop policy if exists "Cosmetics catalog is public" on public.gollabd_cosmetics;
create policy "Cosmetics catalog is public" on public.gollabd_cosmetics for select using (active = true);
drop policy if exists "Users read own inventory" on public.gollabd_inventory;
create policy "Users read own inventory" on public.gollabd_inventory for select using (user_id = auth.uid());

insert into public.gollabd_cosmetics(id,name,description,cosmetic_type,rarity,price_orbs,config)
values
 ('theme-stereo','Stereo Dawn','Tema clásico inspirado en los primeros niveles.','theme','common',0,'{"theme":"stereo"}'),
 ('theme-neon','Neon Pulse','Colores eléctricos para tu espacio.','theme','rare',60,'{"theme":"neon"}'),
 ('theme-sunset','Sunset Grid','Tonos cálidos y geométricos.','theme','rare',75,'{"theme":"sunset"}'),
 ('frame-cyan','Marco Cian','Un marco brillante para tu avatar.','frame','common',35,'{"frame":"cyan"}'),
 ('frame-gold','Marco Dorado','Un marco de rareza épica.','frame','epic',150,'{"frame":"gold"}'),
 ('badge-builder','Insignia Builder','Insignia para creadores activos.','badge','rare',90,'{"badge":"builder"}'),
 ('sticker-cube','Sticker Cubo','Un sticker geométrico para tu colección.','sticker','common',25,'{"sticker":"cube"}')
on conflict (id) do nothing;

insert into public.gollabd_wallets(user_id)
select id from public.profiles
on conflict (user_id) do nothing;

insert into public.gollabd_inventory(user_id,cosmetic_id)
select user_id,'theme-stereo' from public.gollabd_wallets
on conflict (user_id,cosmetic_id) do nothing;

create or replace function public.gollabd_create_wallet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.gollabd_wallets(user_id) values (new.id)
  on conflict (user_id) do nothing;
  insert into public.gollabd_inventory(user_id,cosmetic_id)
  values (new.id,'theme-stereo') on conflict (user_id,cosmetic_id) do nothing;
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_profile_wallet on public.profiles;
create trigger gollabd_profile_wallet
after insert on public.profiles
for each row execute function public.gollabd_create_wallet();

create or replace function public.gollabd_award_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
declare
  actor uuid;
  source uuid;
  kind text;
  award_xp integer;
  award_orbs integer;
  daily_count integer;
  inserted_event uuid;
begin
  if tg_table_name = 'posts' then
    actor := new.author_id; source := new.id; kind := 'post'; award_xp := 8; award_orbs := 1;
  elsif tg_table_name = 'projects' then
    actor := new.owner_id; source := new.id; kind := 'project'; award_xp := 20; award_orbs := 2;
  elsif tg_table_name = 'post_comments' then
    actor := new.author_id; source := new.id; kind := 'comment'; award_xp := 3; award_orbs := 0;
  elsif tg_table_name = 'project_applications' then
    actor := new.applicant_id; source := new.id; kind := 'application'; award_xp := 5; award_orbs := 0;
  else
    return new;
  end if;

  if actor is null then return new; end if;
  insert into public.gollabd_wallets(user_id) values (actor)
  on conflict (user_id) do nothing;
  perform 1 from public.gollabd_wallets where user_id = actor for update;
  select count(*) into daily_count from public.gollabd_reward_events
    where user_id = actor and created_at >= date_trunc('day', now());
  if daily_count >= 10 then return new; end if;

  insert into public.gollabd_reward_events(user_id,event_type,source_id,xp_awarded,orbs_awarded)
  values (actor,kind,source,award_xp,award_orbs)
  on conflict (user_id,event_type,source_id) do nothing
  returning id into inserted_event;

  if inserted_event is not null then
    update public.gollabd_wallets
    set xp = xp + award_xp,
        orbs = orbs + award_orbs,
        level = greatest(1, floor(sqrt((xp + award_xp) / 100.0))::integer + 1),
        updated_at = now()
    where user_id = actor;
  end if;
  return new;
end;
$gollabd$;

drop trigger if exists gollabd_reward_post on public.posts;
create trigger gollabd_reward_post after insert on public.posts
for each row execute function public.gollabd_award_activity();
drop trigger if exists gollabd_reward_project on public.projects;
create trigger gollabd_reward_project after insert on public.projects
for each row execute function public.gollabd_award_activity();
drop trigger if exists gollabd_reward_comment on public.post_comments;
create trigger gollabd_reward_comment after insert on public.post_comments
for each row execute function public.gollabd_award_activity();
drop trigger if exists gollabd_reward_application on public.project_applications;
create trigger gollabd_reward_application after insert on public.project_applications
for each row execute function public.gollabd_award_activity();

create or replace function public.gollabd_purchase_cosmetic(p_cosmetic_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $gollabd$
declare
  item public.gollabd_cosmetics%rowtype;
  buyer uuid := auth.uid();
begin
  if buyer is null then return false; end if;
  select * into item from public.gollabd_cosmetics
    where id = p_cosmetic_id and active = true;
  if not found then return false; end if;
  if exists (select 1 from public.gollabd_inventory
    where user_id = buyer and cosmetic_id = p_cosmetic_id) then return false; end if;
  insert into public.gollabd_wallets(user_id) values (buyer)
    on conflict (user_id) do nothing;
  update public.gollabd_wallets set orbs = orbs - item.price_orbs, updated_at = now()
    where user_id = buyer and orbs >= item.price_orbs;
  if not found then return false; end if;
  insert into public.gollabd_inventory(user_id,cosmetic_id)
    values (buyer,p_cosmetic_id);
  return true;
end;
$gollabd$;

create or replace function public.gollabd_equip_cosmetic(p_cosmetic_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $gollabd$
declare
  buyer uuid := auth.uid();
  item_type text;
begin
  if buyer is null then return false; end if;
  select c.cosmetic_type into item_type
  from public.gollabd_inventory i
  join public.gollabd_cosmetics c on c.id=i.cosmetic_id
  where i.user_id=buyer and i.cosmetic_id=p_cosmetic_id;
  if item_type is null then return false; end if;
  update public.gollabd_inventory i set equipped=false
  from public.gollabd_cosmetics c
  where i.cosmetic_id=c.id and i.user_id=buyer and c.cosmetic_type=item_type;
  update public.gollabd_inventory set equipped=true
  where user_id=buyer and cosmetic_id=p_cosmetic_id;
  return true;
end;
$gollabd$;

grant execute on function public.gollabd_purchase_cosmetic(text) to authenticated;
grant execute on function public.gollabd_equip_cosmetic(text) to authenticated;


-- Colaboradores aceptados y chat interno por proyecto.
create table if not exists public.project_collaborators (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'Collaborator',
  joined_at timestamptz not null default now(),
  primary key (project_id,user_id)
);
create table if not exists public.project_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  created_at timestamptz not null default now()
);
alter table public.project_collaborators enable row level security;
alter table public.project_messages enable row level security;
drop policy if exists "Public projects show collaborators" on public.project_collaborators;
create policy "Public projects show collaborators" on public.project_collaborators for select
  using (user_id = auth.uid() or exists (
    select 1 from public.projects p
    where p.id = project_id and (p.is_public or p.owner_id = auth.uid())
  ));
drop policy if exists "Owners and collaborators read project chat" on public.project_messages;
create policy "Owners and collaborators read project chat" on public.project_messages for select
  using (exists (select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid())
    or exists (select 1 from public.project_collaborators pc
      where pc.project_id = project_messages.project_id and pc.user_id = auth.uid()));
drop policy if exists "Owners and collaborators send project chat" on public.project_messages;
create policy "Owners and collaborators send project chat" on public.project_messages for insert
  with check (author_id = auth.uid() and (
    exists (select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid())
    or exists (select 1 from public.project_collaborators pc
      where pc.project_id = project_messages.project_id and pc.user_id = auth.uid())
  ));

create or replace function public.gollabd_protect_application_identity()
returns trigger
language plpgsql
set search_path = ''
as $gollabd$
begin
  if new.project_id <> old.project_id or new.applicant_id <> old.applicant_id then
    raise exception 'No se puede cambiar la identidad de una solicitud';
  end if;
  return new;
end;
$gollabd$;
drop trigger if exists gollabd_application_identity_guard on public.project_applications;
create trigger gollabd_application_identity_guard
before update on public.project_applications
for each row execute function public.gollabd_protect_application_identity();

create or replace function public.gollabd_after_application_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
declare
  project_owner uuid;
begin
  if new.status is distinct from old.status then
    select owner_id into project_owner from public.projects where id = new.project_id;
    if new.status = 'accepted' then
      insert into public.project_collaborators(project_id,user_id,role)
      values (new.project_id,new.applicant_id,'Collaborator')
      on conflict (project_id,user_id) do nothing;
    end if;
    insert into public.notifications
      (recipient_id,actor_id,kind,entity_type,entity_id,message)
    values
      (new.applicant_id,project_owner,'application_' || new.status,'project',new.project_id,
       case when new.status='accepted' then 'Tu solicitud de colaboración fue aceptada.'
            when new.status='rejected' then 'Tu solicitud de colaboración no fue aceptada.'
            else 'El estado de tu solicitud cambió.' end);
  end if;
  return new;
end;
$gollabd$;
drop trigger if exists gollabd_application_review_notification on public.project_applications;
create trigger gollabd_application_review_notification
after update on public.project_applications
for each row execute function public.gollabd_after_application_review();


-- Avisos para mensajes privados, grupos y chats de proyecto.
create or replace function public.gollabd_notify_direct_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.notifications(recipient_id,actor_id,kind,entity_type,entity_id,message)
  select cm.user_id,new.sender_id,'message','conversation',new.conversation_id,
    'Tienes un mensaje nuevo.'
  from public.conversation_members cm
  where cm.conversation_id=new.conversation_id and cm.user_id<>new.sender_id;
  return new;
end;
$gollabd$;
drop trigger if exists gollabd_direct_message_notification on public.direct_messages;
create trigger gollabd_direct_message_notification
after insert on public.direct_messages
for each row execute function public.gollabd_notify_direct_message();

create or replace function public.gollabd_notify_group_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.notifications(recipient_id,actor_id,kind,entity_type,entity_id,message)
  select gm.user_id,new.author_id,'group_message','group',new.group_id,
    'Hay un mensaje nuevo en uno de tus grupos.'
  from public.group_members gm
  where gm.group_id=new.group_id and gm.user_id<>new.author_id;
  return new;
end;
$gollabd$;
drop trigger if exists gollabd_group_message_notification on public.group_messages;
create trigger gollabd_group_message_notification
after insert on public.group_messages
for each row execute function public.gollabd_notify_group_message();

create or replace function public.gollabd_notify_project_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $gollabd$
begin
  insert into public.notifications(recipient_id,actor_id,kind,entity_type,entity_id,message)
  select recipients.user_id,new.author_id,'project_message','project',new.project_id,
    'Hay un mensaje nuevo en el chat de un proyecto.'
  from (
    select p.owner_id as user_id from public.projects p where p.id=new.project_id
    union
    select pc.user_id from public.project_collaborators pc where pc.project_id=new.project_id
  ) recipients
  where recipients.user_id<>new.author_id;
  return new;
end;
$gollabd$;
drop trigger if exists gollabd_project_message_notification on public.project_messages;
create trigger gollabd_project_message_notification
after insert on public.project_messages
for each row execute function public.gollabd_notify_project_message();

-- Índices para consultas habituales.
create index if not exists posts_created_at_idx on public.posts(created_at desc);
create index if not exists post_comments_post_created_idx on public.post_comments(post_id, created_at);
create index if not exists notifications_recipient_created_idx on public.notifications(recipient_id, created_at desc);
create index if not exists direct_messages_conversation_created_idx on public.direct_messages(conversation_id, created_at);
create index if not exists group_messages_group_created_idx on public.group_messages(group_id, created_at);
create index if not exists creator_skills_skill_idx on public.creator_skills(skill);

-- RLS.
alter table public.creator_skills enable row level security;
alter table public.post_comments enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.direct_messages enable row level security;
alter table public.community_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;

-- Skills: visibles públicamente; cada persona administra las propias.
drop policy if exists "Skills are public" on public.creator_skills;
create policy "Skills are public" on public.creator_skills for select using (true);
drop policy if exists "Users manage own skills" on public.creator_skills;
create policy "Users manage own skills" on public.creator_skills for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Comentarios: lectura pública; cada usuario crea, edita o borra los propios.
drop policy if exists "Comments are public" on public.post_comments;
create policy "Comments are public" on public.post_comments for select using (true);
drop policy if exists "Users create own comments" on public.post_comments;
create policy "Users create own comments" on public.post_comments for insert
  with check (author_id = auth.uid());
drop policy if exists "Users update own comments" on public.post_comments;
create policy "Users update own comments" on public.post_comments for update
  using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists "Users delete own comments" on public.post_comments;
create policy "Users delete own comments" on public.post_comments for delete
  using (author_id = auth.uid());

-- Notificaciones: cada usuario ve y marca las suyas. No se permite insertarlas
-- desde el navegador; se añadirán mediante backend/funciones verificadas.
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications" on public.notifications for select
  using (recipient_id = auth.uid());
drop policy if exists "Users mark own notifications" on public.notifications;
create policy "Users mark own notifications" on public.notifications for update
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- Conversaciones: solo participantes pueden verlas y añadir mensajes.
drop policy if exists "Members read conversations" on public.conversations;
create policy "Members read conversations" on public.conversations for select
  using (exists (select 1 from public.conversation_members cm
    where cm.conversation_id = id and cm.user_id = auth.uid()));
drop policy if exists "Authenticated create conversations" on public.conversations;
create policy "Authenticated create conversations" on public.conversations for insert
  with check (created_by = auth.uid());
drop policy if exists "Members read conversation members" on public.conversation_members;
create policy "Members read conversation members" on public.conversation_members for select
  using (user_id = auth.uid());
drop policy if exists "Conversation creator adds members" on public.conversation_members;
create policy "Conversation creator adds members" on public.conversation_members for insert
  with check (exists (select 1 from public.conversations c
    where c.id = conversation_id and c.created_by = auth.uid()));
drop policy if exists "Members read direct messages" on public.direct_messages;
create policy "Members read direct messages" on public.direct_messages for select
  using (exists (select 1 from public.conversation_members cm
    where cm.conversation_id = direct_messages.conversation_id and cm.user_id = auth.uid()));
drop policy if exists "Members send direct messages" on public.direct_messages;
create policy "Members send direct messages" on public.direct_messages for insert
  with check (sender_id = auth.uid() and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = direct_messages.conversation_id and cm.user_id = auth.uid()
  ));
drop policy if exists "Authors delete own direct messages" on public.direct_messages;
create policy "Authors delete own direct messages" on public.direct_messages for delete
  using (sender_id = auth.uid());

-- Grupos: públicos visibles; privados solo miembros. Alta y administración
-- inicial del grupo por su creador.
drop policy if exists "Public groups or memberships" on public.community_groups;
create policy "Public groups or memberships" on public.community_groups for select
  using (is_public or exists (select 1 from public.group_members gm
    where gm.group_id = id and gm.user_id = auth.uid()));
drop policy if exists "Users create groups" on public.community_groups;
create policy "Users create groups" on public.community_groups for insert
  with check (owner_id = auth.uid());
drop policy if exists "Owners update groups" on public.community_groups;
create policy "Owners update groups" on public.community_groups for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Members read group members" on public.group_members;
create policy "Members read group members" on public.group_members for select
  using (user_id = auth.uid());
drop policy if exists "Users join public groups" on public.group_members;
create policy "Users join public groups" on public.group_members for insert
  with check (user_id = auth.uid() and exists (
    select 1 from public.community_groups g
    where g.id = group_id and g.is_public
  ));
drop policy if exists "Users leave groups" on public.group_members;
create policy "Users leave groups" on public.group_members for delete
  using (user_id = auth.uid());
drop policy if exists "Members read group messages" on public.group_messages;
create policy "Members read group messages" on public.group_messages for select
  using (exists (select 1 from public.group_members gm
    where gm.group_id = group_messages.group_id and gm.user_id = auth.uid()));
drop policy if exists "Members send group messages" on public.group_messages;
create policy "Members send group messages" on public.group_messages for insert
  with check (author_id = auth.uid() and exists (
    select 1 from public.group_members gm
    where gm.group_id = group_messages.group_id and gm.user_id = auth.uid()
  ));

commit;

-- Storage: bucket privado para adjuntos y medios de proyectos/publicaciones.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gollabd-media',
  'gollabd-media',
  true,
  52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users upload own Gollab-D media" on storage.objects;
create policy "Users upload own Gollab-D media" on storage.objects for insert
  to authenticated with check (
    bucket_id = 'gollabd-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users read Gollab-D media" on storage.objects;
create policy "Users read Gollab-D media" on storage.objects for select
  to authenticated using (
    bucket_id = 'gollabd-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update own Gollab-D media" on storage.objects;
create policy "Users update own Gollab-D media" on storage.objects for update
  to authenticated using (
    bucket_id = 'gollabd-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'gollabd-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own Gollab-D media" on storage.objects;
create policy "Users delete own Gollab-D media" on storage.objects for delete
  to authenticated using (
    bucket_id = 'gollabd-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
