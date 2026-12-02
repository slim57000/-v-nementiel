// Utilitaires partagés par toutes les pages.
import { icon } from "./icons.js";
import { lang, tr, t } from "./i18n.js"; // langue (FR/EN) et thème (clair/sombre), appliqués au chargement
import { isNativeApp, nativeShare, inAppView } from "./native.js";
import { translateNotif } from "./notif-i18n.js";

// Format des dates selon la langue choisie.
export const LOCALE = lang === "fr" ? "fr-FR" : lang === "en" ? "en-GB" : lang; // dates dans la langue choisie
export const EN = lang !== "fr";
// « il y a 5 min », « 5 min ago », « 5分钟前 »… dans la langue choisie.
const RTF = (() => { try { return new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" }); } catch { return null; } })();
export function relAgo(iso) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 60000));
  if (lang === "fr" || !RTF) return m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`;
  return m < 60 ? RTF.format(-m, "minute") : RTF.format(-Math.round(m / 60), "hour");
} // textes écrits en deux versions : l'anglais sert à toutes les langues étrangères

export const EVENT_TYPES = {
  mariage: { label: "Mariage", icon: "💍" },
  anniversaire: { label: "Anniversaire", icon: "🎂" },
  bapteme: { label: "Baptême", icon: "🕊️" },
  communion: { label: "Communion", icon: "🕯️" },
  fiancailles: { label: "Fiançailles", icon: "💞" },
  "baby-shower": { label: "Baby shower", icon: "🍼" },
  diplome: { label: "Remise de diplôme", icon: "🎓" },
  retraite: { label: "Retraite", icon: "🌴" },
  inauguration: { label: "Inauguration", icon: "🎀" },
  autre: { label: "Autre", icon: "🎉" },
};

// 🎁 Parrainage : un lien « Créez le vôtre » porte ?ref=<événement> ; gardé 30 jours pour l'inscription.
try { const ref = new URLSearchParams(location.search).get("ref"); if (ref && /^[\w-]{1,80}$/.test(ref)) document.cookie = `em-ref=${ref}; path=/; max-age=2592000; SameSite=Lax`; } catch { /* ignoré */ }

export async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", "X-Lang": lang, ...options.headers }, // langue du site (emails, traductions)
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Une erreur est survenue."), { status: res.status, data });
  return data;
}

export const $ = (sel, root = document) => root.querySelector(sel);

// Échappement HTML complet. Les guillemets comptent autant que les chevrons : sans eux, une valeur
// contenant « " » referme un attribut (alt=", title=", aria-label="…) et permet d'injecter un
// gestionnaire d'événement. On passe donc par une table plutôt que par textContent, qui
// n'échappe que &, < et >.
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function toast(message) {
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

export async function copy(text, message = "Copié !") {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Repli pour les navigateurs sans API presse-papier (http, vieux Android).
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(message);
}

// Appli (1.0.6+) : feuille de partage du téléphone. Impression : fenêtre d'impression du téléphone.
const appShare = () => typeof window.MaFelizaShare?.postMessage === "function";
export const printPage = () => (window.MaFelizaPrint?.postMessage ? window.MaFelizaPrint.postMessage(document.title) : print());

// Partage natif si disponible (mobile), sinon copie du lien.
export async function share({ title, text, url }) {
  if (appShare()) return window.MaFelizaShare.postMessage(JSON.stringify({ text: [text, url].filter(Boolean).join("\n") }));
  if (navigator.share) {
    try { return await navigator.share({ title, text, url }); } catch (e) { if (e.name === "AbortError") return; }
  }
  copy(url, "Lien copié !");
}

export const eventUrl = (slug) => `${location.origin}/e/${slug}`;

export function formatDate(date, time) {
  const d = new Date(`${date}T${time || "12:00"}`);
  const day = d.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const cap = lang === "en" ? day : `${day.charAt(0).toUpperCase()}${day.slice(1)}`;
  if (!time) return cap; // date seule (sans heure)
  if (lang === "fr") return `${cap} à ${time.replace(":", "h")}`;
  if (lang === "en") return `${cap} at ${time}`;
  const full = d.toLocaleString(LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return `${full.charAt(0).toUpperCase()}${full.slice(1)}`; // « 16 जनवरी 2027 को 15:00 », « 2027年1月16日星期六 15:00 »…
}

// Redimensionne une photo côté navigateur (photos de téléphone souvent > 5 Mo) et renvoie une data URL JPEG.
export function resizeImage(file, maxSize = 1280) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Merci de choisir une image."));
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      // WebP (≈ 30 % plus léger) quand le navigateur sait l'encoder, sinon JPEG.
      const webp = canvas.toDataURL("image/webp", 0.75);
      resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => reject(new Error("Image illisible."));
    img.src = URL.createObjectURL(file);
  });
}

// Nombre de jours avant l'événement : « J-6 », « Aujourd'hui » ou « Passé ».
// compact : pastille courte des ronds de stories (« J-33 », ailleurs « D-33 ») au lieu de « 33 gün sonra ».
export function dayBadge(date, compact = false) {
  const today = new Date(new Date().toDateString());
  const days = Math.round((new Date(`${date}T00:00`) - today) / 86400000);
  const up = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  if (days > 0) return lang === "fr" ? `J-${days}` : compact || !RTF ? `D-${days}` : RTF.format(days, "day");
  return days === 0 ? up(t("Aujourd'hui")) : t("Passé");
}

// Vignette d'un événement public (accueil, Découvrir).
// Photo par défaut selon le type, pour les événements sans photo de couverture.
// ❤️ sur les cartes d'événements : ajout / retrait des favoris en un geste (connexion demandée si besoin).
let favSlugs = null;
export async function syncFavs() {
  try { favSlugs ||= new Set((await api("/api/me/favorites")).map((e) => e.slug || e.ref)); } catch { favSlugs = new Set(); }
  document.querySelectorAll("[data-fav]").forEach((b) => { const on = favSlugs.has(b.dataset.fav); b.textContent = on ? "❤️" : "♡"; b.classList.toggle("on", on); });
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-fav]");
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  const slug = b.dataset.fav, on = !b.classList.contains("on");
  try {
    await api(`/api/me/favorites/${encodeURIComponent(slug)}`, { method: on ? "POST" : "DELETE" });
    favSlugs?.[on ? "add" : "delete"](slug);
    document.querySelectorAll(`[data-fav="${CSS.escape(slug)}"]`).forEach((x) => { x.textContent = on ? "❤️" : "♡"; x.classList.toggle("on", on); });
    toast(on ? "Ajouté à vos favoris ❤️" : "Retiré des favoris");
  } catch (err) { if (err.status === 401) goLogin(); else toast(err.message); }
}, true);

// Sans photo choisie : visuel MaFeliza (dégradé aux couleurs du type, motifs doux, grand emoji), jamais une photo de banque d'images.
const COVER_TONES = {
  mariage: ["#f9d9c5", "#e8a0b4", "#b06ab3"], anniversaire: ["#ffd36e", "#fe7320", "#fd1a85"], bapteme: ["#cfe8ff", "#9cc9f5", "#7b8fe0"],
  communion: ["#fff3d6", "#f1c27d", "#c98b5b"], fiancailles: ["#ffd1dc", "#fd5c9a", "#c2185b"], "baby-shower": ["#ffe0ec", "#c9e4ff", "#a5b8ff"],
  diplome: ["#d7e3ff", "#5b7cfa", "#2b2f8a"], retraite: ["#d4f5e9", "#48c9b0", "#1f8a8a"], inauguration: ["#ffe7c2", "#ff9a5a", "#e8137a"],
};
const placeholders = {};
export const placeholderCover = (type) => {
  if (placeholders[type]) return placeholders[type];
  const [a, b, c] = COVER_TONES[type] || ["#fe7320", "#fd1a85", "#8a1de9"];
  const icon = EVENT_TYPES[type]?.icon || "🎉";
  const dots = [[90, 80, 46], [700, 70, 70], [740, 420, 40], [60, 430, 64], [610, 250, 18], [180, 300, 14], [330, 90, 10], [520, 450, 12]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".16"/>`).join("");
  return (placeholders[type] = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`
    + `<stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
    + `<radialGradient id="h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
    + `<rect width="800" height="500" fill="url(#g)"/>${dots}<circle cx="400" cy="250" r="190" fill="url(#h)"/>`
    + `<circle cx="400" cy="250" r="118" fill="#fff" opacity=".28"/><text x="400" y="258" font-size="130" text-anchor="middle" dominant-baseline="central">${icon}</text></svg>`,
  )}`);
};
// Événement sans photo : le visuel MaFeliza de son type (et non une photo d'inconnus).
export const coverOf = (ev) => ev.cover || placeholderCover(ev.type);
// Photo envoyée, en version réduite adaptée à sa taille d'affichage (cssWidth en pixels CSS) et à l'écran :
// /uploads/abc.jpg → /uploads/w960/abc.jpg (WebP créé par le serveur). Autres adresses inchangées.
export function fit(url, cssWidth) {
  if (typeof url !== "string" || !/^\/uploads\/[a-f0-9]{16,32}\.(jpe?g|png|webp)$/i.test(url)) return url;
  const need = cssWidth * Math.min(window.devicePixelRatio || 1, 3);
  return url.replace("/uploads/", `/uploads/w${[480, 960, 1440].find((w) => w >= need) || 1440}/`);
}
// Transforme un lien YouTube / Twitch en adresse de lecteur intégrable (null si non reconnu).
export function embedUrl(url, slug = new URLSearchParams(location.search).get("e")) {
  // Caméra « téléphone » (LiveKit) : lecteur MaFeliza.
  if (url?.startsWith("lk:")) return slug ? `/lk?e=${encodeURIComponent(slug)}&room=${encodeURIComponent(url.slice(3))}` : null;
  let u;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1);
  else if (host === "youtube.com") {
    id = u.searchParams.get("v") || u.pathname.match(/^\/(?:live|embed|shorts)\/([\w-]+)/)?.[1];
  }
  if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1`;
  if (host === "twitch.tv") {
    const channel = u.pathname.split("/")[1];
    if (channel) return `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${location.hostname}&muted=true`;
  }
  return null;
}

// Aperçu d'une caméra : miniature YouTube ou image du direct Twitch.
export function thumbnailUrl(url, { live = false } = {}) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const id = host === "youtu.be" ? u.pathname.slice(1)
    : host === "youtube.com" ? u.searchParams.get("v") || u.pathname.match(/^\/(?:live|embed|shorts)\/([\w-]+)/)?.[1] : null;
  const fresh = `t=${Math.floor(Date.now() / 60000)}`; // image renouvelée chaque minute pendant le direct
  if (id) return live ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault_live.jpg?${fresh}` : `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
  if (host === "twitch.tv" && u.pathname.split("/")[1]) {
    return `https://static-cdn.jtvnw.net/previews-ttv/live_user_${encodeURIComponent(u.pathname.split("/")[1].toLowerCase())}-320x180.jpg?${fresh}`;
  }
  return null;
}

// « En direct » : événement du jour avec au moins une caméra.
export const isLiveNow = (ev) => ev.date === new Date().toISOString().slice(0, 10) && ev.cameras?.length > 0;

export function publicCard(ev) {
  // Événement « avec le lien » : visible mais fermé (pas de lien dévoilé).
  // Carte masquée : nom (pseudo) de l'organisateur, sinon le type ; en dessous « 💍 Mariage · Privé ».
  const ty = EVENT_TYPES[ev.type] || EVENT_TYPES.autre || { icon: "🎉", label: "" };
  const masked = ev.name === "Événement privé" || ev.name === "Événement sur invitation";
  const title = masked ? ev.host || t(ty.label) : ev.name;
  const where = ev.city || (masked ? "" : ev.location);
  const vis = t(ev.visibility === "private" ? "Privé" : ev.visibility === "unlisted" || masked ? "Sur invitation" : "Public");
  const sub = `${ty.icon} ${where ? `${esc(where)} · ` : ""}${esc(vis)}`; // toujours « ville · visibilité »
  if (!ev.slug) return `<a class="pub-card" href="#" data-invite-only ${liveAttrs(ev)}>
    <span class="tag">${esc(dayBadge(ev.date))} · 🔗</span>
    ${ev.ref ? `<button type="button" class="card-fav" data-fav="${esc(ev.ref)}" aria-label="Ajouter aux favoris">♡</button>` : ""}
    <b>${esc(title)}</b>
    <span>${sub}</span>
  </a>`;
  const live = ev.date === new Date().toISOString().slice(0, 10); // jour J : la miniature ouvre le live
  return `<a class="pub-card" href="/e/${esc(ev.slug)}" ${liveAttrs(ev)}>
    <span class="tag">${live ? "▶ Voir le live" : esc(dayBadge(ev.date))}${ev.visibility === "private" ? " · 🔒" : ev.visibility === "unlisted" ? " · 🔗" : ""}</span>
    <button type="button" class="card-fav" data-fav="${esc(ev.slug)}" aria-label="Ajouter aux favoris">♡</button>
    <b>${esc(title)}</b>
    <span>${sub}</span>
  </a>`;
}

// Barre d'onglets du bas (pages connectées). `active` : "home" | "discover" | "messages" | "profile".
export function tabbar(active) {
  // Plus de dock en bas : retour en haut à gauche (sauf accueil) et bouton profil 👤 en haut à droite
  // (Mon profil, Mes likes, Notifications). Les raccourcis de navigation sont sur l'accueil.
  if (location.pathname !== "/dashboard") backButton();
  profileMenu();
}


