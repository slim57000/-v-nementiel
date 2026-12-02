// Page publique d'un événement : faire-part, compte à rebours, stories, réponses, livre d'or, cagnotte.
import { enablePush, pushState, api, $, esc, copy, shareSheet, formatDate, eventUrl, viewPhoto, pickAndUploadPhoto, contentMenu, isHidden, isVideo, liveState, EVENT_TYPES, openStories, toast, EN, guestName, LOCALE, placeholderCover, tabbar, createSheet, openPot, coverOf, goLogin, calendarHref , fit } from "./common.js";
import { renderInvite, invitePhotoUrl, liveCard } from "./invitation.js";
import { t as tr } from "./i18n.js";
import { initGuestbook } from "./guestbook.js";

const slug = decodeURIComponent(location.pathname.split("/").pop());
const url = eventUrl(slug);

// Invitation reçue par email (?inv=…) : l'organisateur voit qu'elle a été ouverte, puis acceptée.
const inviteToken = new URLSearchParams(location.search).get("inv");
const trackInvite = () => inviteToken && api(`/api/public/${encodeURIComponent(slug)}/seen`, { method: "POST", body: { inv: inviteToken } }).catch(() => {});
trackInvite();

async function load() {
  // Lien direct « /e/slug?code=XXXX » : on tente de déverrouiller puis on retire le code de l'URL.
  const code = new URLSearchParams(location.search).get("code");
  if (code) {
    await api(`/api/public/${slug}/unlock`, { method: "POST", body: { code } }).catch(() => {});
    history.replaceState(null, "", location.pathname + (new URLSearchParams(location.search).get("film") ? "?film=1" : ""));
  }

  let ev;
  try {
    const pre = window.__evp; window.__evp = null;
    const inline = window.__evdata; window.__evdata = null;
    ev = inline || (pre ? await pre.then(async (r) => {
      if (r.ok) return r.json();
      const err = new Error((await r.json().catch(() => ({}))).error || "Chargement impossible");
      err.status = r.status;
      throw err;
    }) : await api(`/api/public/${slug}`));
  } catch (err) {
    // Événement supprimé ou lien erroné : on renvoie vers le site plutôt que de laisser une page vide.
    if (err.status === 404) return location.replace(`/introuvable`);
    $("#loading").textContent = err.message;
    return;
  }
  $("#loading").remove();
  ev.locked ? showLocked(ev) : showEvent(ev);
}

function showLocked(ev) {
  $("#locked-name").textContent = ev.name;
  $("#locked").classList.remove("hidden");
  // Croix de fermeture : page précédente du site, sinon Découvrir.
  $("#locked-close").onclick = (e) => { if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); } };
  $("#code").focus();
}

$("#unlock").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#unlock-error").textContent = "";
  try {
    await api(`/api/public/${slug}/unlock`, { method: "POST", body: { code: $("#code").value } });
    trackInvite();
    // Le cookie est posé : les visites suivantes arriveront directement sur la page.
    const ev = await api(`/api/public/${slug}`);
    $("#locked").classList.add("hidden");
    showEvent(ev);
  } catch (err) {
    $("#unlock-error").textContent = err.message;
  }
});

