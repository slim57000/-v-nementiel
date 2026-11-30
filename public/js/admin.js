// Interface d'administration : utilisateurs, événements, signalements, événements de démonstration.
import { api, $, esc, toast, formatDate, goLogin, EVENT_TYPES, LOCALE, backButton } from "./common.js";
backButton();

let tab = "events";
let timer;
let visFilter = ""; // onglet Événements : « » tous, public, unlisted, private
let pendingOnly = false; // onglet Événements filtré sur ceux qui attendent une validation

const row = (main, sub, actions) => `
  <div class="admin-row"><div class="admin-main">${main}<div class="muted small">${sub}</div></div><div class="admin-actions">${actions}</div></div>`;

const me = await api("/api/auth/me").catch(() => ({}));
// Page réservée : sans droits d'administration, on ne montre même pas l'interface (les données restent protégées par l'API).
if (!me.isAdmin) { location.replace(me.id ? "/dashboard" : "/connexion?next=%2Fadmin"); await new Promise(() => {}); }

const views = {
  async reels(q) {
    const list = await api(`/api/admin/reels?q=${encodeURIComponent(q)}`);
    if (!list.length) return '<p class="muted" style="text-align:center">Aucun réel publié.</p>';
    return `<div class="adm-reels">${list.map((r) => `<div class="adm-reel${r.reports >= 3 ? " hidden-reel" : ""}">
      ${r.thumb ? `<video src="${esc(r.src)}" poster="${esc(r.thumb)}" controls playsinline preload="none"></video>`
        : `<video src="${esc(r.src)}#t=0.3" controls playsinline muted preload="metadata"></video>`}
      <b>${esc(r.name)}</b><small>${esc(r.caption || "")}</small>
      <small class="muted">${esc(new Date(r.at).toLocaleString("fr-FR"))}${r.reports ? ` · <span class="report-badge">⚠️ ${r.reports}${r.reports >= 3 ? " · masqué" : ""}</span>` : ""}</small>
      <div class="adm-reel-act">${r.reports ? `<button class="btn btn-light btn-sm" data-act="reel-restore" data-id="${esc(r.id)}">✅ Rétablir</button>` : ""}
      <button class="btn btn-danger btn-sm" data-act="reel-del" data-id="${esc(r.id)}">🗑️ Supprimer</button></div></div>`).join("")}</div>`;
  },
  async events(q) {
    const list = await api(`/api/admin/events?q=${encodeURIComponent(q)}${pendingOnly ? "&pending=1" : ""}${visFilter ? `&vis=${visFilter}` : ""}`);
    const chips = `<div class="adm-vis">${[["", "Tous"], ["public", "🔓 Publics"], ["unlisted", "👁️ Non répertoriés"], ["private", "🔒 Privés"]]
      .map(([v, l]) => `<button type="button" class="btn btn-sm ${visFilter === v ? "" : "btn-light"}" data-act="vis" data-vis="${v}">${l}</button>`).join("")}</div>`;
    const head = pendingOnly ? `<p class="muted small" style="text-align:center">⏳ ${list.length} événement(s) en attente de validation · <button class="btn btn-ghost btn-sm" data-act="all-events">Tout voir</button></p>` : "";
    return chips + head + (list.map((e) => row(
      `<b>${esc(e.name)}</b> ${e.pending ? '<span class="badge">⏳ En attente</span>' : ""} ${e.suspended ? '<span class="badge private">Suspendu</span>' : ""} ${e.reports ? `<span class="report-badge">⚠️ ${e.reports}</span>` : ""}`,
      `${EVENT_TYPES[e.type]?.label || e.type} · ${esc(formatDate(e.date, "00:00").split(" à")[0])} · ${esc(e.location)} · ${esc(e.organizer)} · ${{ private: "🔒 Privé", unlisted: "👁️ Non répertorié" }[e.visibility] || "🔓 Public"}`,
      `<a class="btn btn-light btn-sm" href="/e/${esc(e.slug)}" target="_blank">Voir</a>
       ${e.pending ? `<button class="btn btn-sm" data-act="approve" data-id="${e.id}" data-on="true">✅ Valider</button>
       <button class="btn btn-ghost btn-sm" data-act="approve" data-id="${e.id}" data-on="false">✋ Refuser</button>` : ""}
       <button class="btn btn-ghost btn-sm" data-act="suspend" data-id="${e.id}" data-on="${!e.suspended}">${e.suspended ? "Réactiver" : "Suspendre"}</button>
       <button class="btn btn-danger btn-sm" data-act="delete-event" data-id="${e.id}">Supprimer</button>`,
    )).join("") || "<p class='muted'>Aucun événement.</p>");
  },
  async organizers(q) {
    const list = await api(`/api/admin/organizers?q=${encodeURIComponent(q)}`);
    return list.map((o) => row(
      `<b>${esc(o.email)}</b> ${o.superAdmin ? '<span class="badge">👑 Admin principal</span>' : o.admin ? `<span class="badge">Admin${o.adminUntil ? ` · jusqu'au ${until(o.adminUntil)}` : ""}</span>` : ""} ${o.blocked ? '<span class="badge private">Bloqué</span>' : ""} ${o.premium ? `<span class="badge">✨ Premium${o.premiumUntil ? ` · jusqu'au ${until(o.premiumUntil)}` : ""}</span>` : ""}`,
      `${o.events} événement(s) · inscrit le ${new Date(o.createdAt).toLocaleDateString(LOCALE)}`,
      (o.superAdmin ? "" : `<button class="btn btn-light btn-sm" data-act="admin" data-id="${o.id}" data-on="${!o.admin}">${o.admin ? "Retirer admin" : "👑 Passer admin"}</button> ${o.admin ? `<button class="btn btn-ghost btn-sm" data-act="admin-dur" data-id="${o.id}">⏱ Durée admin</button> ` : ""}`)
      + `<button class="btn btn-light btn-sm" data-act="premium" data-id="${o.id}" data-on="${!o.premium}">${o.premium ? "Retirer Premium" : "✨ Passer Premium"}</button>${o.premium ? ` <button class="btn btn-ghost btn-sm" data-act="premium-dur" data-id="${o.id}">⏱ Durée Premium</button>` : ""}`
      + (o.ageLock ? ` <span class="badge" style="background:#fef3c7;color:#92400e">🔒 Âge (moins de 15 ans saisi)</span> <button class="btn btn-sm" data-act="age-unlock" data-id="${o.id}">Lever le verrou d'âge</button>` : "")
      + (o.admin ? "" : ` <button class="btn ${o.blocked ? "btn-light" : "btn-danger"} btn-sm" data-act="block" data-id="${o.id}" data-on="${!o.blocked}">${o.blocked ? "Débloquer" : "Bloquer"}</button>`
        + ` <button class="btn btn-danger btn-sm" data-act="del-user" data-id="${o.id}" data-email="${esc(o.email)}">🗑️ Supprimer</button>`),
    )).join("") || "<p class='muted'>Aucun utilisateur.</p>";
  },
  async reports() {
    const list = await api("/api/admin/reports");
    const kinds = { message: "💬 Message du chat", photo: "📷 Photo", guestbook: "✍️ Livre d'or", event: "🎉 Événement" };
    const cards = list.map((r) => {
      const c = r.content;
      const media = c?.url ? (/\.(mp4|webm|mov)(\?|#|$)/i.test(c.url) ? `<video src="${esc(c.url)}#t=0.5" controls playsinline preload="metadata"></video>` : `<img src="${esc(c.url)}" alt="" loading="lazy">`) : "";
      return `<section class="card mod-card">
        <div class="mod-head"><b>${kinds[r.kind] || r.kind}</b>${r.count > 1 ? ` <span class="report-badge">⚠️ ${r.count} signalements</span>` : ""}${r.autoHidden ? ' <span class="badge private">🙈 Masqué automatiquement</span>' : ""}
          <small class="muted">sur « ${esc(r.eventName)} » · ${new Date(r.createdAt).toLocaleString(LOCALE)}</small></div>
        ${c ? `<div class="mod-content">${media}${c.text ? `<p>${esc(c.text)}</p>` : ""}<small class="muted">Publié par : ${esc(c.name || "Invité")}${r.banned ? " · ⛔ déjà bloqué" : ""}</small></div>`
          : `<p class="muted small">Contenu déjà supprimé.</p>`}
        <p class="small"><b>Motif :</b> ${esc(r.reasons.join(" · ") || "Sans motif")}</p>
        <div class="mod-actions">
          ${c ? `<button class="btn btn-sm mod-del" data-act="mod-remove" data-id="${r.id}" data-ids="${r.ids.join(",")}">🗑️ ${r.kind === "event" ? "Suspendre l'événement" : "Supprimer le contenu"}</button>` : ""}
          ${c?.author ? `<button class="btn btn-sm mod-ban" data-act="mod-ban" data-id="${r.id}" data-ids="${r.ids.join(",")}">⛔ Supprimer + bloquer l'auteur</button>` : ""}
          ${r.eventSlug ? `<a class="btn btn-light btn-sm" href="/e/${esc(r.eventSlug)}" target="_blank">Voir l'événement</a>` : ""}
          <button class="btn btn-ghost btn-sm" data-act="close-report" data-id="${r.id}" data-ids="${r.ids.join(",")}">✅ Rien à signaler</button>
        </div></section>`;
    }).join("") || "<p class='muted'>Aucun signalement 🎉</p>";
    return cards + await modHistory();
  },
  async contact() {
    const list = await api("/api/admin/contact");
    return list.map((m) => `<section class="card contact-msg">
      <div class="admin-main"><b>${esc(m.name || "Sans nom")}</b> · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>
        ${m.replied ? '<span class="badge">✅ Répondu</span>' : '<span class="badge private">Nouveau</span>'}
        <div class="muted small">${esc(m.subject || "")} · ${new Date(m.at).toLocaleString(LOCALE)}</div></div>
      <p style="white-space:pre-line">${esc(m.message)}</p>
      ${m.replied ? `<p class="muted small" style="white-space:pre-line">↳ Réponse de ${esc(m.replied.by)} (${new Date(m.replied.at).toLocaleString(LOCALE)}) :\n${esc(m.replied.text)}</p>` : ""}
      <textarea data-reply="${esc(m.id)}" rows="3" placeholder="Votre réponse (envoyée par email)…"></textarea>
      <div class="row" style="gap:8px;margin-top:8px">
        <button class="btn btn-sm" data-act="reply" data-id="${esc(m.id)}">✉️ Répondre</button>
        <button class="btn btn-ghost btn-sm" data-act="del-contact" data-id="${esc(m.id)}">🗑️ Supprimer</button>
      </div></section>`).join("") || "<p class='muted'>Aucun message reçu.</p>";
  },
  async audience() {
    const a = await api("/api/admin/analytics?days=30").catch(() => ({ days: [{ date: "", views: 0, visitors: 0 }], pages: [], sources: [], devices: [], langs: [] }));
    const max = Math.max(1, ...a.days.map((d) => d.views));
    const sum = (k) => a.days.reduce((n, d) => n + d[k], 0);
    const list = (rows, label) => `<h3 style="font-size:.9rem;margin:16px 0 6px">${label}</h3>${rows.length ? rows.map(([k, n]) => `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border)"><span>${esc(k)}</span><b>${n}</b></div>`).join("") : '<p class="muted small">Pas encore de données.</p>'}`;
    const live = await liveNow().catch(() => `<section class="card"><p class="muted small">🟢 Vue « En direct » indisponible : le serveur doit être redémarré (sudo systemctl restart mafeliza).</p></section>`);
    return `<div id="live-now">${live}</div>
      <section class="card">
      <h2 style="font-size:1rem">📈 Audience · 30 derniers jours</h2>
      <div class="admin-stats">${[["Pages vues", sum("views")], ["Visiteurs", sum("visitors")], ["Aujourd'hui", a.days.at(-1).visitors]].map(([l, n]) => `<div><b>${n}</b><small>${l}</small></div>`).join("")}</div>
      <div style="display:flex;align-items:flex-end;gap:3px;height:120px;margin:16px 0 4px">${a.days.map((d) => `<i title="${d.date} : ${d.views} vues, ${d.visitors} visiteurs" style="flex:1;background:linear-gradient(#fd1a85,#c60bd2);border-radius:4px 4px 0 0;height:${Math.max(2, (d.views / max) * 100)}%"></i>`).join("")}</div>
      <p class="muted small" style="margin:0">Pages vues par jour · sans cookie, aucune donnée personnelle conservée</p>
      ${list(a.pages, "Pages les plus vues")}${list(a.sources, "D'où viennent les visiteurs")}${list(a.devices, "Appareils")}${list(a.countries || [], "Pays (fuseau horaire)")}${list(a.langs, "Langue")}
    </section>`;
  },
  async notifs() {
    const sent = await api("/api/admin/notify").catch(() => []);
    return `<section class="card">
      <h2 style="font-size:1rem">📣 Envoyer une notification à tous</h2>
      <p class="muted small">Reçue dans la cloche 🔔 de chaque utilisateur, et en notification sur le téléphone de ceux qui les ont activées. Les notifications automatiques (messages, réponses, rappels J-1, début du live, replay) partent toutes seules.</p>
      <input id="n-title" maxlength="80" placeholder="Titre (ex. Nouveauté !)">
      <textarea id="n-body" maxlength="200" rows="2" placeholder="Message" style="margin-top:8px"></textarea>
      <input id="n-url" placeholder="Lien (facultatif, ex. /decouvrir)" style="margin-top:8px">
      <button class="btn btn-block" data-act="notify" style="margin-top:8px">📣 Envoyer</button>
      ${sent.length ? `<h3 style="font-size:.9rem;margin:16px 0 6px">Notifications envoyées</h3>${sent.map((n) => `<div class="admin-row" style="display:flex;gap:10px;align-items:center;padding:8px 0">
        <div style="flex:1;min-width:0"><b>${esc(n.title)}</b><div class="muted small">${esc(n.body)}</div><small class="muted">${new Date(n.at).toLocaleString("fr-FR")} · ${n.users} compte(s)</small></div>
        <button class="btn btn-ghost btn-sm" data-act="unnotify" data-nid="${esc(n.nid)}">🗑 Supprimer</button></div>`).join("")}` : ""}
      </section>`;
  },
  async settings() {
    const s = await api("/api/admin/settings");
    const { pages, seo, defaults } = await api("/api/admin/seo").catch(() => ({ pages: {}, seo: {} }));
    const DEF = { "/": ["MaFeliza — Vos événements, ensemble", "Le premier réseau social dédié à tous vos événements. Partagez l'émotion avant, pendant, après."], "/connexion": ["MaFeliza — Connexion", ""], "/decouvrir": ["Découvrir — MaFeliza", ""], ...defaults };
    const seoBlock = Object.entries(pages).map(([path, label]) => `<div class="seo-page" data-path="${esc(path)}">
      <h3 style="font-size:.95rem;margin:14px 0 6px">${esc(label)} <span class="muted small">mafeliza.com${esc(path === "/" ? "" : path)}</span></h3>
      <input class="seo-title" maxlength="70" placeholder="${esc(DEF[path]?.[0] || "")}" value="${esc(seo[path]?.title || "")}">
      <textarea class="seo-desc" rows="2" maxlength="170" placeholder="${esc(DEF[path]?.[1] || "Description (160 caractères max)")}" style="margin-top:6px">${esc(seo[path]?.description || "")}</textarea>
      <div class="seo-preview"><small>mafeliza.com${esc(path === "/" ? "" : path)}</small><b></b><span></span></div></div>`).join("");
    return `<section class="card">
      <h2 style="font-size:1rem">✅ Validation des événements</h2>
      <p class="muted small">Automatique : chaque nouvel événement apparaît tout de suite dans Découvrir. Manuelle : il attend votre validation (son lien marche quand même pour les invités).</p>
      <div class="segments" id="moderation">
        <button data-mod="auto" class="${s.moderation === "auto" ? "active" : ""}">⚡ Automatique</button>
        <button data-mod="manual" class="${s.moderation === "manual" ? "active" : ""}">✋ Manuelle</button>
      </div>
      ${s.moderation === "manual" ? `<button class="btn btn-light btn-block" data-act="show-pending" style="margin-top:10px">⏳ Événements en attente (${s.pending})</button>` : ""}
      </section>
      <section class="card">
      <h2 style="font-size:1rem">🩺 Bilan santé</h2>
      <p class="muted small">Disque, mémoire, base de données, stockage et live : pour voir venir les limites.</p>
      <button class="btn btn-light btn-block" data-act="health">🩺 Lancer le bilan</button>
      <pre id="health-result" class="apple-result hidden"></pre>
      </section>
      <section class="card">
      <h2 style="font-size:1rem">🍎 Connexion Apple</h2>
      <p class="muted small">Vérifie les réglages du serveur et demande à Apple s'ils sont acceptés.</p>
      <button class="btn btn-light btn-block" data-act="apple-check">🍎 Tester la connexion Apple</button>
      <pre id="apple-result" class="apple-result hidden"></pre>
      </section>
      <section class="card">
      <h2 style="font-size:1rem">🔎 Référencement Google</h2>
      <p class="muted small">Titre et texte affichés sous MaFeliza dans Google (et dans les aperçus WhatsApp). Laissez vide pour garder le texte par défaut. Google met quelques jours à les prendre en compte.</p>
      ${seoBlock}
      <h3 style="font-size:.95rem;margin:16px 0 6px">Validation Google Search Console / Bing</h3>
      <p class="muted small">Collez le code (ou la balise &lt;meta&gt; entière) donné par Search Console → « Balise HTML ». Ensuite, ajoutez le plan du site : <b>https://mafeliza.com/sitemap.xml</b></p>
      <input id="verify-google" placeholder="Code Google" value="${esc(seo._verify?.google || "")}">
      <input id="verify-bing" placeholder="Code Bing (facultatif)" value="${esc(seo._verify?.bing || "")}" style="margin-top:6px">
      <button class="btn btn-block" data-act="seo-save" style="margin-top:12px">💾 Enregistrer le référencement</button>
      </section>
      <section class="card">
      <h2 style="font-size:1rem">Plateforme live par défaut</h2>
      <p class="muted small">Proposée aux organisateurs et caméramans lors de l'ajout d'une caméra.</p>
      <div class="segments" id="platform">
        <button data-p="youtube" class="${s.defaultLivePlatform === "youtube" ? "active" : ""}">YouTube</button>
        <button data-p="twitch" class="${s.defaultLivePlatform === "twitch" ? "active" : ""}">Twitch</button>
      </div></section>
      <section class="card">
      <h2 style="font-size:1rem">Événements de démonstration</h2>
      <p class="muted small">50 faux événements (mariages, anniversaires…) créés sous le compte demo@evermoments.app, pour remplir Découvrir et l'accueil.</p>
      <button class="btn btn-block" data-demo="add"><b style="font-size:1.15em;line-height:1">+</b> Créer 50 événements</button>
      <button class="btn btn-ghost btn-block" data-demo="del" style="margin-top:8px">🗑️ Supprimer les événements de démo</button>
      <button class="btn btn-light btn-block" data-demo="msg" style="margin-top:8px">💬 Recevoir des messages privés de test</button>
      <button class="btn btn-light btn-block" data-demo="invite" style="margin-top:8px">💌 Recevoir un faire-part de test</button>
      <button class="btn btn-light btn-block" data-demo="album" style="margin-top:8px">📖 Créer un album souvenir de test</button>
      </section>
      <section class="card">
      <h2 style="font-size:1rem">Journal des actions</h2>
      <p class="muted small">Les 100 dernières actions d'administration (qui, quoi, quand).</p>
      <div class="audit">${(await api("/api/admin/audit")).map((a) => `<div class="audit-row"><b>${esc(a.by)}</b> · ${esc(a.action)}${a.detail ? ` <span class="muted">(${esc(a.detail)})</span>` : ""}<br><span class="muted small">${new Date(a.at).toLocaleString(LOCALE)}</span></div>`).join("") || '<p class="muted small">Aucune action pour le moment.</p>'}</div>
      </section>`;
  },
};

// Compteurs en haut de l'administration.
async function stats() {
  const s = await api("/api/admin/stats").catch(() => null);
  if (!s) return;
  const tile = (n, label) => `<div><b>${n}</b><span>${label}</span></div>`;
  $("#stats").innerHTML = tile(s.users, "Utilisateurs") + tile(s.premium, "Premium") + tile(s.events, "Événements")
    + tile(s.upcoming, "À venir") + tile(s.today, "Aujourd'hui") + tile(s.private, "🔒 Privés") + tile(s.unlisted, "🔗 Non répert.");
  $("#contact-count").textContent = s.contact ? `(${s.contact})` : "";
}
stats();

// Durée d'un rôle : fenêtre avec raccourcis, saisie libre, « Illimité » (0) et « Annuler » (null).
function askDays(role) {
  return new Promise((resolve) => {
    document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="days-sheet" role="dialog" aria-modal="true"><div class="card" style="text-align:center">
      <h2 style="margin-top:0">⏱ Durée · ${esc(role)}</h2>
      <div class="choices" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        ${[[7, "7 jours"], [30, "30 jours"], [90, "3 mois"], [365, "1 an"]].map(([d, l]) => `<button type="button" class="btn btn-light" data-days="${d}">${l}</button>`).join("")}
      </div>
      <div style="display:flex;gap:8px;margin-top:10px"><input id="days-custom" type="number" inputmode="numeric" min="1" max="3650" placeholder="Nombre de jours" style="flex:1;text-align:center"><button type="button" class="btn" id="days-ok">OK</button></div>
      <button type="button" class="btn btn-light btn-block" data-days="0" style="margin-top:10px">♾️ Illimité</button>
      <button type="button" class="btn btn-ghost btn-block" id="days-cancel" style="margin-top:8px">Annuler</button>
    </div></div>`);
    const sheet = $("#days-sheet");
    const done = (v) => { sheet.remove(); resolve(v); };
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet || e.target.id === "days-cancel") return done(null);
      const d = e.target.closest("[data-days]")?.dataset.days;
      if (d !== undefined) return done(Number(d));
      if (e.target.id === "days-ok") {
        const n = Math.round(Number($("#days-custom").value));
        if (!(n >= 1 && n <= 3650)) return toast("Entrez un nombre de jours (1 à 3650)");
        done(n);
      }
    });
  });
}
const until = (ms) => new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