// Bouton « ‹ » en haut à gauche des pages secondaires : page précédente du site, sinon l'accueil.
export function backButton(fallback = "/dashboard") {
  const bar = document.querySelector(".topbar");
  if (!bar || bar.querySelector(".top-back")) return;
  bar.insertAdjacentHTML("afterbegin", `<a class="top-back" href="${fallback}" aria-label="Retour">‹</a>`);
  bar.querySelector(".top-back").addEventListener("click", (e) => {
    if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); }
  });
}

// « + » du menu : choisir entre une story (sur un de ses événements) et un nouvel événement.
// Fenêtre de confirmation intégrée à la page (les fenêtres confirm()/prompt() du système ne s'affichent pas
// dans toutes les applications). Renvoie true si la personne confirme.
export function confirmSheet(message, { ok = "Confirmer", danger = false, title = "" } = {}) {
  return new Promise((resolve) => {
    document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="confirm-sheet" role="dialog" aria-modal="true"><div class="card">
      ${title ? `<h2 style="margin-top:0">${esc(title)}</h2>` : ""}<p>${esc(message)}</p>
      <button type="button" class="btn btn-block ${danger ? "btn-danger" : ""}" data-c="1">${esc(ok)}</button>
      <button type="button" class="btn btn-light btn-block" data-c="0" style="margin-top:8px">Annuler</button></div></div>`);
    const s = document.getElementById("confirm-sheet");
    s.addEventListener("click", (e) => {
      const c = e.target.closest("[data-c]")?.dataset.c;
      if (e.target !== s && c === undefined) return;
      s.remove();
      resolve(c === "1");
    });
  });
}

// Suppression définitive du compte (exigée par Apple / Google) : depuis le menu du profil et les Réglages.
export async function deleteAccount() {
  const ok = await confirmSheet("Votre compte, vos événements, leurs photos, vidéos, messages et livre d'or seront effacés définitivement. Cette action est irréversible.",
    { title: "Supprimer mon compte ?", ok: "🗑️ Supprimer définitivement", danger: true });
  if (!ok) return;
  try {
    await api("/api/auth/me", { method: "DELETE" });
    try { localStorage.removeItem("em-dash"); } catch { /* ignoré */ }
    location.replace("/?compte-supprime");
  } catch (err) { toast(err.message); }
}

export function createSheet(e) {
  e.preventDefault();
  const events = api("/api/events").catch(() => null); // chargé tout de suite : le choix de fichier doit suivre un appui
  let list = null;
  events.then((l) => { list = l; });
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="create-sheet" role="dialog" aria-modal="true">
    <div class="card"><h2 style="margin-top:0">Que voulez-vous créer ?</h2>
      <div id="create-body" style="display:grid;gap:10px">
        <a class="create-opt main" href="/edit"><span class="co-ico">🎉</span><span class="co-txt"><b>${t("Un événement")}</b><small>${t("Mariage, anniversaire… faire-part, live et photos")}</small></span><span class="co-go" aria-hidden="true">›</span></a>
        <button class="create-opt" type="button" id="create-story"><span class="co-ico">📸</span><span class="co-txt"><b>${t("Une story")}</b><small>${t("Une photo ou vidéo sur votre événement, 24 h")}</small></span><span class="co-go" aria-hidden="true">›</span></button>
        <button class="create-opt" type="button" id="create-reel"><span class="co-ico">🎬</span><span class="co-txt"><b>${t("Un réel")}</b><small>${t("Une vidéo courte, visible dans Réels")}</small></span><span class="co-go" aria-hidden="true">›</span></button>
        <input type="file" id="create-reel-file" accept="video/*" hidden>
      </div></div></div>`);
  const sheet = $("#create-sheet");
  const close = () => sheet.remove();
  // 🎬 Réel : le choix du fichier suit directement l'appui (exigé par l'iPhone).
  $("#create-reel").addEventListener("click", () => $("#create-reel-file").click());
  $("#create-reel-file").addEventListener("change", (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    close();
    import("./reel-new.js").then((m) => m.openReelComposer(file));
  });
  sheet.addEventListener("click", (ev) => { if (ev.target === sheet) close(); });
  const publish = (slug) => {
    close();
    pickAndUploadPhoto(slug, { story: true }).then(() => { toast("Story publiée pour 24 h ✨"); setTimeout(() => location.reload(), 900); }, () => {});
  };
  $("#create-story").addEventListener("click", async () => {
    if (list === null) list = await events;
    if (list === null) return goLogin();
    const today = new Date().toISOString().slice(0, 10);
    const mine = [...list].sort((a, b) => (a.date < today) - (b.date < today) || a.date.localeCompare(b.date));
    if (!mine.length) { toast("Créez d'abord un événement pour y publier une story."); return; }
    if (mine.length === 1) return publish(mine[0].slug);
    $("#create-body").innerHTML = `<p class="muted" style="margin:0">Sur quel événement ?</p>` + mine.map((ev) =>
      `<button type="button" class="notif fav-row" data-slug="${esc(ev.slug)}" style="border:0;text-align:left;font:inherit;cursor:pointer">
        <span class="fav-thumb" style="background-image:url('${esc(fit(coverOf(ev), 80))}')"></span>
        <span><b>${esc(ev.name)}</b><small class="muted">${esc(formatDate(ev.date, ev.time))}</small></span></button>`).join("");
    $("#create-body").addEventListener("click", (ev) => { const b = ev.target.closest("[data-slug]"); if (b) publish(b.dataset.slug); });
  });
}

// Vérification de l'âge : date de naissance demandée une fois (fenêtre impossible à fermer), 15 ans minimum.
export function ageGate(minorUntil = 0) {
  if (document.getElementById("age-sheet")) return;
  // Contact et pages légales toujours accessibles (pour signaler une date erronée, lire les conditions).
  if (/^\/(contact|cgu|confidentialite|mentions-legales|securite-enfants)\b/.test(location.pathname)) return;
  if (minorUntil) return ageLocked(minorUntil);
  const max = new Date().toISOString().slice(0, 10);
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="age-sheet" role="dialog" aria-modal="true" style="z-index:130">
    <form class="card" id="age-form">
      <h2 style="margin-top:0">🎂 ${esc(tr("Votre date de naissance"))}</h2>
      <p class="muted">${esc(tr("MaFeliza est un réseau social réservé aux personnes de 15 ans et plus. Confirmez votre âge pour continuer."))}</p>
      <input type="date" id="age-date" required max="${max}" min="1900-01-01" style="width:100%">
      <p class="error" id="age-error" role="alert"></p>
      <button class="btn btn-block" type="submit">${esc(tr("Confirmer"))}</button>
    </form></div>`);
  document.getElementById("age-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const date = document.getElementById("age-date").value;
    if (!date) return;
    // Confirmation avant envoi : une faute de frappe sur l'année ne doit pas bloquer un compte.
    const b = new Date(`${date}T12:00`), n = new Date();
    const age = n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
    if (!(age >= 0 && age <= 120)) { document.getElementById("age-error").textContent = tr("Date de naissance invalide."); return; }
    const ok = await confirmSheet(tr("Vous avez {age} ans : c'est bien ça ?").replace("{age}", age), { title: formatDate(date), ok: tr("Oui, c'est exact") });
    if (!ok) return;
    try {
      await api("/api/auth/birthdate", { method: "POST", body: { date } });
      document.getElementById("age-sheet").remove();
      toast(tr("Merci ✔"));
    } catch (err) {
      if (err.data?.minor) { document.getElementById("age-sheet").remove(); return ageLocked(err.data.retryAt); }
      document.getElementById("age-error").textContent = tr(err.message);
    }
  });
}

// Date de moins de 15 ans saisie : accès verrouillé jusqu'à l'heure indiquée (nouvel essai possible ensuite),
// avec deux sorties claires : nous contacter (date erronée) ou se déconnecter.
function ageLocked(until) {
  const when = new Date(until).toLocaleString(LOCALE, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="age-sheet" role="dialog" aria-modal="true" style="z-index:130">
    <div class="card">
      <h2 style="margin-top:0">🔒 ${esc(tr("Réservé aux 15 ans et plus"))}</h2>
      <p>${esc(tr("La date de naissance indiquée correspond à moins de 15 ans : l'accès à MaFeliza n'est pas possible."))}</p>
      <p class="muted small">${esc(tr("Erreur de date ? Vous pourrez la corriger à partir du {when}, ou écrivez-nous dès maintenant.").replace("{when}", when))}</p>
      <a class="btn btn-block" href="/contact">${esc(tr("Nous contacter"))}</a>
      <button class="btn btn-light btn-block" type="button" id="age-logout" style="margin-top:8px">${esc(tr("Se déconnecter"))}</button>
    </div></div>`);
  document.getElementById("age-logout").onclick = async () => { await api("/api/auth/logout", { method: "POST" }).catch(() => {}); location.href = "/"; };
}