let current = null;
function showEvent(ev) {
  current = ev;
  $("#report-event").classList.toggle("hidden", Boolean(ev.isOwner));
  hostButton(ev);
  adminBar(ev);
  const type = EVENT_TYPES[ev.type];
  document.title = ev.name;
  $("#name").textContent = ev.name;
  $("#subtitle").textContent = SUBTITLES[ev.type] ?? type.label;
  $("#date-big").textContent = new Date(`${ev.date}T${ev.time}`)
    .toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" })
    .replace(/^(\d+) (\p{L})/u, (m, d, l) => `${d} ${l.toUpperCase()}`);
  $("#lock").textContent = { private: "🔒 Privé", unlisted: "🔗 Non répertorié" }[ev.visibility] || "🔓 Public";
  renderStories(ev);
  initFavorite(ev);
  welcome(ev);
  visitorHero(ev);
  // Lien « …#livre-dor » (tableau de bord) : on descend au livre d'or une fois la page affichée.
  // (deux fois : les photos qui se chargent décalent la page, surtout sur iPhone)
  if (location.hash === "#photos") photoSheet(ev);
  if (location.hash === "#livre-dor") [600, 1800].forEach((ms) => setTimeout(() => $("#livre-dor")?.scrollIntoView({ behavior: ms < 1000 ? "smooth" : "auto", block: "start" }), ms));
  initGuestbook(ev);

  $("#when").textContent = formatDate(ev.date, ev.time);
  $("#where").textContent = ev.location;
  $("#map").href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location)}`;
  // Ajouter au calendrier : fichier .ics (iPhone, Android, Outlook) ou Google Agenda.
  $("#cal-ics").href = calendarHref(ev);
  const d = ev.date.replace(/-/g, ""), t = (ev.time || "12:00").replace(":", "");
  const endH = String(Math.min(23, Number(t.slice(0, 2)) + 5)).padStart(2, "0");
  $("#cal-google").href = `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: ev.name, dates: `${d}T${t}00/${d}T${endH}${t.slice(2)}00`, location: ev.location, details: location.href.split("?")[0],
  })}`;
  initRsvp(ev);
  // Programme de la journée et infos pratiques.
  const steps = ev.program?.steps || [];
  if (steps.length || ev.program?.practical) {
    $("#program-card").classList.remove("hidden");
    $("#timeline").innerHTML = steps.map((st) => `<li><time>${esc(st.time ? st.time.replace(":", "h") : "")}</time><span>${esc(st.label)}</span></li>`).join("");
    if (ev.program.practical) { $("#practical").textContent = ev.program.practical; $("#practical-box").classList.remove("hidden"); }
  }
  $("#description").textContent = ev.description;
  // Description masquée si elle répète déjà le texte du faire-part.
  const inviteText = ev.invite?.text || "";
  $("#description").classList.toggle("hidden", !ev.description || inviteText.includes(ev.description.trim()));

  const state = liveState(ev);
  // Jour J : gros bouton dans la carte du faire-part, même avant le début du direct.
  if (ev.date === new Date().toISOString().slice(0, 10)) liveToday(ev);
  // Bouton du live toujours présent (public, privé ou non répertorié), même sans caméra encore ajoutée :
  // la page du live affiche l'attente puis le direct (caméras téléphone comprises).
  if ((state === "live" || (state === "replay" && ev.cameras.length)) && !document.querySelector(".live-today")) {
    $("#live-link").href = `/live?e=${encodeURIComponent(ev.slug)}`;
    $("#live-link").textContent = state === "replay" ? "▶ Voir le replay" : "📺 Regarder le live";
    $("#live-link").classList.remove("hidden");
  }
  // Live à venir : l'invité (même sans compte) active les notifications pour être prévenu au démarrage.
  // iPhone dans Safari (notifications web impossibles hors écran d'accueil) : on propose l'appli.
  if (state !== "live" && ev.date >= new Date().toISOString().slice(0, 10) && pushState() !== "granted") {
    const b = $("#live-notify");
    const ios = pushState() === "unsupported" && /iPhone|iPad/.test(navigator.userAgent);
    if (ios) b.textContent = `📲 ${tr("Être prévenu du live : installer l'appli")}`;
    b.onclick = async () => {
      if (ios) { location.href = "https://apps.apple.com/app/id6818968509"; return; }
      try {
        if ((await enablePush()) !== "native") { b.classList.add("hidden"); toast(tr("C'est noté : vous serez prévenu dès que le live commence 🔔")); }
      } catch (err) { toast(err.message); }
    };
    b.classList.remove("hidden");
  }
  if (ev.cagnotteUrl) {
    $("#qa-pot").href = ev.cagnotteUrl;
    $("#qa-pot").onclick = (e) => { e.preventDefault(); openPot(ev.slug, ev.cagnotteUrl); };
    $("#qa-pot").classList.remove("hidden");
    $("#cagnotte-link").href = ev.cagnotteUrl;
    $("#cagnotte-link").onclick = (e) => { e.preventDefault(); openPot(ev.slug, ev.cagnotteUrl); };
    $("#cagnotte-link").classList.remove("hidden");
    // Encart cagnotte : participer, et surtout la faire tourner (plus elle est partagée, plus elle grandit).
    $("#pot-box").insertAdjacentHTML("afterend", `<div class="pot-promo">
      <b>🎁 Une cagnotte est ouverte !</b>
      <p>Plus elle est partagée, plus elle grandit 😄 Faites-la tourner autour de vous !</p>
      <div class="pot-promo-actions"><button type="button" class="btn btn-sm" id="pot-give">Participer</button><button type="button" class="btn btn-light btn-sm" id="pot-share">🔁 La partager</button></div>
    </div>`);
    $("#pot-give").onclick = () => openPot(ev.slug, ev.cagnotteUrl);
    $("#pot-share").onclick = () => shareSheet({ title: ev.name, text: `🎁 Participez à la cagnotte de « ${ev.name} » ! Plus on est nombreux, plus le cadeau est beau 😄`, url: location.href.split("?")[0] });
    const pot = ev.pot;
    if (pot && (pot.raised || pot.goal)) {
      const eur = (n) => n.toLocaleString(LOCALE) + " €";
      const pct = pot.goal ? Math.min(100, Math.round((pot.raised / pot.goal) * 100)) : 0;
      $("#pot-box").innerHTML = `<div class="pot-head"><span>🎁 Cagnotte</span><b>${eur(pot.raised)}</b></div>`
        + (pot.goal ? `<div class="pot-bar"><i style="width:${pct}%"></i></div><div class="pot-sub">${pct} % de l'objectif de ${eur(pot.goal)}</div>` : `<div class="pot-sub">déjà collectés</div>`);
      $("#pot-box").classList.remove("hidden");
    }
  }

  // Premium : page sans marque MaFeliza.
  if (ev.premium) document.querySelector(".invite-hero-heart")?.remove();
  // Lien de l'« invitation au live » (?invite=live) : l'invitation à suivre le direct, pas le faire-part « venez ».
  const liveInv = new URLSearchParams(location.search).get("invite") === "live";
  renderInvite($("#invite"), ev, liveInv ? liveCard(ev) : ev.invite, liveInv ? "moderne" : ev.inviteStyle, invitePhotoUrl(ev.invite, ev.cover));
  $("#invite").append($("#invite-extra")); // compte à rebours et mention du live dans la carte du faire-part
  startCountdown(new Date(`${ev.date}T${ev.time}`));

  $("#share").onclick = () => shareSheet({ title: ev.name, text: `Vous êtes invité·e à « ${ev.name} » !`, url });
  $("#qa-share").onclick = () => $("#share").click();
  $("#qa-comment").onclick = () => { $("#gb-open").scrollIntoView({ behavior: "smooth", block: "center" }); $("#gb-open").click(); };
  eventReactions(ev);
  hereBadge(ev);
  filmCard(ev);
  inviteToCreate(ev);
  $("#copy").onclick = () => copy(url, "Lien copié !");
  $("#page").classList.remove("hidden");
}

