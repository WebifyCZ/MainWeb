"use strict";

const SUPABASE_URL = "https://ajsqnufpavmggtobypcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_qHjy6EEuIf4Bz3rDHLySdA_Cbe6Mdls";
const POLICY_VERSION = "v1";
const CONSENT_KEY = "webify_consent";
const CONSENT_DAYS = 180;
const WIDGET_SRC = "https://featurable.com/assets/bundle.js";

function db(path, options = {}) {
  return fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...options,
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=minimal", ...(options.headers || {}) },
  });
}

function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}



const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let externalAllowed = false;
let widgetLoaded = false;
const banner = $("#cookie-banner");
const consentDialog = $("#cookie-dialog");


/* ---------- Jazyky (CS / EN / DE) ----------
   Čeština je přímo v HTML, takže se při startu uloží jako výchozí text.
   Překlady EN a DE jsou v i18n.js. */
const LANGS = ["cs", "en", "de"];
const OG_LOCALE = { cs: "cs_CZ", en: "en_US", de: "de_DE" };
let lang = "cs";
const tl = (key, vars) => {
  let str = (TR[lang] && TR[lang][key]) ?? TR.cs[key] ?? key;
  if (vars) for (const k in vars) str = str.replaceAll("{" + k + "}", vars[k]);
  return str;
};
const i18nItems = $$("[data-i18n], [data-i18n-html], [data-i18n-attr]").map((el) => ({
  el,
  text: el.hasAttribute("data-i18n") ? el.textContent : null,
  html: el.hasAttribute("data-i18n-html") ? el.innerHTML : null,
  attrs: (el.dataset.i18nAttr || "").split(";").filter(Boolean).map((p) => {
    const [attr, key] = p.split(":");
    return { attr, key, cs: el.getAttribute(attr) };
  }),
}));
function translateDom() {
  const tr = TR[lang] || {};
  i18nItems.forEach(({ el, text, html, attrs }) => {
    if (text !== null) el.textContent = lang === "cs" ? text : tr[el.dataset.i18n] ?? text;
    if (html !== null) el.innerHTML = lang === "cs" ? html : tr[el.dataset.i18nHtml] ?? html;
    attrs.forEach(({ attr, key, cs }) => {
      const value = lang === "cs" ? cs : tr[key] ?? cs;
      el.setAttribute(attr, value.replaceAll("{name}", el.dataset.name || ""));
    });
  });
}
const langBox = $(".lang");
function setLang(next, persist) {
  if (!LANGS.includes(next)) next = "cs";
  lang = next;
  document.documentElement.lang = lang;
  const og = $('meta[property="og:locale"]');
  if (og) og.setAttribute("content", OG_LOCALE[lang]);
  translateDom();
  langBox.style.setProperty("--i", LANGS.indexOf(lang));
  $$("button[data-lang]", langBox).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  applyTheme(document.documentElement.dataset.theme || "light");
  setNav(nav.classList.contains("open"));
  fields.forEach((f) => { if (f.getAttribute("aria-invalid") === "true") validateField(f); });
  $$(".stars[data-rating]").forEach((el) => el.setAttribute("aria-label", tl("js.stars", { n: el.dataset.rating })));
  const note = $(".empty-note");
  if (note) note.textContent = tl("js.widgetFail");
  if (persist) {
    try { localStorage.setItem("lang", lang); } catch (e) {}
    const url = new URL(location.href);
    if (lang === "cs") url.searchParams.delete("lang"); else url.searchParams.set("lang", lang);
    history.replaceState(null, "", url);
  }
}
langBox.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-lang]");
  if (b && b.dataset.lang !== lang) setLang(b.dataset.lang, true);
});
function initLang() {
  let l = new URLSearchParams(location.search).get("lang");
  if (!LANGS.includes(l)) {
    try { l = localStorage.getItem("lang"); } catch (e) { l = null; }
  }
  setLang(LANGS.includes(l) ? l : "cs", false);
}

const themeBtn = $(".theme-toggle");
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeBtn.setAttribute("aria-label", tl(theme === "dark" ? "js.toLight" : "js.toDark"));
}
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  applyTheme(saved || "dark");
}
themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