// « En direct » : rafraîchi tout seul toutes les 5 s tant que l'onglet Audience est affiché.
const PAGE_NAMES = { "/": "Accueil", "/decouvrir": "Découvrir", "/dashboard": "Mes événements", "/edit": "Création d'événement", "/live": "Regarde un live",
  "/lk": "Regarde un live", "/cameraman": "Filme un live 🎥", "/messages": "Messages", "/amis": "Amis", "/profil": "Profil", "/fil": "Fil", "/connexion": "Connexion",
  "/faire-part": "Faire-part", "/album": "Album", "/admin": "Administration", "/e/…": "Page d'un événement" };
const pageName = (p) => PAGE_NAMES[p.split("?")[0]] || PAGE_NAMES[p.replace(/^\/e\/.*/, "/e/…")] || p;
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `depuis ${m} min` : `depuis ${Math.floor(m / 60)} h ${m % 60}`; };
let lastTotal = null;
async function liveNow() {
  const o = await api(`/api/admin/online?t=${Date.now()}`, { cache: "no-store" });
  const bump = lastTotal != null && o.total !== lastTotal ? " live-bump" : "";
  lastTotal = o.total;
  return `<section class="card live-now">
    <div class="live-head"><span class="live-dot"></span><h2 style="font-size:1rem;margin:0">En direct sur MaFeliza</h2>
      <a href="#" data-act="refresh-audience" class="muted small" style="margin-left:auto">↻ Actualiser</a></div>
    <div class="live-big${bump}"><b>${o.total}</b><span>${o.total > 1 ? "personnes sur le site en ce moment" : "personne sur le site en ce moment"}</span></div>
    <div class="admin-stats">${[["Utilisateurs connectés", o.logged], ["Visiteurs non connectés", o.total - o.logged]].map(([l, n]) => `<div><b>${n}</b><small>${l}</small></div>`).join("")}</div>
    ${o.pages.length ? `<h3 style="font-size:.9rem;margin:16px 0 6px">Où sont-ils ?</h3>${o.pages.map(([p, n]) => `<div class="live-bar"><span>${esc(pageName(p))}</span><i style="width:${Math.max(8, (n / o.total) * 100)}%"></i><b>${n}</b></div>`).join("")}` : ""}
    ${o.people.length ? `<h3 style="font-size:.9rem;margin:16px 0 6px">Qui est là ?</h3><div class="live-people">${o.people.map((v) => `<div class="live-person"><span class="live-av">${v.name ? esc(v.name.trim()[0] || "?").toUpperCase() : "👤"}</span><div style="flex:1;min-width:0"><b>${v.name ? esc(v.name) : "Visiteur"}</b> <small class="muted">${v.device}</small><div class="muted small">${esc(pageName(v.path))} · ${ago(v.since)}</div></div></div>`).join("")}</div>` : ""}
    <p class="muted small" style="margin:12px 0 0">Actifs sur les 2 dernières minutes · mis à jour toutes les 5 s</p>
  </section>`;
}
async function refreshLive(manual) {
  const box = document.getElementById("live-now");
  if (!box) return;
  try { box.innerHTML = await liveNow(); if (manual) toast("Mis à jour ✔"); } catch { /* réessaie au prochain tour */ }
}
setInterval(() => { if (tab === "audience" && !document.hidden) refreshLive(); }, 5000);

