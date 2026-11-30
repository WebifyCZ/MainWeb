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
Náhledy jsou soubory přímo na tomto webu, takže se zobrazují bez souhlasu s cookies. Název souboru odpovídá projektu: `krok-ven.jpg`, `stepanek-autoservis.jpg`, `meloan-credit.jpg`, `vextrobau.jpg`, `fotbalove-vybaveni.jpg`, `ah-terapie.jpg` (doporučeno 1440×900, JPG).
Pokud soubor chybí, zobrazí se místo něj názvová karta projektu.
Snímky lze vytvořit příkazem `node tools/snimky.mjs` (viz komentář na začátku souboru) nebo nahrát vlastní.