const navToggle = $(".nav-toggle");
const nav = $("#nav");
function setNav(open) {
  nav.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", tl(open ? "js.navClose" : "js.navOpen"));
  document.body.classList.toggle("nav-open", open);
}
navToggle.addEventListener("click", () => setNav(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
matchMedia("(min-width: 1101px)").addEventListener("change", (e) => { if (e.matches) setNav(false); });

const navLinks = $$(".nav a:not(.nav-cta)");
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((a) => {
      const on = a.getAttribute("href") === "#" + entry.target.id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  });
}, { rootMargin: "-40% 0px -55% 0px" });
$$("main section[id]").forEach((s) => sectionObserver.observe(s));

const form = $("#form");
const rules = {
  name: (v) => (v.trim().length >= 2 ? "" : tl("js.errName")),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : tl("js.errEmail")),
  msg: (v) => (v.trim().length >= 10 ? "" : tl("js.errMsg")),
  phone: (v) => (!v.trim() || /^[+\d][\d\s()+-]{6,}$/.test(v.trim()) ? "" : tl("js.errPhone")),
};

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-service]");
  if (!a) return;
  const chip = $$("input[name=service]").find((i) => i.value === a.dataset.service);
  if (chip) chip.checked = true;
});
function validateField(input) {
  const message = rules[input.name](input.value);
  $("#" + input.id + "-err").textContent = message;
  input.setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}
const fields = $$("input[id], textarea", form);
fields.forEach((input) => {
  input.addEventListener("blur", () => validateField(input));
  input.addEventListener("input", () => { if (input.getAttribute("aria-invalid") === "true") validateField(input); });
});
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const results = fields.map(validateField);
  if (results.includes(false)) {
    $("#ok").textContent = "";
    fields[results.indexOf(false)].focus();
    return;
  }
  sendForm($("#ok"));
});

const FORM_ENDPOINT = "https://api.web3forms.com/submit";
const ACCESS_KEY = "a4187bdd-0956-4526-80cc-28d48bf734e4";
const MAIL = "davidmraz@webifycz.eu";

function mailFallback(data) {
  const body = encodeURIComponent(`${data.message}\n\n${data.name} (${data.email})`);
  return `mailto:${MAIL}?subject=${encodeURIComponent("Zpráva z webu WebifyCz")}&body=${body}`;
}

async function sendForm(ok) {
  const btn = $("button[type=submit]", form);
  const raw = Object.fromEntries(new FormData(form));
  const services = $$("input[name=service]:checked", form).map((i) => i.value);
  const extra = [services.length ? "Zájem o: " + services.join(", ") : "", raw.phone ? "Telefon: " + raw.phone : "", "Jazyk webu: " + lang.toUpperCase() + " (odpovědět " + TR[lang]["js.langName"] + ")"].filter(Boolean).join("\n");
  const data = { name: raw.name, email: raw.email, message: raw.msg + (extra ? "\n\n" + extra : "") };
  if (raw.botcheck) {
    ok.textContent = tl("js.formBot");
    return;
  }
  btn.disabled = true;
  ok.textContent = tl("js.sending");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  const toDatabase = db("inquiries", {
    method: "POST",
    signal: ctrl.signal,
    body: JSON.stringify({
      name: raw.name.trim(),
      email: raw.email.trim(),
      phone: raw.phone && raw.phone.trim() ? raw.phone.trim() : null,
      services,
      message: raw.msg.trim(),
      privacy_notice_version: POLICY_VERSION,
    }),
  }).then((res) => res.ok);
  const toEmail = fetch(FORM_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...data, access_key: ACCESS_KEY, subject: "Nová poptávka z webu WebifyCz od: " + data.name, from_name: "Web WebifyCz" }),
    signal: ctrl.signal,
  }).then(async (res) => {
    const json = await res.json();
    return res.ok && Boolean(json.success);
  });
  const results = await Promise.allSettled([toDatabase, toEmail]);
  clearTimeout(timer);
  btn.disabled = false;
  if (results.some((r) => r.status === "fulfilled" && r.value === true)) {
    ok.textContent = tl("js.formOk");
    form.reset();
    fields.forEach((f) => f.setAttribute("aria-invalid", "false"));
  } else {
    ok.innerHTML = "";
    ok.append(tl("js.formFail"));
    const a = document.createElement("a");
    a.href = mailFallback(data);
    a.textContent = tl("js.formFailLink");
    ok.append(a, ".");
  }
}

