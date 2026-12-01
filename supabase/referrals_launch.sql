-- Refer a friend, launch rules (1 December 2026). Show before running.
-- Replaces claim_referral so that:
--   1. only people new to Evoluma can use an invite (never had a subscription: no subscriptions
--      row with a product), as the terms say;
--   2. someone who already used one invite gets a clear "already used" answer instead of a silent
--      success (typing the same code again is still fine).
-- Changes nothing else and deletes nothing. Safe to run again.

create or replace function public.claim_referral(p_code text)
returns table (id uuid, status text, referrer_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_invitee uuid := auth.uid();
  v_referrer uuid;
  v_existing public.referrals%rowtype;
begin
  if v_invitee is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if v_code = '' then
    raise exception 'unknown_code' using errcode = 'P0002';
  end if;

  select p.user_id into v_referrer from public.profiles p where p.referral_code = v_code;
  if v_referrer is null then
    raise exception 'unknown_code' using errcode = 'P0002';
  end if;
  if v_referrer = v_invitee then
    raise exception 'own_code' using errcode = 'P0001';
  end if;

  select * into v_existing from public.referrals r where r.invitee_id = v_invitee;
  if found then
    if v_existing.code <> v_code then
      raise exception 'already_claimed' using errcode = 'P0004';
    end if;
    return query select v_existing.id, v_existing.status, v_existing.referrer_id;
    return;
  end if;

  if exists (
    select 1 from public.subscriptions s
    where s.user_id = v_invitee and s.product_id is not null
  ) then
    raise exception 'not_new' using errcode = 'P0003';
  end if;

  return query
    insert into public.referrals (referrer_id, invitee_id, code, status)
    values (v_referrer, v_invitee, v_code, 'invited')
    returning referrals.id, referrals.status, referrals.referrer_id;
end;
$$;

revoke all on function public.claim_referral(text) from public;
grant execute on function public.claim_referral(text) to authenticated;
grant execute on function public.claim_referral(text) to service_role;