// Bouton profil 👤 en haut à droite : menu avec Mon profil, Mes likes (favoris) et Notifications.
async function profileMenu() {
  const bar = document.querySelector(".topbar");
  if (!bar || bar.querySelector(".me-btn")) return;
  let data, me;
  me = await api("/api/auth/me").catch(() => null);
  if (!me) return; // non connecté
  if (me.needBirth) ageGate(me.minorUntil); // vérification de l'âge (obligatoire pour un réseau social), avant tout le reste
  try { data = await api("/api/me/notifications"); } catch { return; } // compte verrouillé (âge)
  const unread = () => data.items.filter((n) => n.at > data.seen).length;
  const btn = document.createElement("button");
  btn.className = "me-btn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Mon compte");
  const name = me?.displayName || String(me?.email || "").split("@")[0];
  const initial = String(name || "").trim()[0]?.toUpperCase();
  const av = (cls) => (me?.avatar ? `<span class="me-av ${cls}" style="background-image:url('${esc(me.avatar)}')"></span>` : `<span class="me-av ${cls}">${initial ? esc(initial) : "👤"}</span>`);
  const paint = () => { btn.innerHTML = av(""); };
  // Cloche 🔔 à côté du profil : accès direct aux notifications (les likes sont dans le menu 👤).
  const bellBtn = Object.assign(document.createElement("button"), { type: "button", className: "bell" });
  bellBtn.setAttribute("aria-label", "Notifications");
  const paintBell = () => { const n = unread(); bellBtn.innerHTML = `🔔${n ? `<span class="bell-count">${n > 9 ? "9+" : n}</span>` : ""}`; };
  const paintAll = () => { paint(); paintBell(); };
  paintAll();
  bar.append(bellBtn, btn); // Messages : menu du profil ; Découvrir : recherche et onglet « Tous » de l'accueil
  bellBtn.addEventListener("click", () => { openNotifs(data); data.seen = Date.now(); paintAll(); });

  btn.addEventListener("click", () => {
    const n = unread();
    document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="me-sheet" role="dialog" aria-modal="true">
      <div class="card me-menu">
        <button type="button" class="me-x" data-me="close" aria-label="Fermer">✕</button>
        <div class="me-head"><button type="button" class="me-edit-av" data-me="avatar" aria-label="Changer d'avatar">${av("big")}<span class="me-pen">✏️</span></button><button type="button" class="me-edit-name" data-me="name"><b>${esc(name || "Mon compte")}</b> <span class="me-pen-txt">✏️</span></button></div>
        <p class="me-sec">Mon espace</p>
        <a class="me-row" href="/profil"><span>👤</span>Mon profil<i>›</i></a>
        <button type="button" class="me-row" data-me="likes"><span>❤️</span>Mes favoris<i>›</i></button>
        <button type="button" class="me-row" data-me="reels"><span>🎬</span>${esc(tr("Mes réels"))}<i>›</i></button>
        <a class="me-row" href="/messages"><span>💬</span>Messages<i>›</i></a>
        <a class="me-row" href="/cameraman"><span>🎥</span>Espace caméraman<i>›</i></a>
        <p class="me-sec">Paramètres et aide</p>
        <a class="me-row" href="/reglages"><span>⚙️</span>Réglages<i>›</i></a>
        ${me?.isAdmin ? '<a class="me-row" href="/admin"><span>🛠️</span>Administration<i>›</i></a>' : ""}
        <a class="me-row" href="/contact"><span>✉️</span>Nous contacter<i>›</i></a>
        <button type="button" class="me-row me-logout" data-me="logout"><span>🚪</span>Se déconnecter<i>›</i></button>
        <button type="button" class="me-row me-logout" data-me="logout-all"><span>📵</span>Déconnecter tous mes appareils<i>›</i></button>
        <button type="button" class="me-row me-logout" data-me="delete"><span>🗑️</span>Supprimer mon compte<i>›</i></button>
        <button class="btn btn-light btn-block" type="button" data-me="close" style="margin-top:10px">Fermer</button>
      </div></div>`);
    const sheet = $("#me-sheet");
    sheet.addEventListener("click", (e) => {
      const act = e.target.closest("[data-me]")?.dataset.me;
      if (e.target === sheet || act === "close") sheet.remove();
      if (act === "likes") { sheet.remove(); openFavs(); }
      if (act === "reels") { sheet.remove(); openMyReels(); }
      if (act === "avatar") { sheet.remove(); pickAvatar(me?.avatar, (p) => { me = { ...me, avatar: p.avatar }; paint(); }); }
      if (act === "name") { sheet.remove(); editName(name, (p) => { me = { ...me, displayName: p.name }; location.reload(); }); }
      if (act === "delete") { sheet.remove(); deleteAccount(); }
      if (act === "logout") {
        sheet.remove();
        confirmSheet("Se déconnecter de MaFeliza ?", { ok: "🚪 Se déconnecter" }).then((yes) => {
          if (!yes) return;
          try { localStorage.removeItem("em-dash"); } catch { /* ignoré */ }
          api("/api/auth/logout", { method: "POST" }).catch(() => {}).finally(() => location.replace("/"));
        });
      }
      // Téléphone perdu, compte utilisé ailleurs : ferme toutes les sessions (celle-ci comprise).
      if (act === "logout-all") {
        sheet.remove();
        confirmSheet(tr("Vous serez déconnecté sur tous vos téléphones, tablettes et ordinateurs, y compris celui-ci."), { ok: `📵 ${tr("Tout déconnecter")}`, danger: true }).then((yes) => {
          if (!yes) return;
          try { localStorage.removeItem("em-dash"); } catch { /* ignoré */ }
          api("/api/auth/logout", { method: "POST", body: { all: true } }).catch(() => {}).finally(() => location.replace("/"));
        });
      }
    });
  });
}

// 🎬 Mes réels : liste avec suppression.
async function openMyReels() {
  const list = await api("/api/reels/mine").catch(() => []);
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="my-reels" role="dialog" aria-modal="true"><div class="card">
    <h2 style="margin-top:0">🎬 ${esc(tr("Mes réels"))}</h2>
    <div class="my-reels">${list.map((r) => `<div class="my-reel" data-id="${esc(r.id)}">
      ${r.thumb ? `<video src="${esc(r.src)}" poster="${esc(r.thumb)}" muted playsinline preload="none"></video>` : `<video src="${esc(r.src)}#t=0.3" muted playsinline preload="metadata"></video>`}
      <span>${esc(r.caption || "")}<small class="my-reel-vis ${r.private ? "is-private" : ""}">${r.private ? `🔒 ${esc(tr("Privé"))}` : `🌍 ${esc(tr("Public"))}`}</small></span>
      <div class="my-reel-acts"><button type="button" class="btn btn-light btn-sm" data-vis="${r.private ? "public" : "private"}">${r.private ? `🌍 ${esc(tr("Rendre public"))}` : `🔒 ${esc(tr("Rendre privé"))}`}</button>
      <button type="button" class="btn btn-danger btn-sm" data-del>${esc(tr("Supprimer"))}</button></div></div>`).join("")
      || `<p class="muted">${esc(tr("Aucun réel pour le moment. Créer → Un réel."))}</p>`}</div>
    <button class="btn btn-light btn-block" type="button" data-close>${esc(tr("Fermer"))}</button></div></div>`);
  const sheet = $("#my-reels");
  sheet.addEventListener("click", async (e) => {
    if (e.target === sheet || e.target.closest("[data-close]")) return sheet.remove();
    const vis = e.target.closest("[data-vis]");
    if (vis) {
      const priv = vis.dataset.vis === "private", r = vis.closest(".my-reel");
      await api(`/api/reels/${encodeURIComponent(r.dataset.id)}`, { method: "PATCH", body: { private: priv } }).then(() => {
        r.querySelector(".my-reel-vis").className = `my-reel-vis ${priv ? "is-private" : ""}`;
        r.querySelector(".my-reel-vis").textContent = priv ? `🔒 ${tr("Privé")}` : `🌍 ${tr("Public")}`;
        vis.dataset.vis = priv ? "public" : "private";
        vis.textContent = priv ? `🌍 ${tr("Rendre public")}` : `🔒 ${tr("Rendre privé")}`;
        toast(priv ? tr("Réel privé : visible seulement par vous") : tr("Réel public : visible par tous dans Réels"));
      }, (err) => toast(err.message));
      return;
    }
    const row = e.target.closest("[data-del]")?.closest(".my-reel");
    if (row && await confirmSheet(tr("Supprimer ce réel ?"), { ok: `🗑️ ${tr("Supprimer")}`, danger: true })) {
      await api(`/api/reels/${encodeURIComponent(row.dataset.id)}`, { method: "DELETE" }).then(() => { row.remove(); toast(tr("Réel supprimé")); }, (err) => toast(err.message));
    }
    const vid = e.target.closest(".my-reel video");
    if (vid) vid.paused ? vid.play().catch(() => {}) : vid.pause();
  });
}

// Choix de l'avatar : 16 avatars MaFeliza ou sa propre photo. onDone(profil mis à jour).
export const AVATARS = ["alliances", "mariee", "marie", "bouquet", "gateau", "champagne", "ballon", "fete", "bebe", "diplome", "colombe", "fleur", "coeur", "papillon", "photo", "etoile"];
export function pickAvatar(current, onDone) {
  const save = async (avatar, msg) => {
    try { const p = await api("/api/me/profile", { method: "PUT", body: { avatar } }); toast(msg); onDone?.(p); }
    catch (err) { toast(err.message); }
  };
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="av-sheet" role="dialog" aria-modal="true">
    <div class="card"><h2 style="margin-top:0;text-align:center">Choisissez votre avatar</h2>
      <div class="av-grid">${AVATARS.map((a) => `<button type="button" data-av="/img/avatars/${a}.svg"><img src="/img/avatars/${a}.svg" alt=""></button>`).join("")}</div>
      <label class="btn btn-block" style="margin-top:14px">📷 Utiliser ma photo<input type="file" accept="image/*" hidden id="av-file"></label>
      ${current ? '<button class="btn btn-light btn-block" type="button" data-act="none" style="margin-top:8px">Retirer la photo</button>' : ""}
      <button class="btn btn-light btn-block" type="button" data-act="close" style="margin-top:8px">Fermer</button></div></div>`);
  const sheet = $("#av-sheet");
  sheet.querySelector("#av-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    sheet.remove();
    if (file) save(await resizeImage(file, 400), "Photo de profil mise à jour");
  });
  sheet.addEventListener("click", (ev) => {
    const av = ev.target.closest("[data-av]")?.dataset.av;
    const act = ev.target.closest("[data-act]")?.dataset.act;
    if (av) { sheet.remove(); save(av, "Avatar mis à jour ✨"); }
    else if (act === "none") { sheet.remove(); save(null, "Photo retirée"); }
    else if (act === "close" || ev.target === sheet) sheet.remove();
  });
}

// Changer son pseudo (nom affiché). onDone(profil mis à jour).
export async function editName(current, onDone) {
  const name = prompt("Votre pseudo (affiché à vos amis) :", current || "");
  if (name === null || !name.trim()) return;
  try { const p = await api("/api/me/profile", { method: "PUT", body: { displayName: name.trim() } }); toast("Pseudo enregistré"); onDone?.(p); }
  catch (err) { toast(err.message); }
}

// ❤️ Mes likes : événements mis en favoris.
export async function openFavs() {
  const favs = await api("/api/me/favorites").catch(() => []);
  // Favori sans accès (privé / sur invitation) : pas d'ouverture de la page, seulement le message qui explique comment entrer.
  const rows = favs.map((ev) => `<a class="notif fav-row" href="${ev.slug && !ev.locked ? esc(eventUrl(ev.slug)) : "#"}" ${!ev.locked && ev.slug ? "" : ev.visibility === "private" ? "data-private-only" : "data-invite-only"}>
    <span class="fav-thumb" style="background-image:url('${esc(fit(coverOf(ev), 80))}')"></span>
    <span><b>${esc(ev.name)}</b><small class="muted">${esc(formatDate(ev.date, ev.time))}</small></span></a>`).join("");
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="fav-sheet" role="dialog" aria-modal="true">
    <div class="card"><h2 style="margin-top:0;text-align:center">❤️ Mes favoris</h2>
      <div class="notif-list">${rows || '<p class="muted" style="text-align:center">Touchez ♡ sur la page d\'un événement pour le retrouver ici.</p>'}</div>
      <button class="btn btn-light btn-block" type="button" id="fav-close">Fermer</button></div></div>`);
  const sheet = $("#fav-sheet");
  sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.id === "fav-close") sheet.remove(); });
}

const notifText = (t) => translateNotif(t, lang);

