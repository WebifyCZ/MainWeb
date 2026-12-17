"use strict";

const SUPABASE_URL = "https://ajsqnufpavmggtobypcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_qHjy6EEuIf4Bz3rDHLySdA_Cbe6Mdls";
const SESSION_KEY = "webify_admin_session";

const $ = (s, r = document) => r.querySelector(s);
const STATUS = { new: "Nová", contacted: "Kontaktováno", closed: "Vyřízeno", spam: "Spam" };

// Obsah správy se do stránky vloží až po ověření správce, nepřihlášený ho ve stránce nemá.
const PANEL_HTML = `
      <div class="tabs" role="tablist" aria-label="Sekce administrace">
        <button type="button" role="tab" id="tab-inq" aria-selected="true" aria-controls="inq">Poptávky <span class="count" id="c-inq"></span></button>
        <button type="button" role="tab" id="tab-rev" aria-selected="false" aria-controls="rev">Recenze <span class="count" id="c-rev"></span></button>
        <button type="button" class="reload" id="reload">Obnovit</button>
      </div>
      <p class="error" id="load-err" role="alert"></p>
      <div id="inq" role="tabpanel" aria-labelledby="tab-inq">
        <div class="filters" id="f-inq" role="group" aria-label="Filtr poptávek"></div>
        <ul class="adm-list" id="l-inq"></ul>
      </div>
      <div id="rev" role="tabpanel" aria-labelledby="tab-rev" hidden>
        <div class="filters" id="f-rev" role="group" aria-label="Filtr recenzí"></div>
        <ul class="adm-list" id="l-rev"></ul>
      </div>
    
`;

let session = null;
try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) {}
let inquiries = [];
let reviews = [];
let fInq = "new";
let fRev = "pending";

function saveSession(s) {
  session = s;
  try { s ? sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)) : sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
}

async function authCall(grant, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error_description || json.msg || String(res.status));
  return { access: json.access_token, refresh: json.refresh_token, exp: Date.now() + (json.expires_in - 30) * 1000 };
}

async function ensureToken() {
  if (!session) throw new Error("not-logged-in");
  if (Date.now() < session.exp) return;
  try {
    saveSession(await authCall("refresh_token", { refresh_token: session.refresh }));
  } catch (e) {
    saveSession(null);
    showLogin();
    throw e;
  }
}

async function api(path, options = {}) {
  await ensureToken();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + session.access, "Content-Type": "application/json", Prefer: "return=minimal", ...(options.headers || {}) },
  });
  if (!res.ok) {
    const err = new Error(await res.text());
    err.status = res.status;
    throw err;
  }
  return res;
}

function showLogin(msg) {
  $("#login").hidden = false;
  $("#panel").hidden = true;
  $("#panel").innerHTML = "";
  $("#logout").hidden = true;
  inquiries = []; reviews = [];
  if (msg) $("#login-err").textContent = msg;
}

// Ověření na serveru: funkce is_admin() v databázi porovná e-mail z tokenu. Bez ní se panel nezobrazí.
async function isAdmin() {
  await ensureToken();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + session.access, "Content-Type": "application/json" },
    body: "{}",
  });
  if (res.status === 404) throw new Error("missing-fn");
  if (!res.ok) return false;
  return (await res.json()) === true;
}

async function enter() {
  let ok = false;
  try {
    ok = await isAdmin();
  } catch (ex) {
    saveSession(null);
    showLogin(ex.message === "missing-fn"
      ? "Chybí funkce is_admin v databázi. Spusťte supabase/admin-is-admin.sql."
      : "Přihlášení se nepovedlo. Zkuste to znovu.");
    return false;
  }
  if (!ok) {
    saveSession(null);
    showLogin("Přihlášení se nepovedlo. Zkontrolujte e-mail a heslo.");
    return false;
  }
  mountPanel();
  showPanel();
  await loadAll();
  return true;
}