// Sous-titre manuscrit sous le nom, selon le type d'événement.
const SUBTITLES = {
  mariage: "se marient", fiancailles: "se fiancent", bapteme: "Baptême", communion: "Communion",
  anniversaire: "Joyeux anniversaire", "baby-shower": "Baby shower", diplome: "Remise de diplôme",
  retraite: "Départ en retraite", inauguration: "Inauguration", autre: "",
};

// Stories : publiées pour 24 h par l'organisateur et les invités, visibles une fois connecté.
async function renderStories(ev) {
  const loggedIn = ev.isOwner || (await api("/api/auth/me").then(() => true, () => false));
  if (!loggedIn) {
    const first = ev.cover ? `<div class="story-circle"><div style="background-image:url('${esc(fit(ev.cover, 80))}')"></div></div>` : "";
    const teasers = [1, 2, 3, 4].slice(ev.cover ? 1 : 0)
      .map(() => `<div class="story-circle teaser"><div style="background-image:url('${placeholderCover(ev.type)}')">🔒</div></div>`).join("");
    $("#stories-row").innerHTML = first + teasers;
    $("#signup").href = `/connexion?next=${encodeURIComponent(location.pathname)}`;
    $("#signup").classList.remove("hidden");
    return;
  }
  const base = `/api/public/${encodeURIComponent(ev.slug)}`;
  // Stories temporaires (24 h) : un rond par personne, lecteur plein écran façon Instagram.
  const load = async () => {
    const stories = (await api(`${base}/stories`).catch(() => [])).filter((p) => !isHidden(p.author));
    const people = [...new Set(stories.map((p) => p.name))];
    // Pas de story : la section n'est affichée qu'à l'organisateur (qui peut en publier).
    document.querySelector(".stories-preview").classList.toggle("hidden", !people.length && !ev.isOwner);
    $("#stories-row").innerHTML = people.length
      ? people.map((name) => {
        const first = stories.find((p) => p.name === name);
        const thumb = isVideo(first.url) ? "background:#2b2530" : `background-image:url('${esc(first.url)}')`;
        return `<button class="story-circle has-story" data-who="${esc(name)}" aria-label="Stories de ${esc(name)}"><div style="${thumb}"></div><span class="story-label">${esc(name)}</span></button>`;
      }).join("")
      : `<p class="muted small" style="margin:0">Aucune story pour l'instant.${ev.isOwner ? " Partagez la première !" : ""}</p>`;
    $("#stories-row").onclick = (e) => {
      const who = e.target.closest("[data-who]")?.dataset.who;
      if (!who) return;
      const ordered = [...stories.filter((p) => p.name === who), ...stories.filter((p) => p.name !== who)];
      openStories(ordered, { slug: ev.slug, onDelete: ev.isOwner ? async (p) => { await api(`${base}/photos/${p.id}`, { method: "DELETE" }); load(); } : null });
    };
  };
  // Stories : seul le créateur de l'événement peut en publier.
  $("#add-story").classList.toggle("hidden", !ev.isOwner);
  if (ev.isOwner) $("#add-story").onclick = () => pickAndUploadPhoto(ev.slug, { story: true }).then(() => { toast("Story publiée pour 24 h ✨"); load(); }, () => {});
  load();
}

