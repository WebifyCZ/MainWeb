# MainWeb
## Databáze a ochrana údajů
- Databáze: Supabase (projekt `webifycz`, region EU Frankfurt). Schéma je v `supabase/schema.sql`.
- Tabulky: `inquiries` (poptávky), `reviews` (recenze ke schválení), `consent_logs` (záznamy o souhlasu). Veřejný klíč smí jen vkládat data a číst schválené recenze.
- Recenzi zveřejníte v Supabase: Table Editor → `reviews` → u řádku nastavte `approved` na `true`.
- Staré záznamy maže plánovaná úloha `purge-old-data` (poptávky po 12 měsících, záznamy o souhlasu po 24).
- Před spuštěním doplňte adresu místa podnikání v `ochrana-osobnich-udaju.html` (žlutě označené místo).
