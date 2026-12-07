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

## Jazyky (CS / EN / DE)

- Čeština je přímo v `index.html`, překlady EN a DE jsou v `i18n.js`.
- Každý přeložitelný prvek má `data-i18n="klic"` (text), `data-i18n-html="klic"` (text s odkazem) nebo `data-i18n-attr="atribut:klic"`.
- Nový text: přidej klíč do `en` i `de` v `i18n.js` a `data-i18n` do HTML. Hlášky ve `script.js` mají klíče `js.*` (včetně češtiny).
- Zvolený jazyk se pamatuje v `localStorage` (`lang`), jde i odkazem: `?lang=en`, `?lang=de`.
- Právní stránky (`cookies.html`, `ochrana-osobnich-udaju.html`) zůstávají jen česky.

## Vzhled (tmavý)

- Tmavý režim je výchozí, světlý jde přepnout tlačítkem v hlavičce.
- Hero: okna realizací se dají chytit a hodit (`script.js`, funkce `heroWindows`), před kurzorem uhýbají. Při `prefers-reduced-motion` je pohyb vypnutý.
- Běžící pás s názvy projektů je v `index.html` (`.marquee`), při najetí myší se zastaví.
- Karty služeb mají světlo pod kurzorem, e-mail v kontaktu jde zkopírovat jedním klikem.