// 🔔 Notifications du compte (messages, livre d'or, réponses, lives…).
function openNotifs(data) {
  api("/api/me/notifications/read", { method: "POST" }).catch(() => {});
  const when = (t) => new Date(t).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const row = (n) => `<div class="notif-swipe" data-at="${n.at}"><button type="button" class="notif-del" aria-label="Supprimer">🗑</button>
    <a class="notif ${n.at > data.seen ? "new" : ""}" href="${esc(n.url.startsWith("/") ? n.url : "/dashboard")}">
    <b>${esc(notifText(n.title))}</b>${n.body ? `<span>${esc(notifText(n.body))}</span>` : ""}<small class="muted">${when(n.at)}</small></a></div>`;
  const empty = '<p class="muted">Aucune notification pour le moment.</p>';
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="notif-sheet" role="dialog" aria-modal="true">
    <div class="card"><h2 style="margin-top:0">🔔 Notifications</h2>
      <p class="muted small notif-tip" ${data.items.length ? "" : "hidden"}>Glissez une notification vers la gauche pour la supprimer.</p>
      <div class="notif-list">${data.items.map(row).join("") || empty}</div>
      <button class="btn btn-ghost btn-block" type="button" id="notif-clear" ${data.items.length ? "" : "hidden"}>Tout effacer</button>
      <button class="btn btn-light btn-block" type="button" id="notif-close" style="margin-top:10px">Fermer</button></div></div>`);
  const sheet = $("#notif-sheet");
  const remove = async (el) => {
    const at = el.dataset.at;
    el.classList.add("gone");
    setTimeout(() => { el.remove(); if (!sheet.querySelector(".notif-swipe")) sheet.querySelector(".notif-list").innerHTML = empty; }, 250);
    data.items = data.items.filter((n) => String(n.at) !== at);
    api(`/api/me/notifications/${encodeURIComponent(at)}`, { method: "DELETE" }).catch(() => {});
  };
  sheet.addEventListener("click", async (e) => {
    if (e.target === sheet || e.target.id === "notif-close") return sheet.remove();
    if (e.target.closest(".notif-del")) return remove(e.target.closest(".notif-swipe"));
    if (e.target.id === "notif-clear" && confirm("Effacer toutes les notifications ?")) {
      data.items = [];
      sheet.querySelector(".notif-list").innerHTML = empty;
      e.target.hidden = true;
      api("/api/me/notifications/all", { method: "DELETE" }).catch(() => {});
    }
  });
  // Glisser vers la gauche : révèle 🗑 (au-delà de la moitié, suppression directe).
  sheet.querySelectorAll(".notif-swipe").forEach((el) => {
    const a = el.querySelector(".notif");
    let x0 = null, dx = 0, moved = false;
    el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; dx = 0; moved = false; a.style.transition = "none"; el.classList.add("swiping"); }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (x0 === null) return;
      dx = Math.min(0, e.touches[0].clientX - x0);
      if (dx < -8) moved = true;
      a.style.transform = `translateX(${dx}px)`;
    }, { passive: true });
    el.addEventListener("touchend", () => {
      a.style.transition = "";
      if (dx < -el.offsetWidth / 2) return remove(el);
      a.style.transform = dx < -40 ? "translateX(-76px)" : "";
      if (dx >= -40) el.classList.remove("swiping");
      x0 = null;
    });
    a.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } });
  });
}

// Redirige vers la connexion en revenant ensuite sur la page courante.
export const goLogin = () => location.replace(`/connexion?next=${encodeURIComponent(location.pathname + location.search)}`);

// Prénom de l'invité (chat, réactions, photos) : demandé une fois puis mémorisé sur l'appareil.
// Connecté : toujours le pseudo du compte (et non un prénom saisi autrefois sur l'appareil).
export async function guestName() {
  const me = await api("/api/auth/me").catch(() => null);
  const account = (me?.displayName || String(me?.email || "").split("@")[0]).trim().slice(0, 30);
  if (account) {
    try { localStorage.setItem("em-name", account); } catch { /* ignoré */ }
    return account;
  }
  let saved = "";
  try { saved = localStorage.getItem("em-name") || ""; } catch { /* stockage indisponible */ }
  if (saved) return saved;
  return new Promise((resolve) => {
    document.body.insertAdjacentHTML("beforeend", `
      <div class="sheet" id="name-sheet" role="dialog" aria-modal="true">
        <form class="card" style="color:var(--text)">
          <h2>Votre prénom</h2>
          <p class="muted">Il s'affichera à côté de vos messages et de vos photos.</p>
          <input name="n" maxlength="30" required autocomplete="given-name" placeholder="Ex. Sophie">
          <button class="btn btn-block" style="margin-top:12px">Valider</button>
        </form>
      </div>`);
    const sheet = document.getElementById("name-sheet");
    const input = sheet.querySelector("input");
    input.focus();
    sheet.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      try { localStorage.setItem("em-name", name); } catch { /* ignoré */ }
      sheet.remove();
      resolve(name);
    });
  });
}

// --- Modération côté invité : personnes masquées sur cet appareil ---
const HIDDEN_KEY = "em-hidden";
const hiddenSet = () => { try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]")); } catch { return new Set(); } };
export const isHidden = (author) => Boolean(author) && hiddenSet().has(author);
function hide(author) {
  const set = hiddenSet();
  set.add(author);
  try { localStorage.setItem(HIDDEN_KEY, JSON.stringify([...set])); } catch { /* ignoré */ }
}

// Menu « ⋯ » d'un contenu (message, photo, mot du livre d'or).
// Invité : Signaler, Masquer cette personne. Organisateur : Supprimer, Bloquer cette personne.
export function contentMenu({ slug, kind, item, isOwner, onDelete, onChange }) {
  const base = `/api/public/${encodeURIComponent(slug)}`;
  const actions = [
    ["report", "🚩 Signaler ce contenu"],
    ...(!isOwner && item.author ? [["hide", "🙈 Masquer cette personne"]] : []),
    ...(isOwner && onDelete ? [["delete", "🗑️ Supprimer"]] : []),
    ...(isOwner && item.author ? [["block", "⛔ Bloquer cette personne"]] : []),
  ];
  document.body.insertAdjacentHTML("beforeend", `
    <div class="sheet" id="content-menu" role="dialog" aria-modal="true">
      <div class="card menu-card">
        ${actions.map(([a, label]) => `<button class="btn btn-ghost btn-block" data-a="${a}">${label}</button>`).join("")}
        <button class="btn btn-light btn-block" data-a="close">Annuler</button>
      </div>
    </div>`);
  const sheet = document.getElementById("content-menu");
  sheet.addEventListener("click", async (e) => {
    const a = e.target.dataset?.a || (e.target === sheet ? "close" : null);
    if (!a) return;
    sheet.remove();
    try {
      if (a === "report") {
        // Confirmation d'abord : dans l'appli, « Annuler » sur la question suivante renvoie un texte vide.
        if (!confirm("Signaler ce contenu à l'équipe MaFeliza ?")) return;
        const reason = (prompt("Pourquoi signalez-vous ce contenu ? (facultatif)") || "").trim();
        await api(`${base}/reports`, { method: "POST", body: { kind, itemId: item.id, reason } });
        toast("Merci, le signalement a été transmis.");
      }
      if (a === "hide") { hide(item.author); toast("Vous ne verrez plus les contenus de cette personne."); onChange?.(); }
      if (a === "delete" && confirm("Supprimer ce contenu ?")) { await onDelete(); onChange?.(); }
      if (a === "block" && confirm("Bloquer cette personne ? Ses contenus seront masqués et elle ne pourra plus publier.")) {
        await api(`${base}/blocks`, { method: "POST", body: { author: item.author } });
        toast("Personne bloquée.");
        onChange?.();
      }
    } catch (err) { toast(err.message); }
  });
}

// Affiche une photo en plein écran. `onDelete` (facultatif) ajoute un bouton de suppression,
// `onMore` (facultatif) un bouton « ⋯ » (signaler, masquer, bloquer).
export function viewPhoto(photo, onDelete, onMore) {
  document.body.insertAdjacentHTML("beforeend", `
    <div class="viewer" id="viewer" role="dialog" aria-modal="true">
      ${isVideo(photo.url)
        ? `<video src="${esc(photo.url)}" controls autoplay playsinline></video>`
        : `<img src="${esc(photo.url)}" alt="">`}
      <div class="viewer-bar">
        <span>${isVideo(photo.url) ? "🎬" : "📷"} ${esc(photo.name)}</span>
        ${onMore ? '<button class="btn btn-light btn-sm" data-more aria-label="Plus d\'actions">⋯</button>' : ""}
        ${onDelete ? '<button class="btn btn-danger btn-sm" data-del>Supprimer</button>' : ""}
        <button class="btn btn-light btn-sm" data-close>Fermer</button>
      </div>
    </div>`);
  const viewer = document.getElementById("viewer");
  viewer.addEventListener("click", async (e) => {
    if (e.target.matches("[data-more]")) { viewer.remove(); onMore(); return; }
    if (e.target.matches("[data-del]")) {
      if (!confirm("Supprimer cette photo ?")) return;
      await onDelete();
      viewer.remove();
    } else if (e.target.matches("[data-close]") || e.target === viewer) viewer.remove();
  });
}

// --- Vidéos courtes (stories, photos du live, livre d'or) ---
export const MAX_VIDEO_SECONDS = 30;
export const isVideo = (url) => /\.(mp4|mov|webm)(\?|#|$)/i.test(url || "");

// Durée d'une vidéo locale (en secondes), lue sans l'envoyer.
function videoDuration(file) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); resolve(v.duration); };
    v.onerror = () => resolve(0);
    v.src = URL.createObjectURL(file);
  });
}

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(new Error("Vidéo illisible."));
  r.readAsDataURL(file);
});

// Envoie une vidéo courte : directement vers le stockage (Supabase) si possible, sinon via l'API.
// Renvoie les champs à joindre à la requête ({ videoUrl } ou { video }).
export async function uploadVideo(slug, file) {
  const duration = await videoDuration(file);
  if (duration > MAX_VIDEO_SECONDS + 0.5) throw new Error(`Vidéo trop longue (${MAX_VIDEO_SECONDS} secondes maximum).`);
  const type = (file.type || "video/mp4").split(";")[0].trim(); // sans « ;codecs=… » (iPhone)
  if (file.type !== type) file = new File([file], file.name || "video.mp4", { type }); // type propre aussi pour l'envoi direct
  const target = await api(`/api/public/${encodeURIComponent(slug)}/upload-url`, { method: "POST", body: { type, size: file.size } });
  if (target.mode === "direct") {
    const res = await fetch(target.uploadUrl, { method: "PUT", headers: { "Content-Type": type }, body: file })
      .catch(() => { throw new Error("Connexion interrompue pendant l'envoi de la vidéo, réessayez (Wi-Fi conseillé)."); });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error
      || (res.status === 413 ? "Vidéo trop lourde (50 Mo max)." : `Envoi de la vidéo impossible (${res.status}), réessayez.`));
    return { videoUrl: target.publicUrl || (await res.json().catch(() => ({}))).publicUrl };
  }
  if (file.size > 4 * 1024 * 1024) throw new Error("Vidéo trop lourde (4 Mo maximum).");
  return { video: await readAsDataUrl(file) };
}

// Application : galerie du téléphone (plusieurs photos / vidéos), envoi en arrière-plan qui continue appli fermée.
// Se termine quand tout est envoyé (la page se met alors à jour) ; l'envoi continue même si on quitte la page.
// Appli : prendre une photo, filmer ou choisir dans la galerie.
function pickSource() {
  return new Promise((resolve, reject) => {
    const sheet = document.createElement("div");
    sheet.className = "src-sheet";
    sheet.innerHTML = `<div class="src-box"><button data-s="photo">📷 ${tr("Prendre une photo")}</button><button data-s="video">🎥 ${tr("Filmer une vidéo")}</button><button data-s="gallery">🖼️ ${tr("Choisir dans la galerie")}</button><button data-s="" class="src-cancel">${tr("Annuler")}</button></div>`;
    sheet.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b && e.target !== sheet) return;
      sheet.remove();
      b?.dataset.s ? resolve(b.dataset.s) : reject(new Error("canceled"));
    });
    document.body.append(sheet);
  });
}

async function nativeUpload(slug) {
  // Appareil photo depuis l'appli 1.0.9 ; avant, galerie seule.
  const source = older(await appVersion(), "1.0.9") ? "gallery" : await pickSource();
  const name = await guestName();
  const { token, url } = await api(`/api/public/${encodeURIComponent(slug)}/upload-token`, { method: "POST", body: { name } });
  return new Promise((resolve, reject) => {
    window.mafelizaUploadCanceled = () => reject(new Error("canceled"));
    window.mafelizaUploadQueued = ({ queued, skipped }) => {
      if (skipped) toast(tr("Certains fichiers ne sont pas acceptés (format ou plus de 50 Mo)."));
      if (queued) toast(`${tr("Envoi en cours")} : ${queued} 📤`);
    };
    window.mafelizaUploadProgress = ({ done, failed, total }) => toast(`${tr("Envoi des photos")} ${done + failed}/${total}`);
    window.mafelizaUploadFinished = ({ done, failed }) => {
      if (failed) toast(tr("Une photo n'a pas pu être envoyée"));
      done ? resolve({ native: true, done }) : reject(new Error("failed"));
    };
    const labels = Object.fromEntries(["Envoi des photos", "Photos envoyées ✔", "Une photo n'a pas pu être envoyée"].map((k) => [k, tr(k)]));
    window.MaFelizaUpload.postMessage(JSON.stringify({ url: location.origin + url, token, labels, source }));
  });
}

// Choisit une photo ou une vidéo courte et l'envoie comme média d'invité. Renvoie le média créé.
export function pickAndUploadPhoto(slug, { story = false } = {}) {
  if (!story && window.MaFelizaUpload?.postMessage) return nativeUpload(slug).catch((err) => { if (!/^(canceled|failed)$/.test(err.message)) toast(err.message); throw err; });
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: "image/*,video/*" });
    input.addEventListener("change", async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const name = await guestName();
        const media = file.type.startsWith("video/")
          ? (toast("Envoi de la vidéo…"), await uploadVideo(slug, file))
          : (toast("Envoi de la photo…"), { image: await resizeImage(file, 1280) });
        // Story : légende facultative (affichée sur la story).
        const caption = story ? (prompt("Ajouter une légende ? (facultatif)") || "").trim().slice(0, 120) : "";
        resolve(await api(`/api/public/${encodeURIComponent(slug)}/photos`, { method: "POST", body: { name, ...media, ...(story && { story: true, caption }) } }));
      } catch (err) {
        toast(err.message);
        reject(err);
      }
    });
    input.click();
  });
}

// --- Cookies et traceurs ---
// Cookies strictement nécessaires (session, accès aux événements privés) : toujours actifs.
// Mesure d'audience (Google Analytics) : chargée uniquement après accord explicite.
const CONSENT_KEY = "em-consent";

const readConsent = () => { try { return localStorage.getItem(CONSENT_KEY); } catch { return "refused"; } };

// Identifiant GA4 fourni par le serveur (variable GA_MEASUREMENT_ID) ; rien n'est chargé sans lui.
async function loadAnalytics() {
  if (window.gtag || inAppView()) return; // application : aucune mesure d'audience tierce
  const { gaId: GA_ID, metaPixelId } = await fetch("/api/config").then((r) => r.json()).catch(() => ({}));
  if (metaPixelId) loadMetaPixel(metaPixelId);
  if (!GA_ID) return;
  const script = Object.assign(document.createElement("script"), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${GA_ID}` });
  document.head.append(script);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { anonymize_ip: true });
}

// 📣 Pixel Meta (publicités Facebook / Instagram) : chargé seulement après « Accepter » sur le bandeau cookies,
// jamais dans l'appli. Mesure les visites et les créations d'événement (pour les campagnes publicitaires).
function loadMetaPixel(id) {
  if (window.fbq) return;
  const f = window.fbq = function fbq() { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
  window._fbq = f; f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
  document.head.append(Object.assign(document.createElement("script"), { async: true, src: "https://connect.facebook.net/en_US/fbevents.js" }));
  window.fbq("init", id);
  window.fbq("track", "PageView");
}
// Événement publicitaire (« Lead » = événement créé…) : envoyé seulement si le pixel est chargé (consentement donné).
export const trackAd = (name, data) => { try { window.fbq?.("track", name, data); } catch { /* ignoré */ } };

export function cookieBanner() {
  document.getElementById("cookie-banner")?.remove();
  document.body.insertAdjacentHTML("beforeend", `
    <div class="cookie-banner" id="cookie-banner" role="dialog" aria-label="Cookies">
      <p><b>🍪 Cookies</b> — Nous utilisons des cookies indispensables au fonctionnement du site (connexion, accès aux événements privés) et, avec votre accord, des cookies de mesure d'audience et de publicité (Google, Meta). <a href="/confidentialite#cookies">En savoir plus sur les cookies</a></p>
      <div class="row"><button class="btn btn-ghost btn-sm" data-consent="refused">Refuser</button><button class="btn btn-sm" data-consent="accepted">Accepter</button></div>
    </div>`);
  document.getElementById("cookie-banner").addEventListener("click", (e) => {
    const choice = e.target.dataset.consent;
    if (!choice) return;
    try { localStorage.setItem(CONSENT_KEY, choice); } catch { /* ignoré */ }
    document.getElementById("cookie-banner").remove();
    if (choice === "accepted") loadAnalytics();
  });
}

if (readConsent() === "accepted") loadAnalytics();

else if (!readConsent() && !inAppView()) addEventListener("DOMContentLoaded", cookieBanner);

// Statistiques de fréquentation MaFeliza (sans cookie, rien d'identifiant) : une page vue par chargement.
try {
  if (!sessionStorage.getItem(`hit:${location.pathname}`)) {
    sessionStorage.setItem(`hit:${location.pathname}`, "1");
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* ancien navigateur */ }
    const body = JSON.stringify({ path: location.pathname, ref: document.referrer, lang, tz });
    navigator.sendBeacon?.("/api/hit", new Blob([body], { type: "application/json" })) || fetch("/api/hit", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
  }
  // Signe de vie dès l'ouverture puis toutes les 30 s tant que la page est visible : compteur « en ligne maintenant ».
  const alive = () => { if (!document.hidden) fetch("/api/hit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ping: 1, path: location.pathname + (location.pathname === "/live" ? location.search : "") }), keepalive: true }).catch(() => {}); };
  alive(); setInterval(alive, 30_000); document.addEventListener("visibilitychange", alive);
} catch { /* statistiques facultatives */ }
// Tout lien [data-cookies] rouvre le choix.
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-cookies]")) { e.preventDefault(); cookieBanner(); }
});

