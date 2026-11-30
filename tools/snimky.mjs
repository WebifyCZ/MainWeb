// Vytvoří náhledy realizací do img/projekty/ (JPG 1440×900, horní část stránky).
// Použití:
//   npm i -D playwright && npx playwright install chromium
//   node tools/snimky.mjs            (všechny)
//   node tools/snimky.mjs vextrobau  (jen jeden, podle názvu souboru bez .jpg)
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const SITES = {
  "krok-ven": "https://krok-ven.cz/",
  "stepanek-autoservis": "https://karosarstvistepanekpneuservis.cz/",
  "meloan-credit": "https://www.meloancredit.cz/",
  "vextrobau": "https://vextrobau.cz/",
  "fotbalove-vybaveni": "https://www.fotbalovey.shop/",
  "ah-terapie": "https://www.ahterapie.cz/",
};

const only = process.argv.slice(2);
const list = Object.entries(SITES).filter(([slug]) => !only.length || only.includes(slug));
await mkdir("img/projekty", { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "cs-CZ" });

for (const [slug, url] of list) {
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForTimeout(1500); // dobíhající animace a obrázky
    await page.screenshot({ path: `img/projekty/${slug}.jpg`, type: "jpeg", quality: 82 });
    console.log("OK   ", slug);
  } catch (err) {
    console.log("CHYBA", slug, "-", err.message.split("\n")[0]);
  }
}
await browser.close();
console.log("Hotovo. Zkontrolujte, jestli na snímcích nepřekáží cookie lišta, a případně snímek znovu pořiďte.");
