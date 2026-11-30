<?php
declare(strict_types=1);
require __DIR__ . '/../app/lib.php';
require __DIR__ . '/../app/view.php';
secure_headers();

if (($_GET['e'] ?? '') === '404') {
  http_response_code(404);
  page_head('Stránka nenalezena | WebifyCz', 'Stránka nenalezena.', '', false); ?>
<body><header class="top"><?= brand() ?></header>
<main class="legal"><h1>Tuhle stránku tu nemám.</h1><p>Odkaz je starý, nebo v něm je překlep. Na úvodu najdete realizace i kontakt.</p><p><a class="btn" href="/">Na úvodní stránku</a></p></main>
<?php page_foot(); exit; }

const SERVICES = ['Tvorba webových stránek', 'Tvorba e-shopů', 'SEO optimalizace', 'Redesign webových stránek', 'Správa a údržba webu', 'Správa sociálních sítí a online reklama'];
$err = ['inq' => '', 'rev' => '']; $old = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $kind = ($_POST['a'] ?? '') === 'rev' ? 'rev' : 'inq';
  $old = $_POST;
  $str = fn(string $k, int $max) => mb_substr(trim((string)($_POST[$k] ?? '')), 0, $max);
  if (($_POST['web'] ?? '') !== '') { header('Location: /?ok=' . $kind . '#' . ($kind === 'rev' ? 'recenze' : 'kontakt')); exit; } // past na boty: tváříme se, že vše prošlo
  if (!form_token_ok((string)($_POST['t'] ?? ''))) $err[$kind] = 'Formulář vypršel. Načtěte stránku znovu a zkuste to ještě jednou.';
  elseif (throttled($kind, 5, 3600)) $err[$kind] = 'Odesláno příliš mnoho zpráv. Zkuste to prosím za hodinu.';
  elseif ($kind === 'inq') {
    $name = $str('name', 120); $mail = $str('email', 200); $tel = $str('phone', 40); $msg = $str('msg', 4000);
    $svc = array_values(array_intersect(SERVICES, (array)($_POST['service'] ?? [])));
    if (mb_strlen($name) < 2) $err[$kind] = 'Napište své jméno (alespoň 2 znaky).';
    elseif (!filter_var($mail, FILTER_VALIDATE_EMAIL)) $err[$kind] = 'E-mail zadejte ve tvaru jmeno@domena.cz.';
    elseif ($tel !== '' && !preg_match('/^[+\d][\d\s()+-]{6,}$/', $tel)) $err[$kind] = 'Telefon zadejte třeba jako +420 123 456 789, nebo pole nechte prázdné.';
    elseif (mb_strlen($msg) < 10) $err[$kind] = 'Zpráva má mít alespoň 10 znaků.';
    else {
      hit($kind);
      db()->prepare('INSERT INTO inquiries(name,email,phone,services,message) VALUES(?,?,?,?,?)')->execute([$name, $mail, $tel, implode(', ', $svc), $msg]);
      send_mail('Nová poptávka z webu: ' . $name, "Jméno: $name\nE-mail: $mail\nTelefon: $tel\nZájem o: " . implode(', ', $svc) . "\n\n$msg", $mail);
      header('Location: /?ok=inq#kontakt'); exit;
    }
  } else {
    $au = $str('author', 80); $body = $str('body', 1500); $rt = (int)($_POST['rating'] ?? 0);
    if (mb_strlen($au) < 2 || mb_strlen($body) < 10 || $rt < 1 || $rt > 5 || empty($_POST['consent'])) $err[$kind] = 'Vyplňte hodnocení, jméno, text recenze (alespoň 10 znaků) a potvrďte souhlas se zveřejněním.';
    else {
      hit($kind);
      db()->prepare('INSERT INTO reviews(author,rating,body) VALUES(?,?,?)')->execute([$au, $rt, $body]);
      header('Location: /?ok=rev#recenze'); exit;
    }
  }
}
$ok = $_GET['ok'] ?? '';
$projects = db()->query('SELECT * FROM projects WHERE visible=1 ORDER BY sort, id')->fetchAll();
$reviews = db()->query('SELECT author,rating,body FROM reviews WHERE approved=1 ORDER BY created_at DESC LIMIT 12')->fetchAll();
$tok = form_token();
$o = fn(string $k) => h($old[$k] ?? '');