// --- Partage : WhatsApp, Facebook, Instagram, SMS, email, copie, partage natif ---
// image (facultatif) : fonction qui partage l'image du faire-part (bouton « Image du faire-part »).
// Facebook ne garde que le lien : il affiche alors la carte de l'événement (aperçu généré par le serveur).
// Code d'invitation tapé dans une recherche (6 caractères) : ouvre directement l'événement. Vrai si trouvé.
export async function openByCode(text) {
  const code = String(text || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return false;
  try { const { slug } = await api("/api/public/join", { method: "POST", body: { code } }); location.href = `/e/${encodeURIComponent(slug)}`; return true; }
  catch { return false; }
}

// Logos blancs des services de partage (dessinés en SVG, sans dépendance externe).
const SVG = (d, extra = "") => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" ${extra}>${d}</svg>`;
const SHARE_LOGOS = {
  WhatsApp: SVG('<path fill="#fff" d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.4 5 5.2-1.4A9.8 9.8 0 1 0 12 2.2zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-3-.2-.3A8 8 0 1 1 12 20z"/><path fill="#fff" d="M16.4 14.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.2-.2-.5-.3z"/>'),
  Facebook: SVG('<path fill="#fff" d="M13.6 21.5v-8.1h2.7l.4-3.2h-3.1V8.2c0-.9.3-1.5 1.6-1.5h1.6V3.8a22 22 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.4H7.7v3.2h2.7v8.1z"/>'),
  SMS: SVG('<path fill="#fff" d="M12 3C6.5 3 2 6.7 2 11.2c0 2.6 1.5 4.9 3.8 6.4L5 21l3.9-2.2c1 .3 2 .4 3.1.4 5.5 0 10-3.7 10-8.2S17.5 3 12 3z"/>'),
  Email: SVG('<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="#fff" stroke-width="2"/><path d="m3.8 6.5 8.2 6.3 8.2-6.3" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'),
  Instagram: SVG('<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="#fff"/>'),
};
export function shareSheet({ title, text, url, image, story }) {
  text = tr(text); title = tr(title);
  if (isNativeApp && !image) { nativeShare({ title, text, url }); return; } // application : feuille de partage du téléphone
  const msg = `${text} ${url}`;
  const enc = encodeURIComponent;
  const links = [
    ["WhatsApp", "#25D366", `https://wa.me/?text=${enc(msg)}`],
    ["Facebook", "#1877F2", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ["SMS", "#34C759", `sms:?&body=${enc(msg)}`],
    ["Email", "#6e6873", `mailto:?subject=${enc(title)}&body=${enc(msg)}`],
  ];
  document.body.insertAdjacentHTML("beforeend", `
    <div class="sheet" id="share-sheet" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div class="card">
        <h2 id="share-title" style="font-size:1.1rem">Partager</h2>
        <div class="share-grid">
          ${links.map(([n, c, href]) => `<a class="share-opt" href="${esc(href)}" target="_blank" rel="noopener"><i style="background:${c}">${SHARE_LOGOS[n] || n[0]}</i>${n}</a>`).join("")}
          ${image ? `<button class="share-opt" data-s="image"><i style="background:linear-gradient(135deg,#fd1a85,#c60bd2)">🖼</i>${esc(tr("Image du faire-part"))}</button>` : ""}
          ${story ? `<button class="share-opt" data-s="story"><i style="background:linear-gradient(135deg,#feda75,#d62976,#4f5bd5)">📱</i>${esc(tr("Format story (Instagram, WhatsApp)"))}</button>` : ""}
          <button class="share-opt" data-s="instagram"><i style="background:linear-gradient(45deg,#f58529,#dd2a7b,#8134af)">${SHARE_LOGOS.Instagram}</i>Instagram</button>
          <button class="share-opt" data-s="copy"><i style="background:var(--primary)">🔗</i>Copier le lien</button>
          ${navigator.share || isNativeApp || appShare() ? '<button class="share-opt" data-s="native"><i style="background:#1d1a20">⋯</i>Plus…</button>' : ""}
        </div>
        <button class="btn btn-light btn-block" data-s="close" style="margin-top:12px">Fermer</button>
      </div>
    </div>`);
  const sheet = document.getElementById("share-sheet");
  sheet.addEventListener("click", async (e) => {
    const s = e.target.closest("[data-s]")?.dataset.s || (e.target === sheet ? "close" : null);
    if (e.target.closest("a.share-opt")) return sheet.remove();
    if (!s) return;
    sheet.remove();
    // Instagram n'accepte pas de lien pré-rempli : on copie le message à coller en story ou en message.
    if (s === "instagram") copy(msg, "Message copié : collez-le dans Instagram");
    if (s === "copy") copy(url, "Lien copié !");
    if (s === "native") isNativeApp ? nativeShare({ title, text, url }) : share({ title, text, url });
    if (s === "image") image();
    if (s === "story") story();
  });
}

// URL de l'image QR code d'un lien.
export const qrUrl = (link) => `/api/qr?data=${encodeURIComponent(link)}`;

// Exemple de lien affiché dans les champs « caméra », selon la plateforme choisie par l'administration.
export const livePlaceholder = () => fetch("/api/config").then((r) => r.json())
  .then((c) => (c.defaultLivePlatform === "twitch" ? "https://twitch.tv/votre-chaine" : "https://youtube.com/live/…"))
  .catch(() => "https://youtube.com/live/…");

// Replay : le live d'un événement reste visible 15 jours après la date de l'événement.
export const REPLAY_DAYS = 15;
export function liveState(ev) {
  const today = new Date().toISOString().slice(0, 10);
  if (ev.date >= today) return "live";
  if (ev.replayDeleted) return "expired";
  // Replay retiré par l'organisateur : invisible pour les invités.
  if (ev.replayOnline === false && !ev.isOwner) return "pending";
  const end = new Date(`${ev.date}T00:00`);
  end.setDate(end.getDate() + (ev.replayDays || REPLAY_DAYS) + 1);
  return Date.now() < end ? "replay" : "expired";
}

// Erreurs JavaScript : remontées au serveur (suivi des erreurs), 5 par page au maximum.
let reported = 0;
const reportClientError = (message, stack) => {
  if (reported++ >= 5 || !message) return;
  const body = JSON.stringify({ message: String(message).slice(0, 300), stack: String(stack || "").slice(0, 3000), url: location.href });
  try { navigator.sendBeacon?.("/api/client-error", new Blob([body], { type: "application/json" })) || fetch("/api/client-error", { method: "POST", headers: { "Content-Type": "application/json" }, body }); } catch { /* ignoré */ }
};
addEventListener("error", (e) => reportClientError(e.message, e.error?.stack));
addEventListener("unhandledrejection", (e) => reportClientError(e.reason?.message || String(e.reason), e.reason?.stack));

// Notifications push : abonnement de cet appareil (service worker + clé VAPID du serveur).
export async function enablePush() {
  // Application iPhone / Android : notifications natives (autorisation du téléphone, ou ses réglages si refusées).
  if (window.MaFelizaPush?.postMessage) { window.MaFelizaPush.postMessage("settings"); return "native"; }
  const { vapidPublicKey } = await fetch("/api/config").then((r) => r.json());
  if (!vapidPublicKey) throw new Error("Les notifications ne sont pas encore activées sur la plateforme.");
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("Notifications indisponibles ici. Sur iPhone : Partager → « Sur l'écran d'accueil », puis ouvrez MaFeliza depuis l'icône.");
  }
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications refusées dans les réglages du téléphone.");
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(vapidPublicKey.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  await api("/api/push/subscribe", { method: "POST", body: { subscription: sub.toJSON() } });
}
export const pushState = () => (window.MaFelizaPush?.postMessage ? (window.mafelizaPushOn ? "granted" : "default")
  : typeof Notification === "undefined" ? "unsupported" : Notification.permission);

// Temps réel : appelle `onPing` dès qu'un signal arrive sur `topic` (Supabase Realtime, si activé).
// Renvoie vrai si l'abonnement est actif (la page peut alors espacer ses rafraîchissements).
let realtimeClient;
export async function onRealtime(topic, onPing) {
  try {
    const { realtime } = await fetch("/api/config").then((r) => r.json());
    if (!realtime) return false;
    realtimeClient ||= (await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")).createClient(realtime.url, realtime.key);
    realtimeClient.channel(topic).on("broadcast", { event: "ping" }, onPing).subscribe();
    return true;
  } catch {
    return false;
  }
}

// --- Lecteur de stories plein écran (façon Instagram) ---
// items : [{ url, name, caption, createdAt }] ; appui à droite = suivante, à gauche = précédente ; 5 s par photo.
export function openStories(items, { start = 0, title = "", onDelete, slug = "" } = {}) {
  if (!items.length) return;
  document.getElementById("story-viewer")?.remove();
  document.body.insertAdjacentHTML("beforeend", `
    <div class="story-viewer" id="story-viewer" role="dialog" aria-modal="true" aria-label="Stories">
      <div class="sv-bars">${items.map(() => "<i><b></b></i>").join("")}</div>
      <div class="sv-head"><span class="sv-who"></span><button class="sv-close" aria-label="Fermer">✕</button></div>
      <div class="sv-media"></div>
      <p class="sv-caption"></p>
      ${onDelete ? '<button class="sv-del" aria-label="Supprimer la story">🗑️</button>' : ""}
      <div class="sv-react">${["❤️", "😂", "😍", "👏", "🔥", "😮"].map((e) => `<button type="button" data-react-story="${e}" aria-label="Réagir ${e}">${e}<small></small></button>`).join("")}<button type="button" class="sv-com-btn" aria-label="Commentaires">💬<small></small></button></div>
      <div class="sv-comments hidden"><div class="sv-com-list"></div>
        <form class="sv-com-form"><input maxlength="300" placeholder="Écrire un commentaire…" aria-label="Commentaire"><button class="btn btn-sm">Envoyer</button></form>
        <button type="button" class="sv-com-close btn btn-ghost btn-sm">Fermer</button></div>
      <button class="sv-prev" aria-label="Story précédente"></button><button class="sv-next" aria-label="Story suivante"></button>
    </div>`);
  const root = document.getElementById("story-viewer");
  const bars = [...root.querySelectorAll(".sv-bars b")];
  let i = start, timer, video;
  document.body.style.overflow = "hidden";
  const close = () => { clearTimeout(timer); root.remove(); document.body.style.overflow = ""; };
  const show = (n) => {
    clearTimeout(timer);
    if (n < 0) n = 0;
    if (n >= items.length) return close();
    i = n;
    const it = items[i];
    bars.forEach((b, k) => { b.style.transition = "none"; b.style.width = k < i ? "100%" : "0%"; });
    root.querySelector(".sv-who").innerHTML = `<b>${esc(it.name)}</b> <span>${title ? `${esc(title)} · ` : ""}${relAgo(it.createdAt)}</span>`;
    root.querySelector(".sv-caption").textContent = it.caption || "";
    paintReactions(it);
    const media = root.querySelector(".sv-media");
    const run = (ms) => {
      requestAnimationFrame(() => { bars[i].style.transition = `width ${ms}ms linear`; bars[i].style.width = "100%"; });
      timer = setTimeout(() => show(i + 1), ms);
    };
    if (isVideo(it.url)) {
      media.innerHTML = `<video src="${esc(it.url)}" autoplay playsinline></video>`;
      video = media.querySelector("video");
      video.onloadedmetadata = () => run(Math.min(30, video.duration || 10) * 1000);
      video.onerror = () => run(3000);
    } else {
      media.innerHTML = `<img src="${esc(it.url)}" alt="">`;
      run(5000);
    }
  };
  // Réactions : compteur sous chaque emoji, petit envol de l'emoji touché, envoi au serveur.
  function paintReactions(it) {
    for (const b of root.querySelectorAll("[data-react-story]")) b.querySelector("small").textContent = it.reactions?.[b.dataset.reactStory] || "";
    root.querySelector(".sv-com-btn small").textContent = it.comments?.length || "";
  }
  // Commentaires : le panneau met la story en pause ; à la fermeture, elle reprend.
  const panel = root.querySelector(".sv-comments");
  const paintComments = (it) => {
    panel.querySelector(".sv-com-list").innerHTML = (it.comments || []).map((c) => `<p><b>${esc(c.name)}</b> ${esc(c.text)}${onDelete ? ` <button type="button" data-del-com="${esc(c.id)}" aria-label="Retirer">✕</button>` : ""}</p>`).join("")
      || `<p class="muted">${t("Aucun commentaire. Soyez le premier !")}</p>`;
    panel.querySelector(".sv-com-list").scrollTop = 1e6;
  };
  root.querySelector(".sv-com-btn").addEventListener("click", () => {
    clearTimeout(timer); video?.pause?.();
    const w = getComputedStyle(bars[i]).width; bars[i].style.transition = "none"; bars[i].style.width = w; // barre figée pendant la lecture
    paintComments(items[i]); panel.classList.remove("hidden");
  });
  panel.querySelector(".sv-com-close").addEventListener("click", () => { panel.classList.add("hidden"); show(i); });
  panel.querySelector(".sv-com-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = panel.querySelector("input"), it = items[i], where = it?.slug || slug;
    const text = input.value.trim();
    if (!text || !where) return;
    let name = "";
    try { name = localStorage.getItem("em-name") || ""; } catch { /* stockage indisponible */ }
    try {
      it.comments = await api(`/api/public/${encodeURIComponent(where)}/stories/${it.id}/comments`, { method: "POST", body: { text, name } });
      input.value = ""; paintComments(it); paintReactions(it);
    } catch (err) { toast(err.message); }
  });
  panel.querySelector(".sv-com-list").addEventListener("click", async (e) => {
    const cid = e.target.closest("[data-del-com]")?.dataset.delCom;
    const it = items[i], where = it?.slug || slug;
    if (!cid || !where) return;
    try { it.comments = await api(`/api/public/${encodeURIComponent(where)}/stories/${it.id}/comments/${encodeURIComponent(cid)}`, { method: "DELETE" }); paintComments(it); paintReactions(it); }
    catch (err) { toast(err.message); }
  });
  root.querySelector(".sv-react").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-react-story]");
    const it = items[i];
    const where = it?.slug || slug;
    if (!btn || !where) return;
    const emoji = btn.dataset.reactStory;
    const fly = document.createElement("span");
    fly.className = "sv-fly"; fly.textContent = emoji;
    fly.style.left = `${btn.getBoundingClientRect().left + 8}px`;
    root.append(fly); setTimeout(() => fly.remove(), 1200);
    it.reactions = { ...(it.reactions || {}), [emoji]: (it.reactions?.[emoji] || 0) + 1 };
    paintReactions(it);
    try { it.reactions = await api(`/api/public/${encodeURIComponent(where)}/stories/${it.id}/react`, { method: "POST", body: { emoji, name: (() => { try { return localStorage.getItem("em-name") || ""; } catch { return ""; } })() } }); paintReactions(it); }
    catch (err) { toast(err.message); }
  });
  root.querySelector(".sv-close").onclick = close;
  root.querySelector(".sv-prev").onclick = () => show(i - 1);
  root.querySelector(".sv-next").onclick = () => show(i + 1);
  root.querySelector(".sv-del")?.addEventListener("click", async () => {
    if (!confirm("Supprimer cette story ?")) return;
    try { await onDelete(items[i]); items.splice(i, 1); root.querySelector(".sv-bars").lastChild?.remove(); bars.pop(); items.length ? show(Math.min(i, items.length - 1)) : close(); }
    catch (err) { toast(err.message); }
  });
  addEventListener("keydown", function onKey(e) {
    if (!document.getElementById("story-viewer")) return removeEventListener("keydown", onKey);
    if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1);
  });
  show(start);
}

