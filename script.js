"use strict";
// Mobilní menu
const burger = document.querySelector(".burger"), nav = document.getElementById("nav");
if (burger) {
  const set = (o) => { nav.classList.toggle("open", o); burger.setAttribute("aria-expanded", String(o)); };
  burger.addEventListener("click", () => set(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
}
// Odkaz „Poptat …“ předvybere službu ve formuláři
document.querySelectorAll("a[data-svc]").forEach((a) => a.addEventListener("click", () => {
  document.querySelectorAll('input[name="service[]"]').forEach((i) => { if (i.value === a.dataset.svc) i.checked = true; });
}));
// Potvrzení před smazáním v administraci
document.querySelectorAll("[data-confirm]").forEach((b) => b.addEventListener("click", (e) => { if (!confirm(b.dataset.confirm)) e.preventDefault(); }));