// Invité connecté : menu du bas + carte qui donne envie de découvrir le reste du site.
function welcome(ev) {
  if (!ev.loggedIn) { $("#promo").classList.remove("hidden"); return; } // visiteur : on présente MaFeliza
  $("#brand-link").href = "/dashboard";
  $("#brand-cta").classList.add("hidden");
  tabbar("");
  $("#back").remove(); // le bouton retour est dans la barre du haut
  if (ev.isOwner) return;
  $("#welcome").innerHTML = `
    <h2>👋 Bienvenue sur MaFeliza !</h2>
    <p class="muted small">Suivez cet événement, puis découvrez ceux de vos proches ou créez le vôtre : faire-part, live, photos et souvenirs au même endroit.</p>
    <div class="welcome-actions">
      <a class="btn" href="/edit" id="welcome-create">✨ Créer mon événement</a>
      <a class="btn btn-light" href="/decouvrir">🔎 Découvrir</a>
      <a class="btn btn-light" href="/amis">👥 Mes amis</a>
    </div>`;
  $("#welcome").classList.remove("hidden");
  $("#welcome-create").addEventListener("click", createSheet);
}

// Arrivée depuis un lien partagé (Facebook, WhatsApp…) : grande affiche plein écran avec la photo,
// les noms, la date, un compte à rebours et deux actions (voir le faire-part, répondre). Pas pour l'organisateur.
// QR code « photos » (mur photo, affiche de la salle) : fenêtre d'envoi de photos dès l'arrivée.
function photoSheet(ev) {
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="photo-sheet" role="dialog" aria-modal="true"><div class="card" style="text-align:center">
    <h2>📸 ${esc(tr("Partagez vos photos"))}</h2>
    <p class="muted">${esc(tr("Elles s'affichent en direct sur le mur photo"))}</p>
    <button type="button" class="btn btn-block" id="ps-go">📷 ${esc(tr("Choisir une photo ou une vidéo"))}</button>
    <button type="button" class="btn btn-light btn-block" id="ps-close">${esc(tr("Fermer"))}</button>
  </div></div>`);
  const close = () => { $("#photo-sheet")?.remove(); history.replaceState(null, "", location.pathname + location.search); };
  $("#ps-close").onclick = close;
  $("#ps-go").onclick = () => pickAndUploadPhoto(ev.slug).then(() => {
    toast(tr("Photo envoyée ✔ Elle apparaît sur le mur photo."));
    $("#ps-go").textContent = `📷 ${tr("Envoyer une autre photo")}`;
  }, () => {});
}

function visitorHero(ev) {
  if (ev.isOwner || document.getElementById("ev-hero")) return;
  const start = new Date(`${ev.date}T${ev.time || "12:00"}`);
  const future = start > new Date();
  const today = ev.date === new Date().toISOString().slice(0, 10); // jour J : « Regarder le live » en premier
  const when = start.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase());
  const city = ev.visibility === "public" ? String(ev.location || "").split(",").slice(-2).join(",").trim() : "";
  const title = ev.invite?.title || ev.name;
  const kicker = ev.invite?.kicker || EVENT_TYPES[ev.type]?.label || "";
  document.querySelector(".invite-top").insertAdjacentHTML("beforebegin", `<section class="ev-hero" id="ev-hero">
    <div class="ev-hero-bg" style="background-image:url('${esc(fit(invitePhotoUrl(ev.invite, ev.cover) || coverOf(ev), 480))}')"></div>
    <div class="ev-hero-in">
      ${kicker ? `<span class="ev-hero-kicker">${esc(kicker)}</span>` : ""}
      <h1>${esc(title)}</h1>
      <p>${esc(when)}${ev.time ? ` · ${esc(ev.time.replace(":", "h"))}` : ""}${city ? `<br>${esc(city)}` : ""}</p>
      ${future ? '<div class="ev-hero-cd" id="hero-cd"></div>' : ""}
      <div class="ev-hero-cta">
        ${today ? `<a class="btn" href="/live?e=${encodeURIComponent(ev.slug)}">🔴 ${esc(tr("Regarder le live"))}</a>
        <button type="button" class="btn ev-hero-ghost" data-hero="invite">💌 ${esc(tr("Voir le faire-part"))}</button>`
        : `<button type="button" class="btn" data-hero="invite">💌 ${esc(tr("Voir le faire-part"))}</button>
        <button type="button" class="btn ev-hero-ghost" data-hero="rsvp">${future ? `✅ ${esc(tr("Je réponds"))}` : `✍️ ${esc(tr("Livre d'or"))}`}</button>`}
      </div>
      <small>🎥 ${esc(tr("Live, photos des invités et livre d'or sur cette page"))}</small>
    </div>
    <button type="button" class="ev-hero-down" data-hero="invite" aria-label="${esc(tr("Voir le faire-part"))}">⌄</button>
  </section>`);
  const hero = $("#ev-hero");
  $("#lock")?.classList.add("hidden"); // la pastille « Public / Non répertorié » dépassait au-dessus de l'affiche
  hero.addEventListener("click", (e) => {
    const go = e.target.closest("[data-hero]")?.dataset.hero;
    if (!go) return;
    const target = go === "invite" ? ".invite-top" : future ? "#rsvp" : "#livre-dor";
    document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  const cd = $("#hero-cd");
  if (!cd) return;
  const tick = () => {
    const s = Math.max(0, Math.floor((start - Date.now()) / 1000));
    const parts = [[Math.floor(s / 86400), tr("jours")], [Math.floor(s / 3600) % 24, tr("h")], [Math.floor(s / 60) % 60, tr("min")], [s % 60, tr("s")]];
    cd.innerHTML = parts.map(([n, l]) => `<span><b>${String(n).padStart(2, "0")}</b><small>${esc(l)}</small></span>`).join("");
  };
  tick();
  setInterval(tick, 1000);
}

// Jour J : l'organisateur lance le live en un clic, les invités le rejoignent.
async function liveToday(ev) {
  const box = document.createElement("div");
  box.className = "live-today";
  box.innerHTML = `<p class="live-today-title">🔴 C'est le grand jour !</p><a class="btn btn-block live-today-btn" href="/live?e=${encodeURIComponent(ev.slug)}">● Rejoindre le live</a>`;
  $("#invite-extra").prepend(box);
  $("#live-link").classList.add("hidden");
  $("#countdown").classList.add("hidden"); // « C'est le grand jour » suffit
  if (ev.isOwner) {
    const own = await api(`/api/events/${ev.id}`).catch(() => null);
    if (own?.cameramanCode) {
      box.querySelector("a").textContent = "🎥 Lancer le live";
      box.querySelector("a").href = `/cameraman?code=${encodeURIComponent(own.cameramanCode)}`;
    }
  }
}