const reviewsWidget = $("[data-featurable-async]");
if (reviewsWidget) {
  const watcher = new MutationObserver(() => {
    if (/failed to load/i.test(reviewsWidget.textContent)) {
      watcher.disconnect();
      reviewsWidget.innerHTML = "";
      const note = document.createElement("p");
      note.className = "empty-note";
      note.textContent = tl("js.widgetFail");
      reviewsWidget.append(note);
    }
  });
  watcher.observe(reviewsWidget, { childList: true, subtree: true, characterData: true });
}


function readConsent() {
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY));
    if (!c || c.v !== POLICY_VERSION || Date.now() - c.ts > CONSENT_DAYS * 864e5) return null;
    return c;
  } catch (e) {
    return null;
  }
}

function writeConsent(external, action) {
  let old = null;
  try { old = JSON.parse(localStorage.getItem(CONSENT_KEY)); } catch (e) {}
  const record = { v: POLICY_VERSION, ts: Date.now(), external, vid: (old && old.vid) || newId() };
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify(record)); } catch (e) {}
  db("consent_logs", {
    method: "POST",
    keepalive: true,
    body: JSON.stringify({ visitor_id: record.vid, policy_version: POLICY_VERSION, external_content: external, action }),
  }).catch(() => {});
  return record;
}

function loadWidget() {
  if (widgetLoaded) return;
  widgetLoaded = true;
  const s = document.createElement("script");
  s.src = WIDGET_SRC;
  s.defer = true;
  s.charset = "UTF-8";
  document.body.append(s);
}

function applyConsent(record) {
  externalAllowed = Boolean(record && record.external);
  $("#reviews-gate").hidden = externalAllowed;
  const widget = $("[data-featurable-async]");
  widget.hidden = !externalAllowed;
  if (externalAllowed) loadWidget();
}

function choose(external, action) {
  const was = externalAllowed;
  const record = writeConsent(external, action);
  banner.hidden = true;
  if (consentDialog.open) consentDialog.close();
  applyConsent(record);
  if (was && !external) location.reload();
}

function openConsentDialog() {
  $("#cd-external").checked = externalAllowed;
  consentDialog.showModal();
}

$("#cookie-accept").addEventListener("click", () => choose(true, "accept_all"));
$("#cookie-reject").addEventListener("click", () => choose(false, "reject_all"));
$("#cookie-settings").addEventListener("click", openConsentDialog);
$("#cd-accept").addEventListener("click", () => choose(true, "accept_all"));
$("#cd-reject").addEventListener("click", () => choose(false, "reject_all"));
$("#cd-save").addEventListener("click", () => {
  const external = $("#cd-external").checked;
  choose(external, external ? "custom" : "withdraw");
});
$(".cd-close", consentDialog).addEventListener("click", () => consentDialog.close());
$$("[data-open-consent]").forEach((b) => b.addEventListener("click", openConsentDialog));
$$("[data-consent-grant]").forEach((b) => b.addEventListener("click", () => choose(true, "custom")));

