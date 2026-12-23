-- Удаление аккаунта из приложения (требование App Store, правило 5.1.1(v)).
-- Пользователь удаляет только себя: строка в auth.users исчезает, а профиль и прогресс
-- уходят следом по on delete cascade.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