// --- Cartes des lives : image tirée du direct en cours + aperçu en restant appuyé ---
// Fond : dernière image du direct (renouvelée chaque minute) par-dessus la couverture, qui reste visible si l'image manque.
export function liveAttrs(ev) {
  const cover = fit(coverOf(ev), 420);
  const cam = isLiveNow(ev) ? ev.cameras[0]?.url : null;
  // Vidéo de démonstration : on garde la photo de l'événement (sa miniature n'a rien à voir avec l'événement).
  const demo = cam?.includes("aqz-KE-bpKQ");
  const thumb = cam && !demo && thumbnailUrl(cam, { live: true });
  const embed = cam && embedUrl(cam, ev.slug);
  return `style="background-image:${thumb ? `url('${esc(thumb)}'), ` : ""}url('${esc(cover)}')"${thumb && /ytimg/.test(thumb) ? " data-yt-thumb" : ""}${embed ? ` data-live-preview="${esc(embed)}"` : ""}`;
}

// Appui long (0,35 s) sur une carte de live : la diffusion se lance dans la carte (sans son) tant qu'on reste appuyé.
let holdTimer = null, previewing = null, suppressClick = false;
const stopPreview = () => {
  clearTimeout(holdTimer);
  previewing?.querySelector(".live-preview")?.remove();
  previewing?.classList.remove("previewing");
  if (previewing) suppressClick = true;
  previewing = null;
};
document.addEventListener("pointerdown", (e) => {
  const card = e.target.closest?.("[data-live-preview]");
  if (!card) return;
  suppressClick = false;
  holdTimer = setTimeout(() => {
    previewing = card;
    card.classList.add("previewing");
    card.insertAdjacentHTML("afterbegin", `<iframe class="live-preview" src="${esc(card.dataset.livePreview)}" allow="autoplay; encrypted-media" tabindex="-1" aria-hidden="true"></iframe>`);
    navigator.vibrate?.(15);
  }, 350);
});
// Relâchement du doigt (ou sortie de la carte) : l'aperçu s'arrête.
for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, () => { if (holdTimer || previewing) stopPreview(); }, true);
document.addEventListener("pointerout", (e) => {
  const card = e.target.closest?.("[data-live-preview]");
  if (card && (holdTimer || previewing) && !card.contains(e.relatedTarget)) stopPreview();
}, true);
document.addEventListener("click", (e) => {
  if (suppressClick && e.target.closest?.("[data-live-preview]")) { e.preventDefault(); suppressClick = false; }
}, true);
document.addEventListener("click", (e) => {
  if (e.target.closest?.("[data-private-only]")) { e.preventDefault(); return toast("🔒 Événement privé : entrez le code reçu avec votre invitation (Découvrir → code)."); }
  if (!e.target.closest?.("[data-invite-only]")) return;
  e.preventDefault();
  toast("🔗 Événement sur invitation : ouvrez le lien reçu par SMS ou WhatsApp.");
});
document.addEventListener("contextmenu", (e) => { if (e.target.closest?.("[data-live-preview]")) e.preventDefault(); });

// Cagnotte DANS le site : fenêtre plein écran avec la page Leetchi / Lydia… quand le service l'accepte,
// sinon ouverture dans un nouvel onglet (le live continue en arrière-plan).
// Création d'une cagnotte SANS quitter le site : le service choisi s'ouvre dans une fenêtre
// (ou un onglet s'il refuse d'être intégré) ; à la fermeture, `onClose` récupère le lien copié.
const POT_SERVICES = [
  ["Leetchi", "https://www.leetchi.com/fr", "🎁"],
  ["Le Pot Commun", "https://www.lepotcommun.fr", "🫙"],
  ["On Participe", "https://www.onparticipe.fr", "🤝"],
  ["HelloAsso", "https://www.helloasso.com", "💜"],
];
export function createPot(onClose) {
  document.body.insertAdjacentHTML("beforeend", `<div class="pot-frame" id="pot-frame" role="dialog" aria-modal="true">
    <div class="pot-frame-bar"><b>🎁 Créer ma cagnotte</b><button type="button" class="pot-frame-close" aria-label="Fermer">✕</button></div>
    <div class="pot-frame-pick">
      <p>Choisissez le service de cagnotte. Une fois la cagnotte créée, <b>copiez son lien</b> puis touchez <b>✕</b> : il sera ajouté à votre événement.</p>
      ${POT_SERVICES.map(([n, u, i]) => `<button type="button" class="pot-service" data-pot-url="${esc(u)}"><span>${i}</span><b>${esc(n)}</b><i>›</i></button>`).join("")}
    </div></div>`);
  const box = document.getElementById("pot-frame");
  box.querySelector(".pot-frame-close").addEventListener("click", () => { box.remove(); onClose?.(); });
  box.querySelector(".pot-frame-pick").addEventListener("click", async (e) => {
    const url = e.target.closest("[data-pot-url]")?.dataset.potUrl;
    if (!url) return;
    const { embeddable } = await api(`/api/public/pot-check?url=${encodeURIComponent(url)}`).catch(() => ({}));
    if (!embeddable) { window.open(url, "_blank", "noopener"); return; } // le service refuse l'intégration : onglet à part
    box.querySelector(".pot-frame-pick").outerHTML = `<iframe src="${esc(url)}" title="Cagnotte" allow="payment; clipboard-write"></iframe>`;
  });
}

export async function openPot(slug, url) {
  const win = (u) => window.open(u, "_blank", "noopener");
  let info = { embeddable: false };
  try { info = await api(`/api/public/${encodeURIComponent(slug)}/pot-frame`); } catch { /* ouverture classique */ }
  if (!info.embeddable) return win(url);
  document.body.insertAdjacentHTML("beforeend", `<div class="pot-frame" id="pot-frame" role="dialog" aria-modal="true">
    <div class="pot-frame-bar"><b>🎁 Cagnotte</b><a href="${esc(url)}" target="_blank" rel="noopener" class="pot-frame-out">Ouvrir à part ↗</a><button type="button" class="pot-frame-close" aria-label="Fermer">✕</button></div>
    <iframe src="${esc(url)}" title="Cagnotte" allow="payment" referrerpolicy="no-referrer-when-downgrade"></iframe></div>`);
  const box = document.getElementById("pot-frame");
  box.querySelector(".pot-frame-close").addEventListener("click", () => box.remove());
}

