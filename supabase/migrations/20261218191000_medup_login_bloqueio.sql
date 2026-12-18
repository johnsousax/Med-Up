-- MedUp — erro de senha volta como resposta (não como exceção), para o contador de tentativas ficar gravado.
create or replace function public.medup_login(p_email text, p_pass text, p_ws uuid default null, p_token text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare i public.medup_invites; ws uuid := p_ws; m public.medup_members; r jsonb;
  bad constant jsonb := jsonb_build_object('error', 'e-mail ou senha incorretos');
begin
  if p_token is not null then
    select * into i from medup_invites where token_hash = medup_hash(p_token);
    if found and i.expires_at > now() then ws := i.workspace_id; end if;
  end if;
  if ws is null then return bad; end if;
  select * into m from medup_members where workspace_id = ws and lower(email) = lower(trim(coalesce(p_email, ''))) and deleted_at is null for update;
  if not found then perform pg_sleep(0.3); return bad; end if;
  if m.locked_until is not null and m.locked_until > now() then return jsonb_build_object('error', 'muitas tentativas; tente de novo em alguns minutos'); end if;
  if m.pass_hash <> extensions.crypt(coalesce(p_pass, ''), m.pass_hash) then
    update medup_members set fails = fails + 1, locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else null end where id = m.id;
    return bad;
  end if;
  update medup_members set fails = 0, locked_until = null where id = m.id;
  if i.id is not null and i.used_at is null and i.workspace_id = ws then update medup_invites set used_by = m.id, used_at = now() where id = i.id; end if;
  r := medup_new_session(m);
  return r || jsonb_build_object('queue_id', i.queue_id);
end $$;
grant execute on function public.medup_login(text, text, uuid, text) to anon, authenticated;