// 🛡️ Administrateur (pas organisateur) : suspendre ou supprimer l'événement directement depuis sa page.
function adminBar(ev) {
  const bar = $("#admin-bar");
  if (!ev.isAdmin) return bar.classList.add("hidden");
  bar.classList.remove("hidden");
  $("#admin-info").textContent = `Événement n° ${ev.id} · ${ev.visibility === "private" ? "privé" : ev.visibility === "unlisted" ? "non répertorié" : "public"}`;
  let suspended = Boolean(ev.suspended);
  const paint = () => { bar.querySelector('[data-adm="suspend"]').textContent = suspended ? "✅ Réactiver" : "⏸️ Suspendre"; };
  paint();
  bar.onclick = async (e) => {
    const a = e.target.dataset.adm;
    try {
      if (a === "suspend") {
        if (!suspended && !confirm("Suspendre cet événement ? Il ne sera plus visible.")) return;
        await api(`/api/admin/events/${ev.id}/suspend`, { method: "POST", body: { suspended: !suspended } });
        suspended = !suspended; paint(); toast(suspended ? "Événement suspendu" : "Événement réactivé");
      }
      if (a === "delete") {
        if (!confirm(`Supprimer définitivement « ${ev.name} » et tous ses contenus ?`)) return;
        await api(`/api/admin/events/${ev.id}`, { method: "DELETE" });
        toast("Événement supprimé"); setTimeout(() => location.replace("/admin"), 800);
      }
    } catch (err) { toast(err.message); }
  };
}