// « ✨ Inspirations » : YouTube Shorts de fêtes (intégration officielle), dans la langue du visiteur.
// Section masquée tant qu'il n'y a aucune vidéo (pas de clé YouTube, quota…).
// Vignettes Pexels : version réduite (360 px) plutôt que l'image pleine taille (défilement bien plus fluide).
const smallThumb = (u) => (/^https:\/\/images\.pexels\.com\//.test(u || "") ? `${u.split("?")[0]}?auto=compress&cs=tinysrgb&w=360` : u);
export function loadInspirations(section, row, showEmpty = false, fullscreen = false) {
  if (!section || !row) return;
  if (showEmpty) row.innerHTML = '<div class="reels-skel"></div>'.repeat(4);
  const card = (v) => `<button type="button" class="insp-card" data-yt="${esc(v.id)}" aria-label="${esc(v.title)}">
      ${v.thumb ? `<img src="${esc(smallThumb(v.thumb))}" alt="" loading="lazy" decoding="async">` : `<video src="${esc(v.src)}#t=0.3" muted playsinline preload="metadata"></video>`}<span class="insp-play">▶</span><small>${esc(v.channel)}</small></button>`;
  api("/api/public/reels").then((list) => {
    if (!list?.length) { if (showEmpty) row.innerHTML = `<p class="muted reels-empty">${esc(tr("Aucune vidéo pour le moment."))}</p>`; return; }
    // Boutons de thème (💍 Mariage, 🎂 Anniversaire…) : le lecteur enchaîne ensuite sur les vidéos du thème choisi.
    // Par type d'événement (💍 Mariage, 🎂 Anniversaire, 🕊️ Baptême…), comme les événements de MaFeliza.
    const THEMES = [["", "✨ Tout"], ["members", "👥 Membres"],
      ...Object.entries(EVENT_TYPES).map(([k, ty]) => [k, `${ty.icon} ${k === "autre" ? "Soirées" : ty.label}`])]
      .filter(([k]) => !k || list.some((v) => (k === "members" ? v.member : v.theme === k)));
    let chips = section.previousElementSibling?.classList.contains("reel-themes") ? section.previousElementSibling : null;
    if (!chips && THEMES.length > 2) {
      section.insertAdjacentHTML("beforebegin", `<div class="chips reel-themes" role="tablist" aria-label="${esc(tr("Thèmes"))}">${THEMES.map(([k, l], i) => `<button type="button" data-theme-k="${k}" class="${i ? "" : "active"}">${esc(l.replace(/^(\S+) (.*)$/, (m, ic, t) => `${ic} ${tr(t)}`))}</button>`).join("")}</div>`);
      chips = section.previousElementSibling;
    }
    const show = (k) => {
      const shown = !k ? list : list.filter((v) => (k === "members" ? v.member : v.theme === k));
      row._reels = shown; // le lecteur enchaîne sur les vidéos affichées
      // Vignettes par paquets de 24, ajoutées en approchant du bas : la page reste légère et fluide.
      let n = 0;
      row.innerHTML = "";
      const more = () => {
        row.querySelector(".reels-more")?.remove();
        row.insertAdjacentHTML("beforeend", shown.slice(n, n + 24).map(card).join(""));
        n += 24;
        if (n < shown.length) {
          row.insertAdjacentHTML("beforeend", '<span class="reels-more" aria-hidden="true"></span>');
          const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); more(); } }, { rootMargin: "800px" });
          io.observe(row.querySelector(".reels-more"));
        }
      };
      more();
    };
    chips?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-theme-k]");
      if (!b) return;
      chips.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      show(b.dataset.themeK);
    });
    show("");
    // Onglet Réels : ouverture directe en plein écran, comme Instagram (la grille par thème reste derrière).
    if (fullscreen) { const files = list.filter((x) => x.src); if (files.length) openVideoReels(files, 0); }
    section.classList.remove("hidden");
  }).catch(() => {});
}
const likedReels = () => { try { return new Set(JSON.parse(localStorage.getItem("em-reellikes") || "[]")); } catch { return new Set(); } };
// Réels en fichiers vidéo (Pexels) : <video> natif, son coupé au départ, lecture automatique fiable sur iPhone.
// Une seule vidéo chargée à la fois ; glisser vers le haut / la gauche = suivante, le bas / la droite = précédente.
// « 1 234 vues », « 12,5 k vues » dans la langue du visiteur.
const fmtViews = (n) => `${new Intl.NumberFormat(LOCALE, { notation: n >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n)} ${tr(n > 1 ? "vues" : "vue")}`;
// 💬 Commentaires d'un réel de membre : liste + champ d'écriture (compte requis pour écrire).
const agoLong = (iso) => {
  const d = Math.floor((Date.now() - new Date(iso)) / 864e5);
  if (d < 1) return relAgo(iso);
  return lang === "fr" || !RTF ? `il y a ${d} j` : RTF.format(-d, "day");
};
async function reelComments(it, counter) {
  document.getElementById("reel-coms")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet reel-coms-sheet" id="reel-coms" role="dialog" aria-modal="true"><div class="card">
    <div class="rc-head"><b>💬 ${esc(tr("Commentaires"))}</b><button type="button" class="rc-x" aria-label="${esc(tr("Fermer"))}">✕</button></div>
    <div class="rc-list"><p class="muted small">…</p></div>
    <form class="rc-form"><input maxlength="300" placeholder="${esc(tr("Ajouter un commentaire…"))}" aria-label="${esc(tr("Ajouter un commentaire…"))}"><button class="btn" aria-label="${esc(tr("Envoyer"))}">➤</button></form>
  </div></div>`);
  const sh = document.getElementById("reel-coms"), box = sh.querySelector(".rc-list");
  const close = () => sh.remove();
  sh.querySelector(".rc-x").onclick = close;
  sh.addEventListener("click", (e) => { if (e.target === sh) close(); });
  const me = await api("/api/auth/me").catch(() => null);
  const row = (c) => `<div class="rc-item" data-cid="${esc(c.id)}"><span class="rc-av">${esc((c.name || "?")[0].toUpperCase())}</span><div><b>${esc(c.name)}</b> <small class="muted">${esc(agoLong(c.at))}</small><p>${esc(c.text)}</p></div>${me && (me.id === c.by || me.id === it.by || me.isAdmin) ? `<button type="button" class="rc-del" aria-label="${esc(tr("Supprimer"))}">🗑️</button>` : ""}</div>`;
  const render = (l) => { box.innerHTML = l.length ? l.map(row).join("") : `<p class="muted small rc-empty">${esc(tr("Soyez le premier à commenter."))}</p>`; box.scrollTop = box.scrollHeight; if (counter) counter.textContent = l.length || ""; };
  let items = await api(`/api/reels/${encodeURIComponent(it.reel)}/comments`).catch(() => []);
  render(items);
  box.addEventListener("click", async (e) => {
    const del = e.target.closest(".rc-del");
    if (!del) return;
    const cid = del.closest(".rc-item").dataset.cid;
    await api(`/api/reels/${encodeURIComponent(it.reel)}/comments/${encodeURIComponent(cid)}`, { method: "DELETE" }).then(() => { items = items.filter((c) => c.id !== cid); render(items); }, (err) => toast(err.message));
  });
  sh.querySelector(".rc-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = e.currentTarget.querySelector("input"), text = inp.value.trim();
    if (!text) return;
    if (!me) { toast(tr("Connectez-vous pour commenter.")); return; }
    inp.disabled = true;
    await api(`/api/reels/${encodeURIComponent(it.reel)}/comments`, { method: "POST", body: { text } })
      .then((c) => { items.push(c); render(items); inp.value = ""; it.nc = items.length; }, (err) => toast(err.message));
    inp.disabled = false; inp.focus();
  });
}

function openVideoReels(list, start) {
  // Application récente : lecteur natif (défilement fluide), avec la liste et les textes traduits.
  if (window.MaFelizaReels?.postMessage) {
    const liked = likedReels();
    const labels = Object.fromEntries(["Fermer", "Partager", "Événement", "Cagnotte", "Commentaires", "Ajouter un commentaire…",
      "Soyez le premier à commenter.", "Connectez-vous pour commenter.", "vue", "vues", "Créez le vôtre"].map((k) => [k, tr(k)]));
    window.MaFelizaReels.postMessage(JSON.stringify({ start, labels, items: list.map((v) => ({
      id: v.id, reel: v.reel || null, src: v.src, thumb: v.thumb || "", title: v.member ? v.title || "" : "", channel: v.channel || "",
      likes: v.likes || 0, views: v.views || 0, nc: v.nc || 0, liked: liked.has(v.id), event: v.event || null, portrait: v.portrait !== false })) }));
    return;
  }
  document.body.insertAdjacentHTML("beforeend", `<div class="reels-viewer" id="reels-viewer" role="dialog" aria-modal="true">
    ${list.map((v, i) => `<section class="reel ${v.portrait === false ? "landscape" : ""}" data-i="${i}"><video playsinline muted loop preload="none" poster="${esc(v.thumb || "")}"></video>
      <div class="reel-side">
        <button type="button" class="reel-act" data-like="${esc(v.id)}"><span>${likedReels().has(v.id) ? "❤️" : "🤍"}</span><small>${v.likes || ""}</small></button>
        ${v.reel ? `<button type="button" class="reel-act" data-rcom="${i}"><span>💬</span><small>${v.nc || ""}</small></button>` : ""}
        <button type="button" class="reel-act" data-rshare="${i}"><span>↗</span><small>${esc(tr("Partager"))}</small></button>
        ${v.event?.slug ? `<a class="reel-act" href="/e/${esc(v.event.slug)}"><span>🎉</span><small>${esc(tr("Événement"))}</small></a>` : ""}
        ${v.event?.cagnotteUrl ? `<a class="reel-act" href="${esc(v.event.cagnotteUrl)}" target="_blank" rel="noopener"><span>💝</span><small>${esc(tr("Cagnotte"))}</small></a>` : ""}
        ${v.reel ? `<button type="button" class="reel-act" data-rmore="${i}"><span>⋯</span></button>` : ""}
      </div>
      <div class="reel-info">${v.member ? `<b>${esc(v.title)}</b>` : ""}<small class="reel-views" data-views="${esc(v.id)}">👁 ${fmtViews(v.views || 0)}</small><small>${v.credit ? `<a href="${esc(v.credit)}" target="_blank" rel="noopener">🎥 ${esc(v.channel)} · ${esc(v.source || "Pexels")}</a>` : `👤 ${esc(v.channel)}`}</small></div></section>`).join("")}
    <button type="button" class="reels-btn reels-close" aria-label="${esc(tr("Fermer"))}">✕</button>
    <button type="button" class="reels-btn reels-sound" aria-label="Son">${reelsSound ? "🔊" : "🔇"}</button>
    <div class="reels-hint">↑</div></div>`);
  const v = document.getElementById("reels-viewer");
  document.body.style.overflow = "hidden";
  const vids = [...v.querySelectorAll("video")];
  let current = -1;
  // Les vidéos des bibliothèques (Pixabay, Coverr…) sont muettes : une musique douce les accompagne quand le son est activé.
  let F = null, bgm = null;
  import("./film.js").then((m) => { F = m; syncMusic(); }).catch(() => {});
  const syncMusic = () => {
    const want = reelsSound && current >= 0 && !list[current]?.member;
    if (want && !bgm && F) bgm = F.music(600);
    else if (want && bgm?.state === "suspended") bgm.resume().catch(() => {});
    else if (!want && bgm) { bgm.close().catch(() => {}); bgm = null; }
  };
  // Vue comptée après 2 s sur le même réel (une seule fois par réel dans cette session).
  const viewed = new Set();
  let viewTimer = null;
  const show = (i) => {
    if (i === current) return;
    current = i;
    clearTimeout(viewTimer);
    viewTimer = setTimeout(() => {
      const it = list[i];
      if (current !== i || !it || viewed.has(it.id)) return;
      viewed.add(it.id);
      api(`/api/public/reels/${encodeURIComponent(it.id)}/view`, { method: "POST" }).catch(() => {});
      const el = v.querySelector(`[data-views="${CSS.escape(it.id)}"]`);
      if (el) { it.views = (it.views || 0) + 1; el.textContent = `👁 ${fmtViews(it.views)}`; }
    }, 2000);
    vids.forEach((el, k) => {
      if (k === i) {
        if (!el.getAttribute("src")) el.src = list[k].src;
        el.muted = !reelsSound || !list[k].member;
        el.play().catch(() => { el.muted = true; el.play().catch(() => {}); });
      } else if (Math.abs(k - i) > 1 && el.getAttribute("src")) { el.pause(); el.removeAttribute("src"); el.load(); }
      else el.pause();
    });
    // Vidéo suivante préparée à l'avance.
    const next = vids[i + 1];
    if (next && !next.getAttribute("src")) { next.preload = "auto"; next.src = list[i + 1].src; }
    syncMusic();
  };
  const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) show(Number(en.target.dataset.i)); }), { root: v, threshold: 0.6 });
  v.querySelectorAll(".reel").forEach((sec) => io.observe(sec));
  v.scrollTop = start * v.clientHeight;
  show(start);
  const close = () => { bgm?.close().catch(() => {}); bgm = null; io.disconnect(); vids.forEach((el) => { el.pause(); el.removeAttribute("src"); }); v.remove(); document.body.style.overflow = ""; };
  v.querySelector(".reels-close").onclick = close;
  v.querySelector(".reels-sound").onclick = (ev) => {
    reelsSound = !reelsSound;
    ev.currentTarget.textContent = reelsSound ? "🔊" : "🔇";
    vids[current].muted = !reelsSound || !list[current].member;
    vids[current].play().catch(() => {});
    syncMusic();
  };
  let tx = 0, ty = 0;
  v.addEventListener("touchstart", (ev) => { tx = ev.touches[0].clientX; ty = ev.touches[0].clientY; }, { passive: true });
  v.addEventListener("touchend", () => { if (bgm?.state === "suspended") syncMusic(); }, { passive: true }); // iOS : la musique ne démarre qu'après un toucher
  v.addEventListener("touchend", (ev) => {
    const dx = ev.changedTouches[0].clientX - tx, dy = ev.changedTouches[0].clientY - ty;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const to = Math.min(list.length - 1, Math.max(0, current + (dx < 0 ? 1 : -1)));
    v.scrollTo({ top: to * v.clientHeight, behavior: "smooth" });
  }, { passive: true });
  // Double-tap sur la vidéo : j'aime + grand cœur animé.
  let lastTap = 0;
  v.addEventListener("click", (ev) => {
    const sec = ev.target.closest(".reel");
    if (!sec || ev.target.closest(".reel-side, .reel-info, a, button")) return;
    const now = Date.now();
    if (now - lastTap < 320) {
      sec.insertAdjacentHTML("beforeend", '<span class="pop-heart">❤️</span>');
      setTimeout(() => sec.querySelector(".pop-heart")?.remove(), 850);
      sec.querySelector("[data-like]")?.click();
      lastTap = 0;
    } else lastTap = now;
  });
  // J'aime (un par vidéo et par appareil), commentaires et partage.
  v.addEventListener("click", async (ev) => {
    const com = ev.target.closest("[data-rcom]");
    if (com) { reelComments(list[Number(com.dataset.rcom)], com.querySelector("small")); return; }
    const like = ev.target.closest("[data-like]");
    if (like) {
      const id = like.dataset.like, set = likedReels();
      if (set.has(id)) return;
      navigator.vibrate?.(12);
      like.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 300 });
      set.add(id);
      try { localStorage.setItem("em-reellikes", JSON.stringify([...set].slice(-500))); } catch { /* ignoré */ }
      like.querySelector("span").textContent = "❤️";
      const n = like.querySelector("small");
      n.textContent = String((Number(n.textContent) || 0) + 1);
      api(`/api/public/reels/${encodeURIComponent(id)}/like`, { method: "POST" }).catch(() => {});
      return;
    }
    // Réel d'un membre : supprimer (auteur ou modérateur) ou signaler.
    const more = ev.target.closest("[data-rmore]");
    if (more) {
      const it = list[Number(more.dataset.rmore)];
      const me = await api("/api/auth/me").catch(() => null);
      if (me && (me.id === it.by || me.isAdmin)) {
        if (!confirm(tr("Supprimer ce réel ?"))) return;
        await api(`/api/reels/${encodeURIComponent(it.reel)}`, { method: "DELETE" }).then(() => { more.closest(".reel").remove(); toast(tr("Réel supprimé")); }, (err) => toast(err.message));
      } else if (confirm(tr("Signaler ce réel (contenu choquant, violent, illégal…) ?"))) {
        await api(`/api/reels/${encodeURIComponent(it.reel)}/report`, { method: "POST" }).catch(() => {});
        more.closest(".reel").remove();
        toast(tr("Merci, le réel a été signalé et masqué."));
      }
      return;
    }
    const sh = ev.target.closest("[data-rshare]");
    if (sh) {
      const it = list[Number(sh.dataset.rshare)];
      const url = it.event?.slug ? `${location.origin}/e/${it.event.slug}` : location.origin;
      shareSheet({ title: it.event?.name || "MaFeliza", text: it.event?.name ? `🎉 ${it.event.name}` : tr("Créez le vôtre"), url });
    }
  });
  // Toucher la vidéo : pause / lecture.
  v.addEventListener("click", (ev) => {
    if (!ev.target.closest(".reel") || ev.target.closest("a, button")) return;
    const el = vids[current];
    if (el.paused) el.play().catch(() => {}); else el.pause();
  });
}

// Lecteur de réels plein écran : un seul lecteur YouTube (API officielle) posé par-dessus des diapositives ;
// glisser change de vidéo dans ce même lecteur (loadVideoById), ce que Safari iPhone laisse démarrer seul.
// Son coupé au départ (règle des navigateurs) : 🔇 → 🔊 le remet pour toutes les vidéos suivantes.
let reelsSound = false, ytApi = null;
const loadYtApi = () => (ytApi ||= new Promise((resolve) => {
  if (window.YT?.Player) return resolve(window.YT);
  window.onYouTubeIframeAPIReady = () => resolve(window.YT);
  const sc = document.createElement("script");
  sc.src = "https://www.youtube.com/iframe_api";
  document.head.append(sc);
}));
document.addEventListener("click", async (e) => {
  const b = e.target.closest?.("[data-yt]");
  if (!b) return;
  let list = b.parentElement?._reels || [...(b.parentElement?.querySelectorAll("[data-yt]") || [b])].map((c) => ({ id: c.dataset.yt, thumb: c.querySelector("img")?.src || "" }));
  let start = Math.max(0, list.findIndex((x) => x.id === b.dataset.yt));
  document.getElementById("reels-viewer")?.remove();
  // Vidéos en fichier (membres, Pexels) : lecteur vidéo natif ; vidéos YouTube : lecteur YouTube.
  if (list[start]?.src) { const files = list.filter((x) => x.src); return openVideoReels(files, files.indexOf(list[start])); }
  list = list.filter((x) => !x.src); start = Math.max(0, list.findIndex((x) => x.id === b.dataset.yt));
  document.body.insertAdjacentHTML("beforeend", `<div class="reels-viewer" id="reels-viewer" role="dialog" aria-modal="true">
    ${list.map((v, i) => `<section class="reel" data-i="${i}" style="background-image:url('${esc(v.thumb || "")}')"></section>`).join("")}
    <div class="reels-player"><div id="reels-yt"></div></div>
    <button type="button" class="reels-btn reels-close" aria-label="${esc(tr("Fermer"))}">✕</button>
    <button type="button" class="reels-btn reels-sound" aria-label="Son">${reelsSound ? "🔊" : "🔇"}</button>
    <div class="reels-hint">↑</div></div>`);
  const v = document.getElementById("reels-viewer");
  document.body.style.overflow = "hidden";
  v.scrollTop = start * v.clientHeight;
  let player = null, current = start, paused = false;
  const YT = await loadYtApi();
  if (!document.body.contains(v)) return;
  player = new YT.Player("reels-yt", {
    videoId: list[start].id, width: "100%", height: "100%",
    playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0, rel: 0, modestbranding: 1, loop: 1, playlist: list[start].id },
    events: {
      onReady: (ev) => { if (reelsSound) ev.target.unMute(); ev.target.playVideo(); },
      // Fin de vidéo : on relance la même (boucle, comme sur les réseaux).
      onStateChange: (ev) => { if (ev.data === YT.PlayerState.ENDED) ev.target.playVideo(); },
    },
  });
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    const i = Number(en.target.dataset.i);
    if (!en.isIntersecting || i === current || !player?.loadVideoById) return;
    current = i; paused = false;
    player.loadVideoById(list[i].id);
    if (reelsSound) player.unMute(); else player.mute();
  }), { root: v, threshold: 0.6 });
  v.querySelectorAll(".reel").forEach((sec) => io.observe(sec));
  const close = () => { io.disconnect(); player?.destroy?.(); v.remove(); document.body.style.overflow = ""; };
  v.querySelector(".reels-close").onclick = close;
  v.querySelector(".reels-sound").onclick = (ev) => {
    reelsSound = !reelsSound;
    ev.currentTarget.textContent = reelsSound ? "🔊" : "🔇";
    if (reelsSound) { player?.unMute(); player?.playVideo(); } else player?.mute();
  };
  // Glisser vers la gauche : vidéo suivante ; vers la droite : précédente (en plus du glissement vertical).
  let tx = 0, ty = 0;
  v.addEventListener("touchstart", (ev) => { tx = ev.touches[0].clientX; ty = ev.touches[0].clientY; }, { passive: true });
  v.addEventListener("touchend", (ev) => {
    const dx = ev.changedTouches[0].clientX - tx, dy = ev.changedTouches[0].clientY - ty;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const to = Math.min(list.length - 1, Math.max(0, current + (dx < 0 ? 1 : -1)));
    v.scrollTo({ top: to * v.clientHeight, behavior: "smooth" });
  }, { passive: true });
  // Toucher la vidéo : pause / lecture.
  v.addEventListener("click", (ev) => {
    if (!ev.target.closest(".reel") || !player?.pauseVideo) return;
    paused = !paused;
    if (paused) player.pauseVideo(); else player.playVideo();
  });
  document.addEventListener("keydown", function onKey(ev) { if (ev.key === "Escape") { close(); document.removeEventListener("keydown", onKey); } });
});

// 📱 Android (navigateur) : bandeau « Ouvrir dans l'appli ». L'appli s'ouvre sur la même page si elle est installée,
// sinon le Play Store. (iPhone : bandeau natif de Safari, balise apple-itunes-app.) Masquable, revient après 14 jours.
(function appBanner() {
  // Android et iPhone/iPad (Safari) : le bandeau d'Apple ne s'affiche pas toujours quand l'appli n'est pas installée.
  const ios = false; // iPhone : bandeau d'Apple seulement (le nôtre faisait doublon)
  if ((!/Android/i.test(navigator.userAgent) && !ios) || inAppView() || /MaFeliza/.test(navigator.userAgent)) return;
  try { if (Date.now() - Number(localStorage.getItem("em-appbanner") || 0) < 14 * 864e5) return; } catch { /* ignoré */ }
  const play = "https://play.google.com/store/apps/details?id=fr.mafeliza.app";
  const href = ios ? "https://apps.apple.com/app/id6818968509"
    : `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=fr.mafeliza.app;S.browser_fallback_url=${encodeURIComponent(play)};end`;
  const show = async () => {
    // Compte qui utilise déjà l'appli : pas de bandeau (le bandeau d'Apple « OUVRIR » suffit).
    if ((await api("/api/auth/me").catch(() => null))?.hasApp) return;
    document.body.insertAdjacentHTML("afterbegin", `<div class="app-banner" id="app-banner">
      <button type="button" class="app-banner-x" aria-label="${esc(tr("Fermer"))}">✕</button>
      <img src="/img/icon-192.png" alt="" width="40" height="40">
      <span><b>MaFeliza</b><small>${esc(tr("Plus rapide dans l'application"))}</small></span>
      <a class="app-banner-go" href="${esc(href)}">${esc(tr(ios ? "Télécharger" : "Ouvrir"))}</a></div>`);
    document.querySelector("#app-banner .app-banner-x").onclick = () => {
      document.getElementById("app-banner")?.remove();
      try { localStorage.setItem("em-appbanner", String(Date.now())); } catch { /* ignoré */ }
    };
  };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", show) : show();
})();

// Enregistre le fichier : téléchargement sur le site ; dans l'appli, envoyé par morceaux au téléphone,
// qui ouvre « Enregistrer dans Fichiers / Partager » (la vue web afficherait le zip comme du texte).
export async function saveFile(blob, name, text = "") {
  const ch = window.MaFelizaFile;
  if (typeof ch?.postMessage !== "function") {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    return;
  }
  const send = (msg) => new Promise((ok) => { window.mafelizaFileAck = ok; ch.postMessage(JSON.stringify(msg)); });
  const b64 = (part) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = ko; r.readAsDataURL(part); });
  await send({ op: "start", name });
  for (let i = 0; i < blob.size; i += 768 * 1024) await send({ op: "chunk", data: await b64(blob.slice(i, i + 768 * 1024)) });
  await send({ op: "end", text });
}

// « Ajouter à mon agenda » : fichier .ics (Safari, Chrome, appli 1.0.6+ qui l'ouvre dans le navigateur).
// Appli plus ancienne : le .ics s'afficherait en texte, on passe donc par Google Agenda (ouvert hors de l'appli).
export function calendarHref(ev) {
  // Appli 1.0.8+ (repère MaFelizaCal) : le .ics s'ouvre dans une fenêtre Safari intégrée (« Ajouter au calendrier »).
  // Appli plus ancienne : Google Agenda (le .ics s'y affichait en texte, ou comme un abonnement de calendrier).
  if (!inAppView() || window.MaFelizaCal) return `/api/public/${encodeURIComponent(ev.slug)}/calendar.ics${ev.calToken ? `?t=${encodeURIComponent(ev.calToken)}` : ""}`;
  const d = ev.date.replace(/-/g, ""), t = (ev.time || "12:00").replace(":", "");
  const endH = String(Math.min(23, Number(t.slice(0, 2)) + 5)).padStart(2, "0");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: ev.name, dates: `${d}T${t}00/${d}T${endH}${t.slice(2)}00`, location: ev.location || "", details: `${location.origin}/e/${ev.slug}`,
  })}`;
}