function showPanel() {
  $("#login").hidden = true;
  $("#panel").hidden = false;
  $("#logout").hidden = false;
}

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#login-err");
  const btn = $("#login-form button");
  err.textContent = "";
  btn.disabled = true;
  try {
    saveSession(await authCall("password", { email: $("#l-email").value.trim(), password: $("#l-pass").value }));
    $("#l-pass").value = "";
    await enter();
  } catch (ex) {
    err.textContent = "Přihlášení se nepovedlo. Zkontrolujte e-mail a heslo.";
  } finally {
    btn.disabled = false;
  }
});

$("#logout").addEventListener("click", () => {
  saveSession(null);
  showLogin();
});

async function loadAll() {
  const err = $("#load-err");
  err.textContent = "";
  try {
    const [a, b] = await Promise.all([
      api("inquiries?select=*&order=created_at.desc&limit=500", { headers: { Prefer: "" } }).then((r) => r.json()),
      api("reviews?select=*&order=created_at.desc&limit=500", { headers: { Prefer: "" } }).then((r) => r.json()),
    ]);
    inquiries = a; reviews = b;
    renderAll();
  } catch (ex) {
    if (!session) return;
    err.textContent = ex.status === 401 || ex.status === 403 || /permission|policy/i.test(ex.message)
      ? "Přístup odmítnut. Spustili jste v Supabase soubor supabase/admin.sql se svým e-mailem?"
      : "Data se nepodařilo načíst. Zkuste Obnovit.";
  }
}

function mountPanel() {
  $("#panel").innerHTML = PANEL_HTML;
  $("#reload").addEventListener("click", loadAll);
  const tabs = { inq: $("#tab-inq"), rev: $("#tab-rev") };
  Object.entries(tabs).forEach(([id, btn]) => btn.addEventListener("click", () => {
    Object.entries(tabs).forEach(([k, b]) => {
      b.setAttribute("aria-selected", String(k === id));
      $("#" + k).hidden = k !== id;
    });
  }));
}

const fmt = (iso) => new Date(iso).toLocaleString("cs-CZ", { dateStyle: "medium", timeStyle: "short" });
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

function renderFilters(box, options, current, onPick) {
  box.innerHTML = "";
  options.forEach(([value, label]) => {
    const b = el("button", "", label);
    b.type = "button";
    b.setAttribute("aria-pressed", String(value === current));
    b.addEventListener("click", () => onPick(value));
    box.append(b);
  });
}

function renderAll() {
  const newCount = inquiries.filter((i) => i.status === "new").length;
  const pendingCount = reviews.filter((r) => !r.approved).length;
  $("#c-inq").textContent = newCount || "";
  $("#c-rev").textContent = pendingCount || "";
  renderInquiries();
  renderReviews();
}

