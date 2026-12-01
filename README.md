# MainWeb
## Databáze a ochrana údajů
- Databáze: Supabase (projekt `webifycz`, region EU Frankfurt). Schéma je v `supabase/schema.sql`.
- Tabulky: `inquiries` (poptávky), `reviews` (recenze ke schválení), `consent_logs` (záznamy o souhlasu). Veřejný klíč smí jen vkládat data a číst schválené recenze.
- Recenzi zveřejníte v Supabase: Table Editor → `reviews` → u řádku nastavte `approved` na `true`.
- Staré záznamy maže plánovaná úloha `purge-old-data` (poptávky po 12 měsících, záznamy o souhlasu po 24).
- Před spuštěním doplňte adresu místa podnikání v `ochrana-osobnich-udaju.html` (žlutě označené místo).

## Administrace (`/admin.html`)
- Stránka s přihlášením (Supabase Auth) pro správu poptávek (změna stavu, odpověď e-mailem, smazání) a recenzí (schválení, skrytí, smazání). Není v sitemap a má `noindex`.
- Zprovoznění: 1) Supabase → Authentication → Users → Add user (e-mail + heslo). 2) Authentication → Sign In / Providers → Email → vypnout „Allow new users to sign up“. 3) Spustit v SQL Editoru `supabase/admin.sql` (e-mail správce je v něm nastavený na david.mraz@webifycz.eu).

## Náhledy realizací (`img/projekty/`)
Náhledy jsou soubory přímo na tomto webu, takže se zobrazují bez souhlasu s cookies. Pro každý projekt jsou dvě velikosti: `<název>.jpg` (1600×1000) a `<název>-sm.jpg` (800×500). Názvy: `krok-ven`, `stepanek-autoservis`, `meloan-credit`, `vextrobau`, `ah-terapie`.
Nový snímek: ořízněte na poměr 16:10, uložte jako JPG (do cca 200 kB) a přidejte položku do `<ul class="gallery">` v `index.html`.
