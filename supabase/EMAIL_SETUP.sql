-- =============================================================================
-- Hoops email outbox — paste once into the Supabase SQL Editor
-- Safe to run more than once (IF NOT EXISTS / DROP IF EXISTS).
-- Additive only: does not alter profiles, tasks, workspace_invites, or RLS on
-- existing app tables. Service role writes the outbox; clients cannot.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Stop legacy triggers from an earlier email attempt (if present)
-- ---------------------------------------------------------------------------
drop trigger if exists trg_enqueue_welcome_email on public.profiles;
drop trigger if exists trg_enqueue_task_assigned_email on public.tasks;
drop function if exists public.enqueue_welcome_email();
drop function if exists public.enqueue_task_assigned_email();

-- If an older outbox shape exists (idempotency_key / payload), rename it aside
-- so the new table can be created cleanly. No data is deleted.
do $$
begin
  if to_regclass('public.email_outbox') is not null
     and exists (
       select 1
         from information_schema.columns
        where table_schema = 'public'
          and table_name = 'email_outbox'
          and column_name = 'idempotency_key'
     )
     and not exists (
       select 1
         from information_schema.columns
        where table_schema = 'public'
          and table_name = 'email_outbox'
          and column_name = 'event_type'
     )
  then
    alter table public.email_outbox rename to email_outbox_legacy;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Outbox (service role only)
-- ---------------------------------------------------------------------------
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete set null,
  to_profile_id uuid references public.profiles (id) on delete set null,
  to_email text not null,
  event_type text not null,
  subject text not null,
  html text not null,
  text text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'skipped')),
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists email_outbox_pending_idx
  on public.email_outbox (created_at)
  where status = 'pending';

create index if not exists email_outbox_workspace_created_idx
  on public.email_outbox (workspace_id, created_at desc);

alter table public.email_outbox enable row level security;

-- No policies for authenticated/anon — PostgREST client access is denied.
-- Service role bypasses RLS for the server worker.

revoke all on table public.email_outbox from anon, authenticated;
grant all on table public.email_outbox to service_role;

-- ---------------------------------------------------------------------------
-- Admin-only metadata log (no html/text bodies)
-- ---------------------------------------------------------------------------
-- Must DROP first: an earlier attempt used a different OUT row shape (42P13).
drop function if exists public.list_email_outbox_log(uuid);

create or replace function public.list_email_outbox_log(p_workspace_id uuid)
returns table (
  id uuid,
  event_type text,
  to_email text,
  status text,
  attempts int,
  last_error text,
  subject text,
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
    select
      o.id,
      o.event_type,
      o.to_email,
      o.status,
      o.attempts,
      o.last_error,
      o.subject,
      o.sent_at,
      o.created_at
    from public.email_outbox o
   where o.workspace_id = p_workspace_id
   order by o.created_at desc
   limit 10;
end;
$$;

revoke all on function public.list_email_outbox_log(uuid) from public;
grant execute on function public.list_email_outbox_log(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Keep invite RPC usable without writing the outbox (app enqueues instead)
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

  -- token columns may already exist from an earlier migration; if not, invite
  -- still records the email row and returns ok without a magic link.
  v_raw := null;
  v_hash := null;
  begin
    v_raw := encode(gen_random_bytes(32), 'hex');
    v_hash := encode(digest(v_raw, 'sha256'), 'hex');
  exception
    when undefined_function then
      v_raw := null;
      v_hash := null;
  end;

  select id into v_id
    from public.workspace_invites
   where workspace_id = p_workspace_id
     and lower(email) = v_email
   limit 1;

  if v_id is not null then
    begin
      update public.workspace_invites
         set invited_by = v_actor,
             updated_at = now(),
             accepted_at = null,
             role = v_role,
             token_hash = v_hash,
             expires_at = case when v_hash is null then null else now() + interval '7 days' end,
             revoked_at = null,
             resend_count = coalesce(resend_count, 0) + 1,
             last_resent_at = now()
       where id = v_id;
    exception
      when undefined_column then
        update public.workspace_invites
           set invited_by = v_actor,
               updated_at = now(),
               accepted_at = null
         where id = v_id;
    end;
  else
    begin
      insert into public.workspace_invites (
        workspace_id, email, invited_by, role, token_hash, expires_at
      ) values (
        p_workspace_id, v_email, v_actor, v_role, v_hash,
        case when v_hash is null then null else now() + interval '7 days' end
      )
      returning id into v_id;
    exception
      when undefined_column then
        insert into public.workspace_invites (workspace_id, email, invited_by)
        values (p_workspace_id, v_email, v_actor)
        returning id into v_id;
    end;
  end if;

  return jsonb_build_object(
    'ok', true,
    'invite_id', v_id,
    'token', v_raw,
    'email', v_email,
    'role', v_role
  );
end;
$$;

revoke all on function public.create_workspace_invite(uuid, text, text) from public;
grant execute on function public.create_workspace_invite(uuid, text, text) to authenticated;

-- Accept invite by raw token (no-op replace if already present)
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

  begin
    v_hash := encode(digest(trim(p_token), 'sha256'), 'hex');
  exception
    when undefined_function then
      return jsonb_build_object('ok', false, 'error', 'invalid_token');
  end;

  begin
    select * into v_inv from public.workspace_invites where token_hash = v_hash limit 1;
  exception
    when undefined_column then
      return jsonb_build_object('ok', false, 'error', 'invalid_token');
  end;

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

  begin
    insert into public.workspace_members (workspace_id, user_id, is_active, role)
    values (v_inv.workspace_id, v_profile, true, coalesce(v_inv.role, 'member'))
    on conflict (workspace_id, user_id) do update
      set is_active = true,
          role = excluded.role;
  exception
    when undefined_column then
      insert into public.workspace_members (workspace_id, user_id, is_active)
      values (v_inv.workspace_id, v_profile, true)
      on conflict (workspace_id, user_id) do update set is_active = true;
  end;

  update public.workspace_invites
     set accepted_at = now(), updated_at = now()
   where id = v_inv.id;

  return jsonb_build_object(
    'ok', true,
    'workspace_id', v_inv.workspace_id,
    'role', coalesce(v_inv.role, 'member')
  );
end;
$$;

revoke all on function public.accept_workspace_invite(text) from public;
grant execute on function public.accept_workspace_invite(text) to authenticated;