function renderInquiries() {
  renderFilters($("#f-inq"), [["new", "Nové"], ["contacted", "Kontaktováno"], ["closed", "Vyřízeno"], ["spam", "Spam"], ["all", "Vše"]], fInq, (v) => { fInq = v; renderInquiries(); });
  const list = $("#l-inq");
  list.innerHTML = "";
  const rows = inquiries.filter((i) => fInq === "all" || i.status === fInq);
  if (!rows.length) { list.append(el("li", "adm-empty", "Žádné poptávky v tomto filtru.")); return; }
  rows.forEach((q) => {
    const li = el("li", "adm-item" + (q.status === "new" ? " is-new" : ""));
    const top = el("div", "adm-top");
    top.append(el("h3", "", q.name), el("time", "", fmt(q.created_at)));
    const meta = el("p", "adm-meta");
    const mail = el("a", "", q.email);
    mail.href = "mailto:" + q.email;
    meta.append(mail);
    if (q.phone) { const tel = el("a", "", q.phone); tel.href = "tel:" + q.phone.replace(/[^\d+]/g, ""); meta.append(tel); }
    li.append(top, meta);
    if (q.services && q.services.length) {
      const tags = el("ul", "adm-tags");
      q.services.forEach((s) => tags.append(el("li", "", s)));
      li.append(tags);
    }
    li.append(el("p", "adm-msg", q.message));

    const actions = el("div", "adm-actions");
    const sel = el("select");
    sel.setAttribute("aria-label", "Stav poptávky od " + q.name);
    Object.entries(STATUS).forEach(([v, l]) => { const o = el("option", "", l); o.value = v; o.selected = v === q.status; sel.append(o); });
    sel.addEventListener("change", async () => {
      sel.disabled = true;
      try {
        await api("inquiries?id=eq." + q.id, { method: "PATCH", body: JSON.stringify({ status: sel.value }) });
        q.status = sel.value;
        renderAll();
      } catch (ex) { $("#load-err").textContent = "Stav se nepodařilo uložit."; sel.value = q.status; sel.disabled = false; }
    });
    const reply = el("a", "btn btn-ghost", "Odpovědět");
    reply.href = "mailto:" + q.email + "?subject=" + encodeURIComponent("Re: Poptávka z webu WebifyCz");
    const del = el("button", "btn btn-ghost danger", "Smazat");
    del.type = "button";
    del.addEventListener("click", async () => {
      if (!confirm("Opravdu smazat poptávku od " + q.name + "? Nejde to vrátit.")) return;
      try {
        await api("inquiries?id=eq." + q.id, { method: "DELETE" });
        inquiries = inquiries.filter((x) => x.id !== q.id);
        renderAll();
      } catch (ex) { $("#load-err").textContent = "Poptávku se nepodařilo smazat."; }
    });
    actions.append(sel, reply, del);
    li.append(actions);
    list.append(li);
  });
}

function renderReviews() {
  renderFilters($("#f-rev"), [["pending", "Ke schválení"], ["approved", "Zveřejněné"], ["all", "Vše"]], fRev, (v) => { fRev = v; renderReviews(); });
  const list = $("#l-rev");
  list.innerHTML = "";
  const rows = reviews.filter((r) => fRev === "all" || (fRev === "approved") === r.approved);
  if (!rows.length) { list.append(el("li", "adm-empty", "Žádné recenze v tomto filtru.")); return; }
  rows.forEach((r) => {
    const li = el("li", "adm-item" + (!r.approved ? " is-new" : ""));
    const top = el("div", "adm-top");
    const h = el("h3", "", r.author_name + " ");
    const stars = el("span", "stars", "★".repeat(r.rating) + "☆".repeat(5 - r.rating));
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", r.rating + " z 5 hvězdiček");
    h.append(stars);
    const right = el("div");
    right.append(el("span", "pill", r.approved ? "Zveřejněno" : "Čeká na schválení"), document.createTextNode(" "), el("time", "", fmt(r.created_at)));
    top.append(h, right);
    li.append(top, el("p", "adm-msg", r.body));
    const actions = el("div", "adm-actions");
    const toggle = el("button", "btn", r.approved ? "Skrýt" : "Schválit a zveřejnit");
    toggle.type = "button";
    toggle.addEventListener("click", async () => {
      toggle.disabled = true;
      try {
        await api("reviews?id=eq." + r.id, { method: "PATCH", body: JSON.stringify({ approved: !r.approved }) });
        r.approved = !r.approved;
        renderAll();
      } catch (ex) { $("#load-err").textContent = "Recenzi se nepodařilo upravit."; toggle.disabled = false; }
    });
    const del = el("button", "btn btn-ghost danger", "Smazat");
    del.type = "button";
    del.addEventListener("click", async () => {
      if (!confirm("Opravdu smazat recenzi od " + r.author_name + "? Nejde to vrátit.")) return;
      try {
        await api("reviews?id=eq." + r.id, { method: "DELETE" });
        reviews = reviews.filter((x) => x.id !== r.id);
        renderAll();
      } catch (ex) { $("#load-err").textContent = "Recenzi se nepodařilo smazat."; }
    });
    actions.append(toggle, del);
    li.append(actions);
    list.append(li);
  });
}

if (session) { enter(); } else { showLogin(); }