// 📲 Mise à jour obligatoire de l'appli : version reconnue à ses fonctions (1.0.6 = partage natif MaFelizaShare).
// Écran bloquant avec le lien vers l'App Store / Google Play (ouvert hors de l'appli).
// 1.0.7+ : l'appli donne son numéro (MaFelizaVersion) ; avant, on la reconnaît à ses fonctions.
export const appVersion = () => new Promise((ok) => {
  if (typeof window.MaFelizaVersion?.postMessage !== "function") return ok(window.MaFelizaShare ? "1.0.6" : window.MaFelizaFile ? "1.0.5" : "1.0.0");
  window.mafelizaVersion = ok; window.MaFelizaVersion.postMessage("get"); setTimeout(() => ok("1.0.7"), 3000);
});
export const older = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
if (inAppView() && !isNativeApp) {
  fetch("/api/config").then((r) => r.json()).then(async ({ minAppVersion: min }) => {
    if (!min || !older(await appVersion(), min) || document.getElementById("force-update")) return;
    const android = /android/i.test(navigator.userAgent);
    const store = android ? "https://play.google.com/store/apps/details?id=fr.mafeliza.app" : "https://apps.apple.com/app/id6818968509";
    const box = document.createElement("div");
    box.id = "force-update";
    box.setAttribute("role", "dialog");
    box.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:32px;text-align:center;color:#fff;background:linear-gradient(135deg,#e8137a,#3b0a4a)";
    box.innerHTML = `<img src="/img/icon-192.png" alt="" style="width:88px;height:88px;border-radius:22px">
      <h1 style="margin:0;font-size:1.5rem">${esc(tr("Mise à jour nécessaire"))}</h1>
      <p style="margin:0;max-width:320px;opacity:.9">${esc(tr("Une nouvelle version de MaFeliza est disponible. Mettez l'application à jour pour continuer."))}</p>
      <a href="${store}" class="btn" style="background:#fff;color:#c20f68;min-width:220px">${esc(tr(android ? "Mettre à jour sur Google Play" : "Mettre à jour sur l'App Store"))}</a>`;
    document.body.append(box);
  }).catch(() => {});
}

// Dans l'appli : le compte est noté « appli installée » (une fois par jour au plus).
if (inAppView() && !isNativeApp) {
  try {
    if (Date.now() - Number(localStorage.getItem("em-appseen") || 0) > 864e5) {
      fetch("/api/auth/app-seen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ os: /android/i.test(navigator.userAgent) ? "android" : "ios" }) })
        .then((r) => r.ok && localStorage.setItem("em-appseen", String(Date.now()))).catch(() => {});
    }
  } catch { /* ignoré */ }
}

// ‹ Flèche de retour sur toutes les pages (sauf l'accueil) : page précédente du site, sinon l'accueil.
// Pages avec barre du haut : bouton dans la barre ; pages plein écran (connexion, album, mur photo…) : bouton flottant.
(function backEverywhere() {
  const home = ["/", "/dashboard"];
  const has = () => document.querySelector('.top-back, #close, .locked-close, .float-back, [aria-label="Retour"]');
  const add = () => {
    if (home.includes(location.pathname) || has()) return;
    if (document.querySelector(".topbar")) return backButton("/");
    document.body.insertAdjacentHTML("beforeend", `<a class="float-back" href="/" aria-label="${esc(tr("Retour"))}">‹</a>`);
    document.querySelector(".float-back").addEventListener("click", (e) => {
      if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); }
    });
  };
  // Après le premier affichage : les pages qui ont déjà leur propre bouton (✕ du live…) l'ont alors posé.
  const later = () => setTimeout(add, 400);
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", later) : later();
})();

// 🔄 Actualisation automatique d'une page (accueil, fil) : au retour dans l'appli ou l'onglet (après 20 s d'absence)
// et toutes les 60 s tant qu'elle est affichée. `refresh` ne redessine que si quelque chose a changé.
export function autoRefresh(refresh) {
  let hiddenAt = 0, busy = false;
  const run = async () => { if (busy || document.hidden) return; busy = true; try { await refresh(); } catch { /* réseau : prochain essai */ } busy = false; };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (Date.now() - hiddenAt > 20_000) run();
  });
  addEventListener("pageshow", (e) => { if (e.persisted) run(); }); // retour arrière (page gardée en mémoire)
  setInterval(run, 60_000);
}