// 👋 Demande d'ami à l'organisateur (il accepte ou refuse) ; sans compte : connexion puis retour ici.
async function hostButton(ev) {
  const b = $("#add-host");
  if (ev.isOwner) return b.classList.add("hidden");
  const paint = (state) => {
    b.classList.toggle("hidden", state === "self" || state === "friend");
    b.disabled = state === "pending";
    b.textContent = state === "pending" ? "⏳ Demande d'ami envoyée" : "👋 Ajouter l'organisateur en ami";
  };
  let logged = true;
  try { paint((await api(`/api/me/friends/status?slug=${encodeURIComponent(ev.slug)}`)).state); }
  catch { logged = false; paint("none"); }
  b.onclick = async () => {
    if (!logged) return goLogin();
    try { paint((await api("/api/me/friends/request", { method: "POST", body: { slug: ev.slug } })).state); toast("Demande envoyée 👋 L'organisateur doit l'accepter."); }
    catch (err) { toast(err.message); }
  };
}

// Signaler l'événement à l'administration (contenu choquant, arnaque…).
document.addEventListener("click", async (e) => {
  if (e.target.id !== "report-event" || !current) return;
  const reason = prompt("Pourquoi signalez-vous cet événement ?");
  if (reason === null) return;
  if (!reason.trim()) return toast("Indiquez la raison du signalement.");
  try { await api(`/api/public/${encodeURIComponent(current.slug)}/reports`, { method: "POST", body: { kind: "event", itemId: current.id, reason } }); toast("Merci, l'équipe MaFeliza va vérifier 🙏"); }
  catch (err) { toast(err.message); }
});

// Favori (utilisateur connecté, hors organisateur).
async function initFavorite(ev) {
  if (!ev.loggedIn || ev.isOwner) return;
  const btn = $("#fav");
  let on = (await api("/api/me/favorites").catch(() => [])).some((e) => e.id === ev.id);
  const paint = () => { btn.textContent = on ? "♥" : "♡"; btn.classList.toggle("on", on); };
  paint();
  btn.classList.remove("hidden");
  btn.onclick = async () => {
    on = !on;
    paint();
    await api(`/api/me/favorites/${ev.id}`, { method: on ? "POST" : "DELETE" }).catch(() => {});
  };
}

