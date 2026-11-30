<?php
// Nastavení. Tento soubor leží mimo veřejnou složku (public/).
return [
  'site_url'   => 'https://webifycz.eu',
  'admin_mail' => 'david.mraz@webifycz.eu',   // přihlašovací e-mail i příjemce poptávek
  // Heslo vygenerujete příkazem:  php -r "echo password_hash('VASE-HESLO', PASSWORD_DEFAULT);"
  'admin_hash' => '',
  // Libovolný dlouhý náhodný řetězec (např. výstup `php -r "echo bin2hex(random_bytes(32));"`)
  'secret'     => 'ZMENTE-MA-NA-DLOUHY-NAHODNY-RETEZEC',
];
