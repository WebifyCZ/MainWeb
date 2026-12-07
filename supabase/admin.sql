-- Administrace webu: přístup pro vybrané správce (e-maily jsou uvedeny níže v seznamu).
-- Spusťte v Supabase: SQL Editor -> New query -> vložit -> Run. Skript jde pouštět opakovaně.
-- 1) V Authentication -> Users vytvořte každého správce (při vytvoření zaškrtněte "Auto Confirm User", jinak se nepřihlásí).
-- 2) Authentication -> Sign In / Providers -> Email: vypněte "Allow new users to sign up" (jinak by se mohl registrovat kdokoli).
-- 3) Nového správce přidáte tak, že jeho e-mail doplníte do seznamu u KAŽDÉHO pravidla níže a skript spustíte znovu.

revoke all on public.inquiries, public.reviews from authenticated;
grant select, update, delete on public.inquiries to authenticated;
grant select, update, delete on public.reviews to authenticated;

drop policy if exists "admin reads inquiries" on public.inquiries;
create policy "admin reads inquiries" on public.inquiries
  for select to authenticated using ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'));

drop policy if exists "admin updates inquiries" on public.inquiries;
create policy "admin updates inquiries" on public.inquiries
  for update to authenticated
  using ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'))
  with check ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'));

drop policy if exists "admin deletes inquiries" on public.inquiries;
create policy "admin deletes inquiries" on public.inquiries
  for delete to authenticated using ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'));

drop policy if exists "admin reads all reviews" on public.reviews;
create policy "admin reads all reviews" on public.reviews
  for select to authenticated using ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'));

drop policy if exists "admin updates reviews" on public.reviews;
create policy "admin updates reviews" on public.reviews
  for update to authenticated
  using ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'))
  with check ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'));

drop policy if exists "admin deletes reviews" on public.reviews;
create policy "admin deletes reviews" on public.reviews
  for delete to authenticated using ((auth.jwt() ->> 'email') in ('davidmraz@webifycz.eu', 'david.mraz@webifycz.eu', 'lukas.simunek@webifycz.eu'));