async function loadReviews() {
  const list = $("#reviews");
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reviews?select=author_name,rating,body&approved=eq.true&order=created_at.desc&limit=12`, {
      headers: { apikey: SUPABASE_KEY },
    });
    if (!res.ok) throw new Error(res.status);
    const rows = await res.json();
    rows.forEach((r) => {
      const li = document.createElement("li");
      li.innerHTML = `<span class="stars" role="img"></span><blockquote></blockquote><cite></cite>`;
      const stars = $(".stars", li);
      stars.textContent = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
      stars.dataset.rating = r.rating;
      stars.setAttribute("aria-label", tl("js.stars", { n: r.rating }));
      $("blockquote", li).textContent = r.body;
      $("cite", li).textContent = r.author_name;
      list.append(li);
    });
  } catch (err) {
    list.innerHTML = "";
  }
}

const reviewForm = $("#review-form");
reviewForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(reviewForm);
  const msg = $("#review-msg");
  if (fd.get("botcheck")) {
    msg.textContent = tl("js.rvBot");
    return;
  }
  const author = String(fd.get("author") || "").trim();
  const body = String(fd.get("body") || "").trim();
  const rating = Number(fd.get("rating"));
  if (author.length < 2 || body.length < 10 || !rating || !fd.get("consent")) {
    msg.textContent = tl("js.rvInvalid");
    return;
  }
  const btn = $("button[type=submit]", reviewForm);
  btn.disabled = true;
  msg.textContent = tl("js.sending");
  try {
    const res = await db("reviews", { method: "POST", body: JSON.stringify({ author_name: author, rating, body, publish_consent: true }) });
    if (!res.ok) throw new Error(res.status);
    msg.textContent = tl("js.rvOk");
    reviewForm.reset();
  } catch (err) {
    msg.textContent = tl("js.rvFail");
  } finally {
    btn.disabled = false;
  }
});

$("#year").textContent = new Date().getFullYear();

/* ---------- Hero: okna se dají chytit a hodit, před kurzorem uhýbají ---------- */
(function heroWindows() {
  const stage = $(".stage");
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wins = $$(".win", stage).map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, drag: null }));
  let px = -1e4, py = -1e4, raf = 0, z = 10;

  function step() {
    let active = false;
    for (const w of wins) {
      if (!w.drag) {
        // pružina zpět na místo + odpuzování od kurzoru
        w.vx += -w.x * 0.04;
        w.vy += -w.y * 0.04;
        const r = w.el.getBoundingClientRect();
        const dx = r.left + r.width / 2 - px, dy = r.top + r.height / 2 - py;
        const dist = Math.hypot(dx, dy), reach = 200;
        if (dist < reach && dist > 1) {
          const f = Math.pow(1 - dist / reach, 2) * 2.2;
          w.vx += (dx / dist) * f;
          w.vy += (dy / dist) * f;
        }
        w.vx *= 0.88;
        w.vy *= 0.88;
        w.x = clamp(w.x + w.vx, -700, 700);
        w.y = clamp(w.y + w.vy, -400, 400);
      }
      const tilt = clamp(w.vx * 0.5, -7, 7);
      w.el.style.transform = `translate3d(${w.x.toFixed(1)}px, ${w.y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      if (w.drag || Math.abs(w.x) + Math.abs(w.y) + Math.abs(w.vx) + Math.abs(w.vy) > 0.08) active = true;
    }
    raf = active || px > -1e3 ? requestAnimationFrame(step) : 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); };

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    px = e.clientX; py = e.clientY; wake();
  });
  stage.addEventListener("pointerleave", () => { px = py = -1e4; });

  wins.forEach((w) => {
    const { el } = w;
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      el.classList.add("grabbing");
      el.style.zIndex = ++z;
      w.drag = { ox: w.x - e.clientX, oy: w.y - e.clientY, lx: e.clientX, ly: e.clientY };
      w.vx = w.vy = 0;
      wake();
    });
    el.addEventListener("pointermove", (e) => {
      if (!w.drag) return;
      w.vx = (e.clientX - w.drag.lx) * 0.9;
      w.vy = (e.clientY - w.drag.ly) * 0.9;
      w.drag.lx = e.clientX; w.drag.ly = e.clientY;
      w.x = clamp(e.clientX + w.drag.ox, -700, 700);
      w.y = clamp(e.clientY + w.drag.oy, -400, 400);
    });
    const release = () => { w.drag = null; el.classList.remove("grabbing"); wake(); };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
  });
})();

/* světlo pod kurzorem na kartách a v hero */
document.addEventListener("pointermove", (e) => {
  const card = e.target.closest && e.target.closest(".card");
  if (card) {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", e.clientX - r.left + "px");
    card.style.setProperty("--my", e.clientY - r.top + "px");
  }
  const hero = e.target.closest && e.target.closest(".hero");
  if (hero) {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", e.clientX - r.left + "px");
    hero.style.setProperty("--my", e.clientY - r.top + "px");
  }
});

/* kopírování e-mailu jedním klikem */
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-copy]");
  if (!btn) return;
  const text = btn.dataset.copy;
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    const tmp = document.createElement("textarea");
    tmp.value = text; tmp.style.position = "fixed"; tmp.style.opacity = "0";
    document.body.appendChild(tmp); tmp.select();
    try { document.execCommand("copy"); } catch (e2) {}
    tmp.remove();
  }
  btn.textContent = tl("js.copied");
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.textContent = tl("ct.copy"); }, 1800);
});

initTheme();
initLang();
const savedConsent = readConsent();
applyConsent(savedConsent);
banner.hidden = Boolean(savedConsent);
loadReviews();
if (location.hash === "#nastaveni-cookies") openConsentDialog();
