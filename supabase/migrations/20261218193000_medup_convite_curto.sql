-- MedUp — convite com código curto (10 caracteres sem letras ambíguas, ~50 bits, vale 24 h): link medup-eight.vercel.app/c/XXXXXXXXXX
create or replace function public.medup_short_code(n int default 10)
returns text language plpgsql volatile set search_path = public, extensions, pg_temp as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(n); r text := ''; i int;
begin
  for i in 0..n - 1 loop r := r || substr(a, (get_byte(b, i) % 31) + 1, 1); end loop;
  return r;
end $$;

create or replace function public.medup_invite(p_key uuid, p_role text default 'medico', p_queue uuid default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare ws uuid; tok text; n int;
begin
  select id into ws from medup_workspaces where key = p_key;
  if ws is null then raise exception 'ambiente não encontrado'; end if;
  if p_role not in ('medico','gestao') then raise exception 'papel inválido'; end if;
  select count(*) into n from medup_invites where workspace_id = ws and created_at > now() - interval '1 hour';
  if n >= 30 then raise exception 'muitos convites nesta hora, tente mais tarde'; end if;
  tok := medup_short_code(10);
  insert into medup_invites (workspace_id, token_hash, role, queue_id, expires_at)
  values (ws, medup_hash(tok), p_role, p_queue, now() + interval '24 hours');
  return jsonb_build_object('token', tok, 'ws', ws, 'expires_in', 86400);
end $$;
grant execute on function public.medup_invite(uuid, text, uuid) to anon, authenticated;
