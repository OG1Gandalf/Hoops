-- Transactional email outbox + invite tokens + welcome tracking.
-- App actions / triggers only INSERT; a worker sends via Resend.

-- ---------------------------------------------------------------------------
-- Profile welcome flag
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists welcome_email_sent_at timestamptz;

-- ---------------------------------------------------------------------------
-- Invite token + role
-- ---------------------------------------------------------------------------
alter table public.workspace_invites
  add column if not exists role text not null default 'member',
  add column if not exists token_hash text,
  add column if not exists expires_at timestamptz,
  add column if not exists revoked_at timestamptz,
  add column if not exists resend_count int not null default 0,
  add column if not exists last_resent_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'workspace_invites_role_check'
  ) then
    alter table public.workspace_invites
      add constraint workspace_invites_role_check
      check (role in ('owner', 'admin', 'member'));
  end if;
end;
$$;

create unique index if not exists workspace_invites_token_hash_key
  on public.workspace_invites (token_hash)
  where token_hash is not null;

-- ---------------------------------------------------------------------------
-- Email tables (service role only — no client policies)
-- ---------------------------------------------------------------------------
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete set null,
  type text not null check (type in ('invite', 'task_assigned', 'task_assigned_digest', 'welcome')),
  to_email text not null,
  to_user_id uuid references public.profiles (id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  attempts int not null default 0,
  last_error text,
  send_after timestamptz not null default now(),
  provider_message_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_outbox_pending_idx
  on public.email_outbox (send_after, created_at)
  where status = 'pending';

create table if not exists public.email_events (
  id uuid primary key default gen_random_uuid(),
  outbox_id uuid references public.email_outbox (id) on delete set null,
  provider_message_id text,
  event text not null,
  raw jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.email_suppressions (
  email text primary key,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.email_outbox enable row level security;
alter table public.email_events enable row level security;
alter table public.email_suppressions enable row level security;

-- Owners read metadata only (no payload) via SECURITY DEFINER helper.
create or replace function public.list_email_outbox_log(p_workspace_id uuid)
returns table (
  id uuid,
  type text,
  to_email text,
  status text,
  attempts int,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_workspace_admin(p_workspace_id) then
    raise exception 'forbidden';
  end if;
  return query
    select o.id, o.type, o.to_email, o.status, o.attempts, o.last_error, o.sent_at, o.created_at
      from public.email_outbox o
     where o.workspace_id = p_workspace_id
     order by o.created_at desc
     limit 100;
end;
$$;

revoke all on function public.list_email_outbox_log(uuid) from public;
grant execute on function public.list_email_outbox_log(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Enqueue helpers
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_email(
  p_workspace_id uuid,
  p_type text,
  p_to_email text,
  p_to_user_id uuid,
  p_payload jsonb,
  p_idempotency_key text,
  p_send_after timestamptz default now()
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_email text := lower(trim(p_to_email));
begin
  if v_email is null or v_email = '' then
    return null;
  end if;

  if exists (select 1 from public.email_suppressions where email = v_email) then
    insert into public.email_outbox (
      workspace_id, type, to_email, to_user_id, payload, idempotency_key, status, last_error, send_after
    ) values (
      p_workspace_id, p_type, v_email, p_to_user_id, coalesce(p_payload, '{}'::jsonb),
      p_idempotency_key, 'skipped', 'suppressed', p_send_after
    )
    on conflict (idempotency_key) do nothing
    returning id into v_id;
    return v_id;
  end if;

  insert into public.email_outbox (
    workspace_id, type, to_email, to_user_id, payload, idempotency_key, send_after
  ) values (
    p_workspace_id, p_type, v_email, p_to_user_id, coalesce(p_payload, '{}'::jsonb),
    p_idempotency_key, coalesce(p_send_after, now())
  )
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.enqueue_email(uuid, text, text, uuid, jsonb, text, timestamptz) from public;
grant execute on function public.enqueue_email(uuid, text, text, uuid, jsonb, text, timestamptz) to service_role;

-- ---------------------------------------------------------------------------
-- Welcome email on profile create (skip seed/demo uuids)
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_welcome_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_first text;
begin
  if NEW.email is null or NEW.welcome_email_sent_at is not null then
    return NEW;
  end if;
  -- Seed demo people use fixed uuids starting with 00000000-
  if NEW.id::text like '00000000-%' then
    return NEW;
  end if;

  v_first := split_part(coalesce(NEW.full_name, split_part(NEW.email, '@', 1)), ' ', 1);

  perform public.enqueue_email(
    null,
    'welcome',
    NEW.email,
    NEW.id,
    jsonb_build_object('firstName', v_first, 'fullName', NEW.full_name),
    'welcome:' || NEW.id::text,
    now()
  );
  return NEW;
end;
$$;

drop trigger if exists trg_enqueue_welcome_email on public.profiles;
create trigger trg_enqueue_welcome_email
  after insert on public.profiles
  for each row execute function public.enqueue_welcome_email();

-- ---------------------------------------------------------------------------
-- Task assignment → outbox (batched 2 minutes)
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_task_assigned_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assignee uuid;
  v_email text;
  v_prefs jsonb;
  v_actor uuid := public.current_profile_id();
  v_bucket text;
  v_assigner_name text;
  v_idem text;
  v_title text;
  v_project text;
  v_project_key text;
  v_task_key text;
  v_client text;
  v_desc text;
begin
  if TG_OP = 'UPDATE' and NEW.assignee_id is not distinct from OLD.assignee_id then
    return NEW;
  end if;

  v_assignee := NEW.assignee_id;
  if v_assignee is null then
    return NEW;
  end if;

  -- Self-assign by the actor → no email
  if v_actor is not null and v_assignee = v_actor then
    return NEW;
  end if;

  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_id = NEW.workspace_id
      and m.user_id = v_assignee
      and m.is_active
  ) then
    return NEW;
  end if;

  select p.email, coalesce(p.notification_prefs, '{}'::jsonb)
    into v_email, v_prefs
  from public.profiles p
  where p.id = v_assignee and p.deleted_at is null;

  if v_email is null then
    return NEW;
  end if;

  -- Default: email on for assignments unless explicitly false
  if (v_prefs -> 'assignments' ->> 'email') = 'false' then
    return NEW;
  end if;

  select full_name into v_assigner_name from public.profiles where id = v_actor;
  select p.name, p.key, c.name
    into v_project, v_project_key, v_client
    from public.projects p
    left join public.clients c on c.id = p.client_id
   where p.id = NEW.project_id;

  v_task_key := coalesce(v_project_key, 'TASK') || '-' || NEW.number::text;
  v_title := NEW.title;
  v_desc := left(
    regexp_replace(coalesce(NEW.description::text, ''), '<[^>]+>', '', 'g'),
    200
  );
  v_bucket := to_char(floor(extract(epoch from now()) / 900), 'FM999999999999');
  v_idem := 'assign:' || NEW.id::text || ':' || v_assignee::text || ':' || v_bucket;

  perform public.enqueue_email(
    NEW.workspace_id,
    'task_assigned',
    v_email,
    v_assignee,
    jsonb_build_object(
      'taskId', NEW.id,
      'taskKey', v_task_key,
      'title', v_title,
      'projectName', coalesce(v_project, ''),
      'clientName', coalesce(v_client, ''),
      'type', NEW.type,
      'priority', NEW.priority,
      'dueDate', NEW.due_date,
      'publishDate', NEW.publish_date,
      'assignerName', coalesce(v_assigner_name, 'A teammate'),
      'descriptionPreview', v_desc
    ),
    v_idem,
    now() + interval '2 minutes'
  );

  return NEW;
end;
$$;

drop trigger if exists trg_enqueue_task_assigned_email on public.tasks;
create trigger trg_enqueue_task_assigned_email
  after insert or update of assignee_id on public.tasks
  for each row execute function public.enqueue_task_assigned_email();

-- ---------------------------------------------------------------------------
-- Create invite with hashed token (returns raw token once)
-- ---------------------------------------------------------------------------
create or replace function public.create_workspace_invite(
  p_workspace_id uuid,
  p_email text,
  p_role text default 'member'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text := lower(trim(p_email));
  v_role text := coalesce(nullif(trim(p_role), ''), 'member');
  v_actor uuid := public.current_profile_id();
  v_raw text;
  v_hash text;
  v_id uuid;
  v_inviter text;
  v_ws_name text;
begin
  if v_actor is null or not public.is_workspace_admin(p_workspace_id) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if v_email is null or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_email');
  end if;
  if v_role not in ('owner', 'admin', 'member') then
    return jsonb_build_object('ok', false, 'error', 'invalid_role');
  end if;

  if exists (
    select 1
      from public.workspace_members m
      join public.profiles p on p.id = m.user_id
     where m.workspace_id = p_workspace_id
       and m.is_active
       and lower(p.email) = v_email
  ) then
    return jsonb_build_object('ok', false, 'error', 'already_member');
  end if;

  v_raw := encode(gen_random_bytes(32), 'hex');
  v_hash := encode(digest(v_raw, 'sha256'), 'hex');

  select id into v_id
    from public.workspace_invites
   where workspace_id = p_workspace_id
     and lower(email) = v_email
   limit 1;

  if v_id is not null then
    update public.workspace_invites
       set invited_by = v_actor,
           role = v_role,
           token_hash = v_hash,
           expires_at = now() + interval '7 days',
           revoked_at = null,
           accepted_at = null,
           updated_at = now(),
           resend_count = resend_count + 1,
           last_resent_at = now()
     where id = v_id;
  else
    insert into public.workspace_invites (
      workspace_id, email, invited_by, role, token_hash, expires_at
    ) values (
      p_workspace_id, v_email, v_actor, v_role, v_hash, now() + interval '7 days'
    )
    returning id into v_id;
  end if;

  select full_name into v_inviter from public.profiles where id = v_actor;
  select name into v_ws_name from public.workspaces where id = p_workspace_id;

  perform public.enqueue_email(
    p_workspace_id,
    'invite',
    v_email,
    null,
    jsonb_build_object(
      'inviteId', v_id,
      'token', v_raw,
      'inviterName', coalesce(v_inviter, 'A teammate'),
      'workspaceName', coalesce(v_ws_name, 'Hoops'),
      'role', v_role,
      'expiresAt', (now() + interval '7 days')
    ),
    'invite:' || v_id::text || ':' || v_hash,
    now()
  );

  return jsonb_build_object('ok', true, 'invite_id', v_id, 'token', v_raw, 'email', v_email);
end;
$$;

revoke all on function public.create_workspace_invite(uuid, text, text) from public;
grant execute on function public.create_workspace_invite(uuid, text, text) to authenticated;

-- Accept invite by raw token after sign-in
create or replace function public.accept_workspace_invite(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_inv public.workspace_invites%rowtype;
  v_profile uuid := public.current_profile_id();
  v_email text;
begin
  if v_profile is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if p_token is null or char_length(trim(p_token)) < 20 then
    return jsonb_build_object('ok', false, 'error', 'invalid_token');
  end if;

  v_hash := encode(digest(trim(p_token), 'sha256'), 'hex');
  select * into v_inv from public.workspace_invites where token_hash = v_hash limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_token');
  end if;
  if v_inv.revoked_at is not null then
    return jsonb_build_object('ok', false, 'error', 'revoked');
  end if;
  if v_inv.accepted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'used');
  end if;
  if v_inv.expires_at is not null and v_inv.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;

  select lower(email) into v_email from public.profiles where id = v_profile;
  if v_email is null or v_email <> lower(v_inv.email) then
    return jsonb_build_object(
      'ok', false,
      'error', 'email_mismatch',
      'invited_email', v_inv.email
    );
  end if;

  insert into public.workspace_members (workspace_id, user_id, is_active, role)
  values (v_inv.workspace_id, v_profile, true, v_inv.role)
  on conflict (workspace_id, user_id) do update
    set is_active = true,
        role = excluded.role;

  update public.workspace_invites
     set accepted_at = now(), updated_at = now()
   where id = v_inv.id;

  return jsonb_build_object('ok', true, 'workspace_id', v_inv.workspace_id, 'role', v_inv.role);
end;
$$;

revoke all on function public.accept_workspace_invite(text) from public;
grant execute on function public.accept_workspace_invite(text) to authenticated;