page_head('Tvorba webů na míru, SEO a správa sítí pro malé firmy | WebifyCz', 'Tvorba a redesign webů, e-shopy na míru a SEO pro malé firmy a živnostníky. Rychlý web bez zbytečností. Nezávazná poptávka.', ''); ?>
<body>
<a class="skip" href="#obsah">Přeskočit na obsah</a>
<header class="top">
  <?= brand() ?>
  <button class="burger" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" class="nav" aria-label="Hlavní navigace">
    <a href="#sluzby">Služby</a><a href="#realizace">Realizace</a><a href="#spoluprace">Spolupráce</a><a href="#recenze">Reference</a><a href="#faq">Otázky</a>
    <a class="btn" href="#kontakt">Poptávka</a>
  </nav>
</header>
<main id="obsah">
  <section class="hero">
    <div class="wrap hero-in">
      <div>
        <h1>Web, ze kterého se zákazník ozve.</h1>
        <p class="lead">Dělám weby a e-shopy pro malé firmy a živnostníky. Rychlé, přehledné a stejně dobré na mobilu jako na počítači.</p>
        <p class="acts"><a class="btn" href="#kontakt">Poslat poptávku</a><a class="btn alt" href="#realizace"><span>Prohlédnout realizace</span></a></p>
      </div>
      <?php if ($projects): ?><div class="stack" aria-hidden="true"><?= shot($projects[0]) ?><?= isset($projects[1]) ? shot($projects[1]) : '' ?></div><?php endif; ?>
    </div>
  </section>

  <section id="sluzby" class="sec">
    <div class="wrap">
      <div class="intro"><h2>Co pro vás udělám</h2><p>Web nemá jen hezky vypadat. Má jasně říct, co děláte, a usnadnit zákazníkovi, aby se ozval nebo nakoupil.</p></div>
      <ul class="srv">
        <li><h3>Tvorba webových stránek</h3><div><p class="what">Moderní, rychlé a responzivní weby pro firmy a podnikatele.</p><p>Návštěvník se rychle zorientuje a snadno vás kontaktuje, ať web otevře kdekoli.</p><a class="tl" href="#kontakt" data-svc="Tvorba webových stránek">Poptat tvorbu webu</a></div></li>
        <li><h3>Tvorba e-shopů</h3><div><p class="what">Přehledné internetové obchody připravené k prodeji.</p><p>Zákazník snadno najde produkt a dokončí objednávku. Vy dostanete obchod, který můžete rovnou provozovat.</p><a class="tl" href="#kontakt" data-svc="Tvorba e-shopů">Poptat e-shop</a></div></li>
        <li><h3>SEO a viditelnost</h3><div><p class="what">Optimalizace webu pro vyhledávače, aby vás na Googlu a Seznamu našli.</p><p>Čistá struktura a správná klíčová slova pomáhají, aby vás našli lidé, kteří právě hledají vaše služby.</p><a class="tl" href="#kontakt" data-svc="SEO optimalizace">Poptat SEO</a></div></li>
      </ul>
      <p class="more"><strong>Dále:</strong> <a href="#kontakt" data-svc="Redesign webových stránek">redesign webu</a>, <a href="#kontakt" data-svc="Správa a údržba webu">správa a údržba</a>, <a href="#kontakt" data-svc="Správa sociálních sítí a online reklama">sociální sítě</a> a <a href="#kontakt" data-svc="Správa sociálních sítí a online reklama">online reklama</a>.</p>
    </div>
  </section>

  <section id="realizace" class="sec tint">
    <div class="wrap">
      <div class="intro"><h2>Realizace</h2><p>Firemní weby a e-shopy pro malé firmy. Každý náhled vede na živý web.</p></div>
      <?php foreach ($projects as $p): ?>
      <article class="proj">
        <?= shot($p) ?>
        <div class="txt"><p class="cat"><?= h($p['category']) ?></p><h3><?= h($p['title']) ?></h3><p class="sum"><?= h($p['summary']) ?></p><a class="tl" href="<?= h($p['url']) ?>" target="_blank" rel="noopener">Otevřít web ↗</a></div>
      </article>
      <?php endforeach; ?>
    </div>
  </section>

  <section id="spoluprace" class="sec band">
    <div class="wrap">
      <div class="intro"><h2>Jak spolupráce probíhá</h2><p>Čtyři kroky od prvního e-mailu po spuštěný web.</p></div>
      <ol class="steps">
        <li><h3>Poptávka</h3><p>Napíšete, co potřebujete.</p></li>
        <li><h3>Návrh</h3><p>Navrhnu řešení a cenu.</p></li>
        <li><h3>Realizace</h3><p>Web vytvořím a otestuji.</p></li>
        <li><h3>Spuštění</h3><p>Zveřejním ho a podle potřeby se o něj postarám dál.</p></li>
      </ol>
    </div>
  </section>

  <section id="recenze" class="sec">
    <div class="wrap">
      <div class="intro"><h2>Hodnocení zákazníků</h2><p>Zveřejňuji jen recenze se souhlasem autorů. Spokojený zákazník? Pomůže dalším firmám při výběru.</p></div>
      <p class="acts"><a class="btn alt" href="https://g.page/r/CSyCGl0vbH-dEAE/review" target="_blank" rel="noopener"><span>Napsat recenzi na Googlu ↗</span></a></p>
      <?php if ($reviews): ?><ul class="rev">
        <?php foreach ($reviews as $r): ?><li><span class="stars" role="img" aria-label="<?= (int)$r['rating'] ?> z 5 hvězdiček"><?= str_repeat('★', (int)$r['rating']) . str_repeat('☆', 5 - (int)$r['rating']) ?></span><blockquote><?= h($r['body']) ?></blockquote><cite><?= h($r['author']) ?></cite></li><?php endforeach; ?>
      </ul><?php else: ?><p class="empty">Zatím tu žádné recenze nejsou. Můžete být první.</p><?php endif; ?>
      <details class="dd"<?= $ok === 'rev' || $err['rev'] ? ' open' : '' ?>>
        <summary>Napsat recenzi přímo na webu</summary>
        <form method="post" action="/#recenze" novalidate>
          <input type="hidden" name="a" value="rev"><input type="hidden" name="t" value="<?= h($tok) ?>">
          <p class="hp" aria-hidden="true"><label>Nevyplňovat <input name="web" tabindex="-1" autocomplete="off"></label></p>
          <fieldset class="chips"><legend>Hodnocení</legend>
            <?php for ($i = 1; $i <= 5; $i++): ?><label class="chip"><input type="radio" name="rating" value="<?= $i ?>"<?= (int)($old['rating'] ?? 0) === $i ? ' checked' : '' ?>><span><?= $i ?> ★</span></label><?php endfor; ?>
          </fieldset>
          <div class="f w"><label for="ra">Jméno nebo přezdívka</label><input id="ra" name="author" maxlength="80" autocomplete="name" value="<?= $o('author') ?>"></div>
          <div class="f w"><label for="rb">Recenze</label><textarea id="rb" name="body" rows="4" maxlength="1500"><?= $o('body') ?></textarea></div>
          <label class="agree"><input type="checkbox" name="consent" value="1"><span>Souhlasím se zveřejněním recenze na tomto webu pod uvedeným jménem. Souhlas mohu kdykoli odvolat e-mailem.</span></label>
          <button class="btn" type="submit">Odeslat recenzi</button>
          <?php if ($err['rev']): ?><p class="msg bad" role="alert"><?= h($err['rev']) ?></p><?php elseif ($ok === 'rev'): ?><p class="msg" role="status">Díky! Recenze se na webu objeví po schválení.</p><?php endif; ?>
        </form>
      </details>
    </div>
  </section>

  <section id="faq" class="sec tint">
    <div class="wrap">
      <div class="intro"><h2>Časté otázky</h2></div>
      <div class="faq">
        <?php foreach ([
          ['Kolik stojí vytvoření webu?', 'Cena závisí na rozsahu. Jednoduchá prezentační stránka je jiná práce než rozsáhlý e-shop s administrací. Po krátké nezávazné poptávce navrhnu konkrétní řešení i cenu.'],
          ['Jak dlouho trvá realizace?', 'Záleží na rozsahu webu a na tom, jak rychle dodáte podklady: texty, fotografie a logo. Konkrétní termín domluvíme hned na začátku.'],
          ['Je web optimalizovaný pro mobily?', 'Ano. Každý web navrhuji responzivně, aby byl přehledný a rychlý na mobilu, tabletu i počítači.'],
          ['Zajišťujete také SEO?', 'Ano. Technické i obsahové SEO, klíčová slova a struktura webu. Nabízím ho jako součást nového webu i samostatně.'],
          ['Je možné web později upravovat?', 'Ano. Web můžu kdykoli upravit nebo rozšířit, ať jde o drobné změny, nový obsah, nebo celý redesign.'],
          ['Nabízíte následnou správu webu?', 'Ano. Pravidelné aktualizace, drobné úpravy a technická podpora.'],
        ] as [$q, $a]): ?><details><summary><?= h($q) ?></summary><div class="ans"><p><?= h($a) ?></p></div></details><?php endforeach; ?>
      </div>
    </div>
  </section>

  <section id="kontakt" class="sec contact">
    <div class="wrap cgrid">
      <div>
        <h2>Pojďme udělat váš nový web.</h2>
        <p class="lead">Napište pár vvět o tom, co potřebujete. Ozvu se a společně najdeme vhodné řešení.</p>
        <ul class="det">
          <li><a href="mailto:david.mraz@webifycz.eu">david.mraz@webifycz.eu</a></li>
          <li class="who">WebifyCz, provozovatel David Mráz, IČO 29893810</li>
          <li><a href="https://www.instagram.com/webifycz.eu/" target="_blank" rel="noopener">Instagram ↗</a> &nbsp; <a href="https://www.tiktok.com/@webifycz.eu" target="_blank" rel="noopener">TikTok ↗</a></li>
        </ul>
      </div>
      <form class="panel" method="post" action="/#kontakt" novalidate>
        <input type="hidden" name="a" value="inq"><input type="hidden" name="t" value="<?= h($tok) ?>">
        <p class="hp" aria-hidden="true"><label>Nevyplňovat <input name="web" tabindex="-1" autocomplete="off"></label></p>
        <fieldset class="chips"><legend>Co vás zajímá?</legend>
          <?php foreach (['Tvorba webových stránek' => 'Tvorba webu', 'Tvorba e-shopů' => 'E-shop', 'SEO optimalizace' => 'SEO', 'Redesign webových stránek' => 'Redesign', 'Správa a údržba webu' => 'Správa webu', 'Správa sociálních sítí a online reklama' => 'Sítě a reklama'] as $v => $l): ?>
          <label class="chip"><input type="checkbox" name="service[]" value="<?= h($v) ?>"<?= in_array($v, (array)($old['service'] ?? []), true) ? ' checked' : '' ?>><span><?= h($l) ?></span></label>
          <?php endforeach; ?>
        </fieldset>
        <div class="f"><label for="n">Jméno</label><input id="n" name="name" autocomplete="name" required minlength="2" value="<?= $o('name') ?>"></div>
        <div class="f"><label for="e">E-mail</label><input id="e" name="email" type="email" autocomplete="email" required value="<?= $o('email') ?>"></div>
        <div class="f w"><label for="p">Telefon (nepovinné)</label><input id="p" name="phone" type="tel" autocomplete="tel" value="<?= $o('phone') ?>"></div>
        <div class="f w"><label for="m">Co potřebujete?</label><textarea id="m" name="msg" rows="5" required minlength="10"><?= $o('msg') ?></textarea></div>
        <button class="btn" type="submit">Odeslat poptávku</button>
        <p class="note">Odesláním nic neobjednáváte. Údaje použiju jen k odpovědi. <a href="/pravni.php?p=ochrana">Ochrana osobních údajů</a>.</p>
        <?php if ($err['inq']): ?><p class="msg bad" role="alert"><?= h($err['inq']) ?></p><?php elseif ($ok === 'inq'): ?><p class="msg" role="status">Díky, poptávka je odeslaná. Ozvu se vám co nejdřív.</p><?php endif; ?>
      </form>
    </div>
  </section>
</main>
<?php page_foot();