function startCountdown(target) {
  const el = $("#countdown");
  const tick = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      const sameDay = new Date().toDateString() === target.toDateString();
      el.classList.add("done");
      el.innerHTML = `<p style="text-align:center;margin:0">${sameDay ? "C'est aujourd'hui ! 🎉" : "L'événement a eu lieu. Merci à tous ! 💛"}</p>`;
      return clearInterval(timer);
    }
    const s = Math.floor(diff / 1000);
    const parts = [[Math.floor(s / 86400), "jours"], [Math.floor(s / 3600) % 24, "heures"], [Math.floor(s / 60) % 60, "min"], [s % 60, "sec"]];
    el.innerHTML = parts.map(([n, l]) => `<div><strong>${String(n).padStart(2, "0")}</strong><span>${l}</span></div>`).join("");
  };
  const timer = setInterval(tick, 1000);
  tick();
}

load();

// Bouton retour : page précédente du site, sinon l'accueil.
document.getElementById("back")?.addEventListener("click", (e) => {
  if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); }
});

// Réponse à l'invitation : je viens / peut-être / je ne viens pas (+ nombre de personnes).
async function initRsvp(ev) {
  const base = `/api/public/${encodeURIComponent(ev.slug)}/rsvp`;
  const LABEL = { yes: "✅ Vient", maybe: "🤔 Peut-être", no: "❌ Ne vient pas" };
  const paint = (r) => {
    const mine = r.mine?.status;
    document.querySelectorAll("[data-rsvp]").forEach((b) => b.classList.toggle("active", b.dataset.rsvp === mine));
    $("#rsvp-count-wrap").classList.toggle("hidden", !mine || mine === "no");
    if (r.mine?.count) $("#rsvp-count").value = r.mine.count;
    $("#rsvp-summary").textContent = r.yes || r.maybe
      ? `${r.yes} personne${r.yes > 1 ? "s" : ""} ${r.yes > 1 ? "viennent" : "vient"}${r.maybe ? ` · ${r.maybe} peut-être` : ""}`
      : "Soyez le premier à répondre !";
    $("#rsvp-list").innerHTML = r.list?.length
      ? `<p class="tools-title">Réponses (visibles par vous seul)</p>` + r.list.map((x) => `<div class="inv-row"><span>${esc(x.name)}${x.count > 1 ? ` (+${x.count - 1})` : ""}</span><b>${LABEL[x.status]}</b></div>`).join("")
      : "";
  };
  const load = () => api(base).then(paint).catch(() => {});
  const send = async (status) => {
    try {
      const name = await guestName();
      await api(base, { method: "POST", body: { status, name, count: Number($("#rsvp-count").value) || 1 } });
      toast(status === "yes" ? "Super, à bientôt ! 🎉" : status === "maybe" ? "Réponse enregistrée" : "Dommage ! Réponse enregistrée");
      load();
    } catch (err) { toast(err.message); }
  };
  $("#rsvp").addEventListener("click", (e) => { if (e.target.dataset.rsvp) send(e.target.dataset.rsvp); });
  $("#rsvp-count").addEventListener("change", () => { const a = document.querySelector("[data-rsvp].active"); if (a) send(a.dataset.rsvp); });
  load();
}

// Réactions à l'événement : rangée d'emojis avec compteurs, envol de l'emoji touché.
// ✨ Film souvenir : proposé dès le jour J (s'il y a au moins 3 photos ou vidéos), ouvert directement par le lien « ?film=1 ».
async function filmCard(ev) {
  if (!ev.date || ev.date > new Date().toISOString().slice(0, 10)) return;
  const { filmScenes, playFilm } = await import("./film.js");
  const { scenes, count, quotes } = await filmScenes(ev);
  // Film dès 1 photo ou vidéo, ou 2 messages du livre d'or ; sinon, le lien « ?film=1 » explique quoi faire.
  if (count < 1 && quotes < 2) {
    if (new URLSearchParams(location.search).get("film")) toast(tr("Le film souvenir se crée tout seul dès que les invités ajoutent des photos, vidéos ou messages au livre d'or 📸"));
    return;
  }
  const card = document.createElement("button");
  card.type = "button";
  card.className = "film-card";
  // Fond animé : une photo des invités, sinon un extrait vidéo (lu en boucle, sans son), sinon la couverture.
  const photo = scenes.find((s) => s.kind === "photo")?.url, clip = scenes.find((s) => s.kind === "video")?.url;
  const bg = photo || !clip ? `<span class="film-card-bg" style="background-image:url('${esc(photo || coverOf(ev))}')"></span>`
    : `<video class="film-card-bg" src="${esc(clip.split("#")[0])}#t=2" muted autoplay loop playsinline preload="metadata"></video>`;
  card.innerHTML = `${bg}
    <span class="film-card-txt"><b>${tr("✨ Revivez l'événement")}</b><small>${tr("Le film souvenir")}${count ? ` · ${count} 📷🎬` : ""}${quotes ? ` · ${quotes} 💬` : ""}</small></span><span class="film-card-play">▶</span>`;
  card.onclick = () => playFilm(ev, scenes);
  $("#ev-react")?.before(card);
  if (new URLSearchParams(location.search).get("film")) playFilm(ev, scenes);
}

