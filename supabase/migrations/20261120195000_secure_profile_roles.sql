drop policy if exists "profiles update own row" on public.profiles;
drop policy if exists "profiles update own details" on public.profiles;
drop policy if exists "admins manage profiles" on public.profiles;

create policy "profiles update own details"
on public.profiles
for update
using (id = auth.uid())
with check (id = auth.uid() and role = 'customer');

create policy "admins manage profiles"
on public.profiles
for all
using (public.is_admin())
with check (public.is_admin());
