"use strict";

const SUPABASE_URL = "https://ajsqnufpavmggtobypcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_qHjy6EEuIf4Bz3rDHLySdA_Cbe6Mdls";
const POLICY_VERSION = "v2";
const CONSENT_KEY = "webify_consent";
const CONSENT_DAYS = 180;
const WIDGET_SRC = "https://cdn.trustindex.io/loader.js?fbfb2be878c0792051967f6a50e"; // hlavní (světlý) widget
// Tmavá varianta widgetu: v Trustindexu vytvořte druhý widget s tmavým stylem a sem vložte jeho odkaz z loader.js.
// Když je prázdné, používá se jeden widget ve světlém panelu v obou režimech.
const WIDGET_SRC_DARK = ""; // sem vložte odkaz na druhý, tmavý widget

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


const themeBtn = $(".theme-toggle");
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  syncWidgetTheme();
  themeBtn.setAttribute("aria-label", t(theme === "dark" ? "js.themeLight" : "js.themeDark"));
}
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  applyTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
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
  navToggle.setAttribute("aria-label", t(open ? "js.navClose" : "js.navOpen"));
  document.body.classList.toggle("nav-open", open);
}
navToggle.addEventListener("click", () => setNav(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
matchMedia("(min-width: 1041px)").addEventListener("change", (e) => { if (e.matches) setNav(false); });

const navLinks = $$(".nav > a:not(.nav-cta)");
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

// Plynulé objevení prvků při vstupu do viewportu (jen pokud nemá uživatel vypnuté animace).
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealables = $$("[data-reveal]");
if (!calm && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      entry.target.classList.add("in");
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  revealables.forEach((el) => { el.classList.add("rv"); io.observe(el); });
}

const form = $("#form");
const rules = {
  name: (v) => (v.trim().length >= 2 ? "" : t("js.errName")),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : t("js.errEmail")),
  msg: (v) => (v.trim().length >= 10 ? "" : t("js.errMsg")),
  phone: (v) => (!v.trim() || /^[+\d][\d\s()+-]{6,}$/.test(v.trim()) ? "" : t("js.errPhone")),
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
    fields.forEach((f, i) => {
      const w = f.closest(".field");
      if (results[i] || !w) return;
      w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake");
    });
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
  const extra = [services.length ? "Zájem o: " + services.join(", ") : "", raw.phone ? "Telefon: " + raw.phone : "", getLang() !== "cs" ? "Jazyk webu: " + getLang().toUpperCase() : ""].filter(Boolean).join("\n");
  const data = { name: raw.name, email: raw.email, message: raw.msg + (extra ? "\n\n" + extra : "") };
  if (raw.botcheck) {
    ok.textContent = t("js.sentBot");
    return;
  }
  btn.disabled = true;
  btn.classList.add("is-sending");
  ok.textContent = t("js.sending");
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
  btn.classList.remove("is-sending");
  if (results.some((r) => r.status === "fulfilled" && r.value === true)) {
    ok.textContent = "";
    form.reset();
    fields.forEach((f) => f.setAttribute("aria-invalid", "false"));
    showSent();
  } else {
    ok.innerHTML = "";
    ok.append(t("js.sendFail"));
    const a = document.createElement("a");
    a.href = mailFallback(data);
    a.textContent = t("js.mailLink");
    ok.append(a, ".");
  }
}

/* ---- Úspěšné odeslání: fajfka + konfety ---- */
const sent = $("#sent");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const CONFETTI = ["#4DB9FF", "#0A64A6", "#101B2D", "#FFC857", "#FF7A59", "#8FD6FF"];

function showSent() {
  [...form.children].forEach((c) => { if (c !== sent) c.inert = true; });
  form.classList.add("is-sent");
  sent.hidden = false;
  form.scrollIntoView({ block: "center", behavior: reduceMotion.matches ? "auto" : "smooth" });
  requestAnimationFrame(() => {
    sent.classList.add("show");
    $("#sent-h").focus({ preventScroll: true });
    if (!reduceMotion.matches) burst();
  });
}

$("#sent-again").addEventListener("click", () => {
  sent.classList.remove("show");
  sent.hidden = true;
  form.classList.remove("is-sent");
  [...form.children].forEach((c) => { c.inert = false; });
  $("#name").focus();
});

function burst() {
  const canvas = $("#confetti");
  const box = form.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = box.width * dpr;
  canvas.height = box.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const tk = $(".tick", sent).getBoundingClientRect();
  const ox = tk.left - box.left + tk.width / 2;
  const oy = tk.top - box.top + tk.height / 2;
  const parts = Array.from({ length: 120 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
    const speed = 6 + Math.random() * 9;
    return {
      x: ox, y: oy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
      c: CONFETTI[(Math.random() * CONFETTI.length) | 0], round: Math.random() < 0.3, sway: Math.random() * 6.28,
    };
  });
  let last = performance.now();
  const start = last;
  (function frame(now) {
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    const age = now - start;
    ctx.clearRect(0, 0, box.width, box.height);
    let alive = 0;
    for (const p of parts) {
      p.vy += 0.3 * dt;
      p.vx *= Math.pow(0.985, dt);
      p.vy *= Math.pow(0.99, dt);
      p.sway += 0.08 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.6) * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      if (p.y > box.height + 20) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (3200 - age) / 900));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, 6.28); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (alive && age < 3300) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, box.width, box.height);
  })(last);
}

