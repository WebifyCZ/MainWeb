-- Administrace webu: přístup pro jediného přihlášeného správce.
-- Spusťte v Supabase: SQL Editor -> New query -> vložit -> Run.
-- 1) V Authentication -> Users vytvořte uživatele s e-mailem david.mraz@webifycz.eu (stejný e-mail je níže v pravidlech).
-- 2) Authentication -> Sign In / Providers -> Email: vypněte "Allow new users to sign up" (jinak by se mohl registrovat kdokoli).

revoke all on public.inquiries, public.reviews from authenticated;
grant select, update, delete on public.inquiries to authenticated;
grant select, update, delete on public.reviews to authenticated;

create policy "admin reads inquiries" on public.inquiries
  for select to authenticated using ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu');
create policy "admin updates inquiries" on public.inquiries
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu')
  with check ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu');
create policy "admin deletes inquiries" on public.inquiries
  for delete to authenticated using ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu');

create policy "admin reads all reviews" on public.reviews
  for select to authenticated using ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu');
create policy "admin updates reviews" on public.reviews
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu')
  with check ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu');
create policy "admin deletes reviews" on public.reviews
  for delete to authenticated using ((auth.jwt() ->> 'email') = 'david.mraz@webifycz.eu');
