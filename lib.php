<?php
declare(strict_types=1);
$CFG = require __DIR__ . '/../config.php';
function cfg(string $k): string { global $CFG; return (string)$CFG[$k]; }
function h(mixed $s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function https(): bool { return (($_SERVER['HTTPS'] ?? '') && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }

function secure_headers(bool $admin = false): void {
  header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  header('X-Content-Type-Options: nosniff');
  header('Referrer-Policy: strict-origin-when-cross-origin');
  header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
  if (https()) header('Strict-Transport-Security: max-age=31536000');
  if ($admin) { header('Cache-Control: no-store'); header('X-Robots-Tag: noindex, nofollow'); }
}

function db(): PDO {
  static $pdo;
  if ($pdo) return $pdo;
  $pdo = new PDO('sqlite:' . __DIR__ . '/data/web.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $pdo->exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS inquiries(id INTEGER PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT, email TEXT, phone TEXT, services TEXT, message TEXT, status TEXT DEFAULT 'new');
  CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP, author TEXT, rating INTEGER, body TEXT, approved INTEGER DEFAULT 0, source TEXT DEFAULT 'web');
  CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, sort INTEGER DEFAULT 0, title TEXT, category TEXT, summary TEXT, url TEXT, image TEXT DEFAULT '', visible INTEGER DEFAULT 1);
  CREATE TABLE IF NOT EXISTS attempts(kind TEXT, who TEXT, ts INTEGER);");
  if (!(int)$pdo->query('SELECT COUNT(*) FROM projects')->fetchColumn()) {
    $st = $pdo->prepare('INSERT INTO projects(sort,title,category,summary,url) VALUES(?,?,?,?,?)');
    foreach ([
      ['Krok ven', 'E-shop', 'Firemní web propojený s e-shopem na platformě Shoptet a vlastní administrací.', 'https://krok-ven.cz/'],
      ['Štěpánek autoservis', 'Firemní web', 'Karosářství, autoservis a pneuservis s galerií zakázek před a po a poptávkovým formulářem.', 'https://karosarstvistepanekpneuservis.cz/'],
      ['MeLoan Credit', 'Firemní web', 'Web finanční společnosti s vlastní administrací.', 'https://www.meloancredit.cz/'],
      ['VextroBau', 'Firemní web', 'Web servisní firmy ve třech jazycích: čeština, němčina a angličtina.', 'https://vextrobau.cz/'],
      ['Fotbalové vybavení', 'E-shop', 'E-shop s fotbalovým vybavením, produktovým katalogem a online objednávkami.', 'https://www.fotbalovey.shop/'],
      ['AH terapie', 'Firemní web', 'Prezentační web terapeutických služeb s přehledem služeb a kontaktem.', 'https://www.ahterapie.cz/'],
    ] as $i => $p) $st->execute([$i, ...$p]);
  }
  if (random_int(1, 40) === 1) { // úklid: poptávky 12 měsíců, pokusy 1 den
    $pdo->exec("DELETE FROM inquiries WHERE created_at < datetime('now','-12 months')");
    $pdo->exec('DELETE FROM attempts WHERE ts < ' . (time() - 86400));
  }
  return $pdo;
}

function who(): string { return hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', cfg('secret')); }
/** true = limit překročen */
function throttled(string $kind, int $max, int $window): bool {
  $st = db()->prepare('SELECT COUNT(*) FROM attempts WHERE kind=? AND who=? AND ts>?');
  $st->execute([$kind, who(), time() - $window]);
  return (int)$st->fetchColumn() >= $max;
}
function hit(string $kind): void { db()->prepare('INSERT INTO attempts VALUES(?,?,?)')->execute([$kind, who(), time()]); }

// Podepsaný časový token pro veřejné formuláře (bez cookies): brání okamžitému odeslání botem.
function form_token(): string { $t = (string)time(); return $t . '.' . hash_hmac('sha256', $t, cfg('secret')); }
function form_token_ok(string $tok): bool {
  [$t, $sig] = array_pad(explode('.', $tok, 2), 2, '');
  if (!ctype_digit($t) || !hash_equals(hash_hmac('sha256', $t, cfg('secret')), $sig)) return false;
  $age = time() - (int)$t;
  return $age >= 4 && $age <= 7200;
}

function admin_session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  ini_set('session.use_strict_mode', '1');
  session_name('wadm');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => https(), 'httponly' => true, 'samesite' => 'Strict']);
  session_start();
  if (isset($_SESSION['ok']) && (time() - ($_SESSION['seen'] ?? 0) > 7200)) { $_SESSION = []; session_regenerate_id(true); }
  if (isset($_SESSION['ok'])) $_SESSION['seen'] = time();
}
function csrf(): string { $_SESSION['csrf'] ??= bin2hex(random_bytes(32)); return '<input type="hidden" name="csrf" value="' . h($_SESSION['csrf']) . '">'; }
function csrf_ok(): bool { return isset($_SESSION['csrf'], $_POST['csrf']) && hash_equals($_SESSION['csrf'], (string)$_POST['csrf']); }

function send_mail(string $subject, string $body, string $replyTo): void {
  $clean = fn(string $s) => str_replace(["\r", "\n"], ' ', $s);
  $host = parse_url(cfg('site_url'), PHP_URL_HOST);
  $hdr = ['From: WebifyCz <noreply@' . $host . '>', 'Reply-To: ' . $clean($replyTo), 'Content-Type: text/plain; charset=UTF-8', 'MIME-Version: 1.0'];
  @mail(cfg('admin_mail'), '=?UTF-8?B?' . base64_encode($clean($subject)) . '?=', $body, implode("\r\n", $hdr));
}
