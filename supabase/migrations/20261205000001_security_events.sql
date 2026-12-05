-- Add-only security hardening. Nothing here alters an existing table, column, function or policy.
-- It is NOT applied yet: review it, then run it against the project when you are ready.
--
-- Why: a device ban keyed on an id the browser sends can be skipped by sending a different id.
-- This records the account, the device id and the network address together, so a ban can follow
-- the account and the address, with the device id as one signal among three.

create table if not exists public.security_events (
  id bigserial primary key,
  "userId" uuid null references auth.users(id) on delete set null,
  "deviceId" text null,
  ip inet null,
  kind text not null,
  detail jsonb not null default '{}'::jsonb,
  "createdAt" timestamptz not null default now()
);

create index if not exists security_events_user_idx on public.security_events ("userId", "createdAt" desc);
create index if not exists security_events_device_idx on public.security_events ("deviceId", "createdAt" desc);
create index if not exists security_events_ip_idx on public.security_events (ip, "createdAt" desc);
create index if not exists security_events_kind_idx on public.security_events (kind, "createdAt" desc);

alter table public.security_events enable row level security;
revoke all on public.security_events from public, anon, authenticated;

create or replace function public.chat_log_security_event(
  p_user_id uuid,
  p_device_id text,
  p_ip inet,
  p_kind text,
  p_detail jsonb default '{}'::jsonb
) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.security_events ("userId", "deviceId", ip, kind, detail)
  values (p_user_id, p_device_id, p_ip, p_kind, coalesce(p_detail, '{}'::jsonb));
$$;
revoke all on function public.chat_log_security_event(uuid, text, inet, text, jsonb) from public, anon, authenticated;
grant execute on function public.chat_log_security_event(uuid, text, inet, text, jsonb) to service_role;

-- True when the account, the device id or the address is under an active ban.
create or replace function public.chat_is_restricted(
  p_user_id uuid,
  p_device_id text,
  p_ip inet
) returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.security_events e
    where e.kind = 'ban'
      and (
        (p_user_id is not null and e."userId" = p_user_id)
        or (p_device_id is not null and e."deviceId" = p_device_id)
        or (p_ip is not null and e.ip = p_ip)
      )
      and (e.detail ->> 'until' is null or (e.detail ->> 'until')::timestamptz > now())
  );
$$;
revoke all on function public.chat_is_restricted(uuid, text, inet) from public, anon, authenticated;
grant execute on function public.chat_is_restricted(uuid, text, inet) to service_role;
