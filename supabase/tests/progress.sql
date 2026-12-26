-- Проверка на локальной БД с миграциями, контентом и хотя бы одним тестовым пользователем.
-- Запуск от администратора. Каждая запись откатывается в конце теста.
begin;
select set_config('request.jwt.claim.sub', (select id::text from auth.users limit 1), true);
set local role authenticated;
do $$
declare
  uid uuid := auth.uid();
  snapshot jsonb := public.read_progress(uid, 'test-device');
  v bigint := (snapshot->>'version')::bigint;
  p jsonb := '{"name":"Тест","avatar":"alim","xp":45,"streak":2,"hearts":3,"heartsUpdatedAt":1000000,
    "day":{"date":"2026-12-26","goal":true,"earned":45,"repeats":1},"mistakes":{"k1-2|мән":12},
    "journey":{"days":{"2026-12-26":{"lessons":1,"claimed":["perfect"]}},"owned":["sunset"],"sky":"sunset","medals":["first"]},
    "levels":{"k1-2":{"stars":3,"completedAt":"2026-12-26T10:00:00Z"},
              "w-trace-1":{"stars":2,"completedAt":"2026-12-26T10:00:00Z"}},"stories":{}}';
  result jsonb;
begin
  assert uid is not null;
  if v > 0 and (select practice = '{}'::jsonb from public.profiles where id = uid) then
    assert snapshot#>>'{progress,heartsUpdatedAt}' = '0';
  end if;
  assert (select count(*) from public.levels) >= 129;
  assert public.save_progress(uid, 'test-device', 1, v, p) = v+1;
  assert public.save_progress(uid, 'another-device', 1, v, p) = 0;
  assert public.save_progress(uid, 'test-device', 1, v+1, p) = 0;
  result := public.read_progress(uid, 'test-device');
  assert result->>'through' = '1';
  assert result#>>'{progress,levels,k1-2,stars}' = '3';
  assert result#>>'{progress,levels,w-trace-1,stars}' = '2';
  assert result#>>'{progress,hearts}' = '3';
  assert result#>>'{progress,day,earned}' = '45';
  assert result#>'{progress,mistakes}' = p->'mistakes';
  assert result#>'{progress,journey}' = p->'journey';
  begin
    perform public.read_progress(gen_random_uuid(), 'test-device');
    raise exception 'Accepted another account';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_progress(gen_random_uuid(), 'test-device', 2, v+1, p);
    raise exception 'Saved another account';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_progress(uid, 'test-device', 2, v+1, p || '{"xp":99,"levels":{"absent":{"stars":1,"completedAt":"2026-12-26"}}}');
    raise exception 'No foreign-key check';
  exception when foreign_key_violation then null;
  end;
  assert public.read_progress(uid, 'test-device') = result, 'partial update';
  assert public.save_progress(uid, 'test-device', 2, v+1, p - 'journey') = v+2;
  assert public.read_progress(uid, 'test-device')#>'{progress,journey}' = p->'journey', 'old client';
  begin
    perform public.save_progress(uid, 'test-device', 3, v+2, p || '{"xp":-1}');
    raise exception 'negative balance allowed';
  exception when raise_exception then
    assert sqlerrm = 'Invalid progress';
  end;
end;
$$;
rollback;