const reviewsWidget = $("[data-reviews-widget]");
if (reviewsWidget) {
  const watcher = new MutationObserver(() => {
    if (/failed to load/i.test(reviewsWidget.textContent)) {
      watcher.disconnect();
      reviewsWidget.innerHTML = "";
      const note = document.createElement("p");
      note.className = "empty-note";
      note.textContent = t("js.widgetFail");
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

function widgetSrc() {
  return WIDGET_SRC_DARK && document.documentElement.dataset.theme === "dark" ? WIDGET_SRC_DARK : WIDGET_SRC;
}

function syncWidgetTheme() {
  const box = $("[data-reviews-widget]");
  if (!box) return;
  box.dataset.widgetTheme = WIDGET_SRC_DARK && document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  if (!widgetLoaded || box.dataset.src === widgetSrc()) return;
  box.innerHTML = "";   // přepnutí na widget ve stylu aktuálního režimu
  widgetLoaded = false;
  loadWidget();
}

function loadWidget() {
  if (widgetLoaded) return;
  widgetLoaded = true;
  $("[data-reviews-widget]").dataset.src = widgetSrc();
  const s = document.createElement("script");
  s.src = widgetSrc();
  s.defer = true;
  s.async = true;
  $("[data-reviews-widget]").append(s); // Trustindex vykreslí widget na místě skriptu
}

function applyConsent(record) {
  externalAllowed = Boolean(record && record.external);
  $("#reviews-gate").hidden = externalAllowed;
  const widget = $("[data-reviews-widget]");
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
      stars.setAttribute("aria-label", t("js.stars", { n: r.rating }));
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
    msg.textContent = t("js.revBot");
    return;
  }
  const author = String(fd.get("author") || "").trim();
  const body = String(fd.get("body") || "").trim();
  const rating = Number(fd.get("rating"));
  if (author.length < 2 || body.length < 10 || !rating || !fd.get("consent")) {
    msg.textContent = t("js.revInvalid");
    return;
  }
  const btn = $("button[type=submit]", reviewForm);
  btn.disabled = true;
  msg.textContent = t("js.sending");
  try {
    const res = await db("reviews", { method: "POST", body: JSON.stringify({ author_name: author, rating, body, publish_consent: true }) });
    if (!res.ok) throw new Error(res.status);
    msg.textContent = t("js.revOk");
    reviewForm.reset();
  } catch (err) {
    msg.textContent = t("js.revFail");
  } finally {
    btn.disabled = false;
  }
});

document.addEventListener("langchange", () => {
  applyTheme(document.documentElement.dataset.theme);
  setNav(nav.classList.contains("open"));
  $$(".stars[data-rating]").forEach((el) => el.setAttribute("aria-label", t("js.stars", { n: el.dataset.rating })));
  $$(".error").forEach((el) => { el.textContent = ""; });
  $$("input[aria-invalid]", form).forEach((i) => i.setAttribute("aria-invalid", "false"));
  $("#ok").textContent = "";
  $("#review-msg").textContent = "";
});

$("#year").textContent = new Date().getFullYear();
initTheme();
const savedConsent = readConsent();
applyConsent(savedConsent);
banner.hidden = Boolean(savedConsent);
loadReviews();
if (location.hash === "#nastaveni-cookies") openConsentDialog();

// Filtr realizací
const tabButtons = $$(".tab");
tabButtons.forEach((b) => b.addEventListener("click", () => {
  const f = b.dataset.filter;
  tabButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  $$("#gallery > li[data-cat]").forEach((li) => { li.hidden = f !== "all" && !li.dataset.cat.split(" ").includes(f); });
}));
