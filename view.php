<?php
function page_head(string $title, string $desc, string $path = '', bool $index = true): void {
  $url = cfg('site_url') . '/' . $path; ?>
<!DOCTYPE html>
<html lang="cs">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h($title) ?></title>
<meta name="description" content="<?= h($desc) ?>">
<meta name="robots" content="<?= $index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow' ?>">
<meta name="theme-color" content="#2457F5">
<link rel="canonical" href="<?= h($url) ?>">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/icon-128.png">
<meta property="og:title" content="<?= h($title) ?>"><meta property="og:description" content="<?= h($desc) ?>">
<meta property="og:type" content="website"><meta property="og:url" content="<?= h($url) ?>"><meta property="og:locale" content="cs_CZ">
<meta property="og:image" content="<?= h(cfg('site_url')) ?>/og-image.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/fonts/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
</head>
<?php }

function brand(string $href = '/'): string {
  return '<a class="brand" href="' . h($href) . '" aria-label="WebifyCz, úvod"><img src="/mark-on-dark.png" alt="" width="36" height="24"><span>webify<b>cz</b></span></a>';
}
function page_foot(): void { ?>
<footer class="foot">
  <p>© <?= date('Y') ?> David Mráz | WebifyCz · IČO 29893810</p>
  <p><a href="/#sluzby">Služby</a><a href="/#realizace">Realizace</a><a href="/#kontakt">Kontakt</a><a href="https://www.instagram.com/webifycz.eu/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@webifycz.eu" target="_blank" rel="noopener">TikTok</a><a href="/pravni.php?p=ochrana">Ochrana údajů</a><a href="/pravni.php?p=cookies">Cookies</a></p>
</footer>
<script src="/script.js" defer></script>
</body></html>
<?php }

/** Náhled projektu: vlastní soubor z uploads/, jinak typografická karta. Nikdy nic z cizích serverů. */
function shot(array $p): string {
  $host = preg_replace('~^www\.~', '', (string)parse_url($p['url'], PHP_URL_HOST));
  $view = $p['image'] !== ''
    ? '<img src="/uploads/' . h($p['image']) . '" width="1200" height="750" alt="Náhled webu ' . h($p['title']) . '" loading="lazy" decoding="async">'
    : '<div class="art c' . ((int)$p['id'] % 6) . '"><b>' . h($p['title']) . '</b><span>' . h($host) . '</span></div>';
  return '<a class="win" href="' . h($p['url']) . '" target="_blank" rel="noopener" aria-label="Otevřít web ' . h($p['title']) . '"><span class="bar"><i></i><i></i><i></i><em>' . h($host) . '</em></span><span class="view">' . $view . '</span></a>';
}
