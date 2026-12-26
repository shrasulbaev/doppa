-- Совместимо с существующими профилями. Не удаляем и не пересоздаём строки.
alter table public.levels drop constraint if exists levels_kind_check;
alter table public.levels add constraint levels_kind_check check (kind in ('words', 'phrases', 'sentences'));

alter table public.profiles
  add column revision bigint not null default 1,
  add column checkpoints jsonb not null default '{}',
  add column practice jsonb not null default '{}';

-- Старые версии клиента могут менять профиль без номера ревизии.
create function public.bump_progress_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
create trigger bump_progress_revision before update on public.profiles
for each row execute function public.bump_progress_revision();

-- Единый согласованный снимок. Запросы исполняются от роли пользователя с RLS.
create function public.read_progress(account_id uuid, device text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  snapshot jsonb;
begin
  if auth.uid() is null or account_id is distinct from auth.uid() then
    raise exception 'Wrong account' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'version', p.revision, 'through', coalesce((p.checkpoints ->> device)::bigint, 0),
    'progress', jsonb_build_object(
      'name', p.name, 'avatar', p.avatar, 'xp', p.xp, 'streak', p.streak, 'lastActiveOn', p.last_active_on,
      'hearts', coalesce((p.practice->>'hearts')::int, 5),
      'heartsUpdatedAt', coalesce((p.practice->>'heartsUpdatedAt')::bigint, (extract(epoch from now()) * 1000)::bigint),
      'day', p.practice->'day', 'mistakes', coalesce(p.practice->'mistakes', '{}'),
      'levels', coalesce(p.practice->'writing', '{}') || coalesce((
        select jsonb_object_agg(l.level_id, jsonb_build_object('stars', l.stars, 'completedAt', l.completed_at))
        from public.level_progress l where l.user_id = account_id), '{}'),
      'stories', coalesce((select jsonb_object_agg(s.story_id, jsonb_build_object('completedAt', s.completed_at))
        from public.story_progress s where s.user_id = account_id), '{}')
    )
  ) into snapshot from public.profiles p where p.id = account_id;
  return coalesce(snapshot, '{"version":0,"through":0,"progress":null}'::jsonb);
end;
$$;

-- Один вызов = одна транзакция. 0 значит, что другое устройство уже изменило данные.
-- Счётчик устройства позволяет восстановиться, если запись прошла, но ответ потерялся.
create function public.save_progress(account_id uuid, device text, seq bigint, expected bigint, payload jsonb)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  next_rev bigint;
  extra jsonb;
begin
  if auth.uid() is null or account_id is distinct from auth.uid() then
    raise exception 'Wrong account' using errcode = '42501';
  end if;
  if coalesce(length(device), 0) not between 1 and 96 or coalesce(seq, 0) < 1
    or jsonb_typeof(payload->'levels') is distinct from 'object'
    or jsonb_typeof(payload->'stories') is distinct from 'object'
    or (payload->>'hearts')::int not between 0 and 5 then
    raise exception 'Invalid progress';
  end if;
  extra := jsonb_build_object(
    'hearts', payload->'hearts', 'heartsUpdatedAt', payload->'heartsUpdatedAt',
    'day', payload->'day', 'mistakes', coalesce(payload->'mistakes', '{}'),
    'writing', coalesce((select jsonb_object_agg(key, value) from jsonb_each(payload->'levels')
                         where key like 'w-%'), '{}')
  );
  if expected = 0 then
    insert into public.profiles (id, name, avatar, xp, streak, last_active_on, practice, checkpoints)
      values (account_id, payload->>'name', payload->>'avatar', (payload->>'xp')::int,
        (payload->>'streak')::int, (payload->>'lastActiveOn')::date, extra, jsonb_build_object(device, seq))
      on conflict (id) do nothing returning revision into next_rev;
  else
    update public.profiles set
      name = payload->>'name', avatar = payload->>'avatar', xp = (payload->>'xp')::int,
      streak = (payload->>'streak')::int, last_active_on = (payload->>'lastActiveOn')::date,
      practice = extra, checkpoints = checkpoints || jsonb_build_object(device, seq), updated_at = now()
    where id = account_id and revision = expected and coalesce((checkpoints->>device)::bigint, 0) < seq
    returning revision into next_rev;
  end if;
  if next_rev is null then return 0; end if;

  insert into public.level_progress as previous (user_id, level_id, stars, completed_at)
    select account_id, key, (value->>'stars')::int, (value->>'completedAt')::timestamptz
    from jsonb_each(payload->'levels') where key not like 'w-%'
    on conflict (user_id, level_id) do update set
      stars = greatest(previous.stars, excluded.stars),
      completed_at = greatest(previous.completed_at, excluded.completed_at)
    where previous.stars < excluded.stars or previous.completed_at < excluded.completed_at;

  insert into public.story_progress (user_id, story_id, completed_at)
    select account_id, key, (value->>'completedAt')::timestamptz from jsonb_each(payload->'stories')
    on conflict (user_id, story_id) do nothing;
  return next_rev;
end;
$$;

revoke all on function public.read_progress(uuid, text) from public, anon;
revoke all on function public.save_progress(uuid, text, bigint, bigint, jsonb) from public, anon;
grant execute on function public.read_progress(uuid, text) to authenticated;
grant execute on function public.save_progress(uuid, text, bigint, bigint, jsonb) to authenticated;