// Aperçu « façon Google » du référencement, mis à jour pendant la saisie.
function seoPreview() {
  document.querySelectorAll(".seo-page").forEach((el) => {
    const t = el.querySelector(".seo-title"), d = el.querySelector(".seo-desc");
    el.querySelector(".seo-preview b").textContent = t.value || t.placeholder;
    el.querySelector(".seo-preview span").textContent = d.value || d.placeholder || "—";
  });
}
document.addEventListener("input", (e) => { if (e.target.closest(".seo-page")) seoPreview(); });

async function render() {
  $("#q").classList.toggle("hidden", ["reports", "settings", "contact", "audience", "notifs"].includes(tab));
  try {
    $("#content").innerHTML = await views[tab]($("#q").value.trim());
    seoPreview();
  } catch (err) {
    if (err.status === 401) return goLogin();
    $("#content").innerHTML = `<p class="error">${esc(err.message)}</p>`;
  }
}

$("#tabs").addEventListener("click", (e) => {
  if (!e.target.dataset.tab) return;
  tab = e.target.dataset.tab;
  pendingOnly = false;
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b === e.target));
  $("#q").value = "";
  render();
});
$("#q").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(render, 300); });

$("#content").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-act]");
  if (btn?.dataset.act === "vis") { visFilter = btn.dataset.vis; render(); return; }
  if (btn?.dataset.act === "reel-del" || btn?.dataset.act === "reel-restore") {
    const del = btn.dataset.act === "reel-del";
    if (del && !confirm("Supprimer définitivement ce réel ?")) return;
    try { await api(`/api/admin/reels/${encodeURIComponent(btn.dataset.id)}${del ? "" : "/restore"}`, { method: del ? "DELETE" : "POST" }); render(); }
    catch (err) { alert(err.message); }
    return;
  }
  if (btn?.dataset.act === "health") {
    const out = $("#health-result");
    out.classList.remove("hidden"); out.textContent = "Bilan en cours…";
    try {
      const h = await api("/api/admin/health");
      const warn = (bad) => (bad ? "⚠️" : "✅");
      const d = h.disk;
      out.textContent = [
        d ? `${warn(d.free < 5)} Disque : ${d.free} Go libres sur ${d.total} Go` : "Disque : —",
        `${warn(h.memory.free < 0.3)} Mémoire : ${h.memory.free} Go libres sur ${h.memory.total} Go (site : ${h.memory.app} Mo)`,
        `${warn(h.load > h.cpus)} Charge : ${h.load.toFixed(2)} pour ${h.cpus} processeur(s)`,
        `${warn(h.database !== "Supabase")} Base : ${h.database}`,
        `${warn(h.storage !== "Supabase Storage")} Photos et vidéos : ${h.storage}`,
        `${warn(h.live !== "LiveKit Cloud")} Live : ${h.live}`,
        `👥 Connectés en ce moment : ${h.online}`,
        `⏱ Serveur démarré il y a ${h.uptime} h`,
        "", "⚠️ = à surveiller quand le nombre d'utilisateurs augmente.",
      ].join("\n");
    } catch (err) { out.textContent = err.message; }
    return;
  }
  if (btn?.dataset.act === "show-pending" || btn?.dataset.act === "all-events") {
    pendingOnly = btn.dataset.act === "show-pending";
    tab = "events";
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === "events"));
    $("#q").value = "";
    return render();
  }
  if (btn?.dataset.act === "apple-check") {
    const out = $("#apple-result");
    out.classList.remove("hidden"); out.textContent = "Test en cours…";
    try {
      const r = await api("/api/admin/apple-check");
      out.textContent = `${r.verdict}\n\nServices ID : ${r.clientId || "— manquant"}\nTeam ID : ${r.teamId || "— manquant"}\nKey ID : ${r.keyId || "— manquant"}\nClé .p8 lue : ${r.keyLoaded ? "oui" : "NON"}\nRéponse d'Apple : ${r.apple || "—"}\nReturn URL attendue : ${r.redirectUri}`;
    } catch (err) { out.textContent = err.message; }
    return;
  }
  if (btn?.dataset.act === "seo-save") {
    const body = {};
    document.querySelectorAll(".seo-page").forEach((el) => { body[el.dataset.path] = { title: el.querySelector(".seo-title").value, description: el.querySelector(".seo-desc").value }; });
    body._verify = { google: $("#verify-google").value, bing: $("#verify-bing").value };
    try { await api("/api/admin/seo", { method: "PUT", body }); toast("Référencement enregistré ✔"); } catch (err) { toast(err.message); }
    return;
  }
  if (btn?.dataset.act === "refresh-audience") { e.preventDefault(); refreshLive(true); return; }
  if (btn?.dataset.act === "notify") {
    try {
      const r = await api("/api/admin/notify", { method: "POST", body: { title: $("#n-title").value, body: $("#n-body").value, url: $("#n-url").value || "/dashboard" } });
      toast(`Notification envoyée à ${r.users} utilisateur(s) ✔`);
      render();
    } catch (err) { toast(err.message); }
    return;
  }
  if (btn?.dataset.act === "unnotify") {
    if (!confirm("Retirer cette notification de la cloche de tous les utilisateurs ?")) return;
    btn.disabled = true;
    try { await api(`/api/admin/notify/${encodeURIComponent(btn.dataset.nid)}`, { method: "DELETE" }); toast("Notification supprimée ✔"); render(); }
    catch (err) { toast(err.message); btn.disabled = false; }
    return;
  }
  if (btn?.dataset.act === "reply") {
    const text = document.querySelector(`[data-reply="${btn.dataset.id}"]`).value.trim();
    if (!text) return toast("Écrivez votre réponse.");
    btn.disabled = true;
    try { await api(`/api/admin/contact/${btn.dataset.id}/reply`, { method: "POST", body: { text } }); toast("Réponse envoyée ✉️"); stats(); render(); }
    catch (err) { toast(err.message); btn.disabled = false; }
    return;
  }
  if (btn?.dataset.act === "del-contact") {
    if (!confirm("Supprimer ce message ?")) return;
    await api(`/api/admin/contact/${btn.dataset.id}`, { method: "DELETE" }).catch(() => {});
    stats(); return render();
  }
  const { act, id, on, p, demo, mod, ids } = e.target.dataset;
  try {
    if (demo) {
      if (demo === "del" && !confirm("Supprimer tous les événements de démonstration ?")) return;
      e.target.disabled = true;
      if (demo === "invite") {
        await api("/api/admin/demo-invitation", { method: "POST" });
        e.target.disabled = false;
        return toast("Faire-part reçu de Awa (démo) — ouvrez Messages 💌");
      }
      if (demo === "album") {
        const a = await api("/api/admin/demo-album", { method: "POST" });
        location.href = `/album?id=${a.id}`;
        return;
      }
      if (demo === "msg") {
        const m = await api("/api/admin/demo-messages", { method: "POST" });
        e.target.disabled = false;
        return toast(`${m.count} messages reçus de ${m.from} — ouvrez Messages 💬`);
      }
      const r = await api("/api/admin/demo", { method: demo === "add" ? "POST" : "DELETE" });
      e.target.disabled = false;
      return toast(demo === "add" ? `${r.created} événements créés ✔` : `${r.deleted} événements supprimés`);
    }
    if (p) {
      await api("/api/admin/settings", { method: "PUT", body: { defaultLivePlatform: p } });
      toast("Réglage enregistré");
    }
    if (mod) {
      if (mod === "auto" && !confirm("Repasser en automatique publie tous les événements en attente. Continuer ?")) return;
      await api("/api/admin/moderation", { method: "PUT", body: { mode: mod } });
      toast(mod === "manual" ? "Validation manuelle activée ✋" : "Validation automatique ⚡");
    }
    if (act === "approve") {
      await api(`/api/admin/events/${id}/approve`, { method: "POST", body: { approved: on === "true" } });
      toast(on === "true" ? "Événement publié ✔" : "Événement gardé hors de Découvrir");
    }
    if (act === "suspend") await api(`/api/admin/events/${id}/suspend`, { method: "POST", body: { suspended: on === "true" } });
    if (act === "delete-event") {
      if (!confirm("Supprimer définitivement cet événement et tous ses contenus ?")) return;
      await api(`/api/admin/events/${id}`, { method: "DELETE" });
    }
    if (act === "admin") {
      const days = on === "true" ? await askDays("Administrateur") : 0;
      if (days === null) return;
      if (on === "true" || confirm("Retirer les droits d'administration à cet utilisateur ?")) {
        await api(`/api/admin/organizers/${id}/admin`, { method: "POST", body: { admin: on === "true", days } });
        toast(on === "true" ? "Utilisateur nommé administrateur 👑" : "Droits d'administration retirés");
        render();
      }
    }
    if (act === "admin-dur" || act === "premium-dur") {
      const admin = act === "admin-dur";
      const days = await askDays(admin ? "Administrateur" : "Premium");
      if (days === null) return;
      await api(`/api/admin/organizers/${id}/${admin ? "admin" : "premium"}`, { method: "POST", body: { [admin ? "admin" : "premium"]: true, days } });
      toast(days ? `Durée enregistrée : ${days} jour(s)` : "Durée retirée : rôle illimité ♾️");
      render();
    }
    if (act === "premium") {
      const days = on === "true" ? await askDays("Premium") : 0;
      if (days === null) return;
      await api(`/api/admin/organizers/${id}/premium`, { method: "POST", body: { premium: on === "true", days } });
      toast(on === "true" ? "Compte passé en Premium ✨" : "Premium retiré");
      render();
    }
    if (act === "del-user") {
      if (!confirm(`Supprimer définitivement le compte ${e.target.dataset.email} ?\nSes événements, photos, messages et replays seront effacés. C'est irréversible.`)) return;
      await api(`/api/admin/organizers/${id}`, { method: "DELETE" });
      toast("Compte supprimé ✔");
    }
    if (act === "age-unlock") {
      await api(`/api/admin/organizers/${id}/age-unlock`, { method: "POST" });
      toast("Verrou d'âge levé : la date de naissance sera redemandée à sa prochaine visite.");
    }
    if (act === "block") {
      if (on === "true" && !confirm("Bloquer cet utilisateur ? Ses événements seront suspendus.")) return;
      await api(`/api/admin/organizers/${id}/block`, { method: "POST", body: { blocked: on === "true" } });
    }
    if (act === "close-report") await api(`/api/admin/reports/${id}?ids=${encodeURIComponent(ids || id)}`, { method: "DELETE" });
    if (act === "mod-unban") {
      if (!confirm("Débloquer cette personne ? Elle pourra de nouveau publier.")) return;
      await api(`/api/admin/bans/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Auteur débloqué ✔");
    }
    if (act === "mod-remove" || act === "mod-ban") {
      const ban = act === "mod-ban";
      if (!confirm(ban ? "Supprimer ce contenu et bloquer son auteur sur tout MaFeliza ? Il ne pourra plus rien publier." : "Supprimer définitivement ce contenu ?")) return;
      await api(`/api/admin/reports/${id}/remove`, { method: "POST", body: { ids, ban } });
      toast(ban ? "Contenu supprimé, auteur bloqué ✔" : "Contenu supprimé ✔");
    }
    if (act || p || mod) render();
  } catch (err) { toast(err.message); }
});

render();

// 🛡️ Bas de l'onglet Signalements : comment marche la modération, auteurs bloqués, historique des décisions.
async function modHistory() {
  const { log, banned } = await api("/api/admin/moderation-log").catch(() => ({ log: [], banned: [] }));
  const ACT = { remove: "🗑️ Contenu supprimé", ban: "⛔ Supprimé + auteur bloqué", ok: "✅ Rien à signaler", unban: "🔓 Auteur débloqué" };
  return `<section class="card mod-card mod-help"><b>🛡️ Comment ça marche</b>
      <p class="small muted">Insultes, propos haineux et spam sont refusés automatiquement avant publication (chat, livre d'or, messages privés, légendes).
      Un contenu signalé par 3 personnes est masqué tout de suite, en attendant votre décision. Vous recevez une notification à chaque nouveau signalement.</p></section>
    <section class="card mod-card"><b>⛔ Auteurs bloqués (${banned.length})</b>
      ${banned.map((b) => `<div class="mod-ban-row"><span>${esc(b.name)}</span><button class="btn btn-light btn-sm" data-act="mod-unban" data-id="${esc(b.author)}">🔓 Débloquer</button></div>`).join("") || '<p class="muted small">Personne.</p>'}</section>
    <section class="card mod-card"><b>📜 Historique des décisions</b>
      ${log.slice(0, 50).map((l) => `<div class="mod-log"><small class="muted">${new Date(l.at).toLocaleString(LOCALE)} · ${esc(l.by || "")}</small>
        <span>${ACT[l.action] || (l.ban ? ACT.ban : ACT.remove)}${l.eventName ? ` · « ${esc(l.eventName)} »` : ""}${l.text ? ` — ${esc(l.text)}` : ""}</span></div>`).join("") || '<p class="muted small">Aucune décision pour le moment.</p>'}</section>`;
}
// Lien des notifications de signalement (/admin#reports) : onglet Signalements ouvert directement.
if (location.hash === "#reports") setTimeout(() => document.querySelector('[data-tab="reports"]')?.click(), 600);
if (location.hash === "#contact") setTimeout(() => document.querySelector('[data-tab="contact"]')?.click(), 600);