// « 🔴 12 personnes sont là en ce moment » : compteur en direct (dès 2 personnes), rafraîchi toutes les 20 s.
function hereBadge(ev) {
  const box = document.createElement("div");
  box.className = "here-badge hidden";
  $("#ev-react")?.before(box);
  let last = 0;
  const tick = async () => {
    if (document.hidden) return;
    const { here = 0 } = await api(`/api/public/${encodeURIComponent(ev.slug)}/here`).catch(() => ({}));
    box.classList.toggle("hidden", here < 2);
    if (here >= 2) {
      box.innerHTML = `<span class="here-dot"></span><b>${here}</b><span>personnes sont là en ce moment</span>`;
      if (here > last && last) { box.classList.remove("here-pop"); void box.offsetWidth; box.classList.add("here-pop"); }
    }
    last = here;
  };
  setTimeout(tick, 1500); setInterval(tick, 20_000);
}

function eventReactions(ev) {
  const box = $("#ev-react");
  let counts = ev.reactions || {};
  const paint = () => {
    box.innerHTML = ["❤️", "😂", "😍", "👏", "🔥", "😮"].map((e) => `<button type="button" data-ev-react="${e}">${e}<small>${counts[e] || ""}</small></button>`).join("");
  };
  paint();
  box.onclick = async (e) => {
    const emoji = e.target.closest("[data-ev-react]")?.dataset.evReact;
    if (!emoji) return;
    const fly = document.createElement("span");
    fly.className = "ev-fly"; fly.textContent = emoji;
    e.target.closest("button").append(fly); setTimeout(() => fly.remove(), 1000);
    counts = { ...counts, [emoji]: (counts[emoji] || 0) + 1 }; paint();
    try { counts = await api(`/api/public/${encodeURIComponent(ev.slug)}/event-react`, { method: "POST", body: { emoji } }); paint(); }
    catch (err) { toast(err.message); }
  };
}

// Barre « Partager » : masquée quand on descend pour lire le faire-part, réaffichée en remontant ou en bas de page.
{
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const bar = document.querySelector("#page .share-bar");
    if (!bar) return;
    const y = scrollY, atEnd = innerHeight + y >= document.documentElement.scrollHeight - 80;
    if (Math.abs(y - lastY) < 8 && !atEnd) return;
    bar.classList.toggle("is-hidden", y > lastY && y > 120 && !atEnd);
    lastY = y;
  }, { passive: true });
}

// 🎁 « Vous aussi, créez le vôtre » : en bas de page pour les invités (pas l'organisateur), lien parrainé.
function inviteToCreate(ev) {
  if (ev.isOwner || document.getElementById("ref-card")) return;
  const card = document.createElement("a");
  card.id = "ref-card";
  card.className = "ref-card";
  card.href = `/edit?ref=${encodeURIComponent(ev.slug)}`; // on crée d'abord, le compte est demandé à la fin
  card.innerHTML = `<span>🎉</span><span><b>${tr("Vous aussi, partagez votre événement")}</b><small>${tr("Faire-part, live et souvenirs : gratuit, en 2 minutes")}</small></span><i>›</i>`;
  (document.querySelector("main.container") || document.querySelector("main") || document.body).append(card);
}
