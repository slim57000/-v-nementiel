// Point d'entrée du serveur MaFeliza (Express) : sécurité, routes /api, pages HTML, tâches quotidiennes (rappels, envoi des replays).
import { vapidKey, notify, orgOwner } from "./lib/push.js";
import { saveNativeToken } from "./lib/native-push.js";
import { guestAuthor } from "./lib/guest.js";
import { savePushSub, listFollowerIds, deletePushSub } from "./lib/store.js";
import { remindInvites, sendReplay, liveSoonInvites } from "./lib/invites.js";
import { REALTIME } from "./lib/realtime.js";
import { isPremium } from "./lib/premium.js";
import { reportError } from "./lib/monitor.js";
import { tooFast } from "./lib/limits.js";
import { GOOGLE_ENABLED } from "./lib/google.js";
import { FACEBOOK_ENABLED } from "./lib/facebook.js";
import { APPLE_ENABLED } from "./lib/apple.js";
import { recordHit, ping, onlineOn } from "./lib/analytics.js";
import { getSigned } from "./lib/session.js";
import { migrateSeo, applySeo } from "./lib/seo.js";
import { LANDINGS, renderLanding, landingLinks } from "./lib/landings.js";
import express from "express";
import QRCode from "qrcode";
import { readFileSync, readdirSync, existsSync, watch, statSync, mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve as resolvePath } from "node:path";
import authRoutes, { currentOrganizer, alertAdmins } from "./routes/auth.js";
import eventRoutes from "./routes/events.js";
import reelRoutes from "./routes/reels.js";
import publicRoutes, { eventPayload } from "./routes/public.js";
import { translateMiddleware, translateNames, reqLangFull } from "./lib/translate.js";
import socialRoutes from "./routes/social.js";
import cameramanRoutes from "./routes/cameraman.js";
import adminRoutes from "./routes/admin.js";
import meRoutes from "./routes/me.js";
import { getSetting, setSetting, listEventsOnDate, findOrganizer, listPublicUpcoming, listUnlistedIds, listPendingIds, listPhotos, searchEvents, findOrganizerByEmail } from "./lib/store.js";
import { EMAIL_ENABLED, sendEmail } from "./lib/email.js";
import { eventLang } from "./lib/invites.js";
import { UPLOAD_DIR } from "./lib/uploads.js";
import { mediaJson, serveMedia, localMedia } from "./lib/media-cache.js";
import { findEventBySlug } from "./lib/store.js";
import { SEO_LANGS, localize, withAlternates, sitemapEntries, urlFor } from "./lib/seo-i18n.js";
import { indexNowKey, submitUrls } from "./lib/indexnow.js";
import { DEMO_EMAIL } from "./lib/demo.js";
import { ogCard, ogVersion, OG_ENABLED } from "./lib/og-card.js";
import { ON_VERCEL, missingConfig } from "./lib/config.js";

const PUBLIC_DIR = fileURLToPath(new URL("./public", import.meta.url));

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
// En-têtes de sécurité (aussi appliqués aux fichiers statiques par vercel.json).
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(self), geolocation=()",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    // Politique de sécurité minimale (sans gêner scripts, vidéos et polices) : pas de plugins, pas de <base> détourné,
    // formulaires envoyés seulement au site, page intégrable seulement par MaFeliza.
    "Content-Security-Policy": "object-src 'none'; base-uri 'self'; form-action 'self' https://appleid.apple.com https://accounts.google.com https://www.facebook.com; frame-ancestors 'self'",
  });
  if (req.path.startsWith("/api/")) res.set("Cache-Control", "no-store");
  next();
});
app.use(express.json({ limit: "15mb" })); // images envoyées en base64 (couverture + photo du faire-part)
app.use("/api", mediaJson); // photos et vidéos servies depuis le cache du serveur
app.get(/^\/media\/(.+)$/, serveMedia);

// Configuration incomplète : message explicite plutôt qu'un plantage.
if (missingConfig.length) {
  console.error("Configuration incomplète :", missingConfig.join(", "));
  app.use((req, res) => {
    res.status(503).type("html").send(`<meta name="viewport" content="width=device-width">
      <div style="font-family:sans-serif;max-width:560px;margin:10vh auto;padding:16px">
      <h1>Configuration incomplète</h1><p>Variables d'environnement manquantes sur Vercel :</p>
      <ul>${missingConfig.map((v) => `<li><code>${v}</code></li>`).join("")}</ul>
      <p>Ajoutez-les (Settings → Environment Variables / Storage) puis redéployez.</p></div>`);
  });
}

// Réglages publics lus par le navigateur (identifiant Google Analytics, facultatif).
// Liens qui s'ouvrent directement dans l'application installée (iPhone : liens universels ; Android : App Links).
// « /faire-part » exact : les pages Google /faire-part-gratuit, /faire-part-en-ligne restent dans le navigateur.
// Seules les pages d'événement et de l'espace personnel : jamais l'API, les fichiers ni la page de connexion Google.
const APP_PATHS = ["/e/", "/live", "/simple", "/mur", "/album", "/faire-part", "/dashboard", "/decouvrir", "/messages", "/profil", "/edit", "/cameraman", "/amis", "/fil"];
app.get("/.well-known/apple-app-site-association", (req, res) => res.type("application/json").json({
  applinks: { details: [{ appIDs: [`${process.env.APPLE_TEAM_ID || "8BRT65D9VF"}.fr.mafeliza.app`],
    components: [{ "/": "/" }, ...APP_PATHS.flatMap((p) => p === "/faire-part" ? [{ "/": p }] : [{ "/": `${p}*` }])] }] },
}));
app.get("/.well-known/assetlinks.json", (req, res) => res.json([{
  relation: ["delegate_permission/common.handle_all_urls"],
  target: { namespace: "android_app", package_name: "fr.mafeliza.app",
    // Clé d'envoi + clé de signature Google Play (Play Console → Intégrité de l'appli → SHA-256), dans ANDROID_SHA256.
    sha256_cert_fingerprints: ["85:4A:80:2D:24:75:85:A2:C4:37:47:16:48:FA:B7:C7:24:48:3C:EE:F3:D1:94:63:30:D8:FC:BE:E2:EA:3A:6C",
      ...String(process.env.ANDROID_SHA256 || "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean)] },
}]));

app.get("/api/config", async (req, res) => {
  const [vapidPublicKey, platform] = await Promise.all([vapidKey(), getSetting("defaultLivePlatform").catch(() => null)]);
  res.json({
    gaId: process.env.GA_MEASUREMENT_ID || "",
    metaPixelId: /^\d{5,20}$/.test(process.env.META_PIXEL_ID || "") ? process.env.META_PIXEL_ID : "", // pixel Meta (publicités Facebook / Instagram)
    emailEnabled: EMAIL_ENABLED,
    vapidPublicKey,
    realtime: REALTIME,
    social: [GOOGLE_ENABLED && "google", FACEBOOK_ENABLED && "facebook", APPLE_ENABLED && "apple"].filter(Boolean),
    defaultLivePlatform: platform || "youtube",
    // Mise à jour obligatoire de l'appli (ex. MIN_APP_VERSION=1.0.6 dans .env), à activer une fois la version en ligne sur les stores.
    minAppVersion: process.env.MIN_APP_VERSION || "",
    latestAppVersion: process.env.LATEST_APP_VERSION || "", // dernière version sur les stores (Réglages : « Mettre à jour »)
    // Identifiants publics (non secrets) de la connexion Google native de l'appli.
    ...(GOOGLE_ENABLED && { googleWebClientId: process.env.GOOGLE_CLIENT_ID }),
  });
});

// QR code (SVG) d'un lien : faire-part, invitation au live.
app.get("/api/qr", async (req, res) => {
  const data = String(req.query.data || "");
  if (!/^https?:\/\//.test(data) || data.length > 400) return res.status(400).json({ error: "Lien invalide." });
  const svg = await QRCode.toString(data, { type: "svg", margin: 1, color: { dark: "#1d1a20", light: "#ffffff" } });
  res.type("image/svg+xml").set("Cache-Control", "public, max-age=86400").send(svg);
});

// Abonnement aux notifications push : lié au compte connecté, sinon à l'invité anonyme (réponses à ses messages).
app.post("/api/push/subscribe", async (req, res) => {
  const sub = req.body?.subscription;
  if (!(await vapidKey())) return res.status(503).json({ error: "Notifications non activées." });
  if (!sub?.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) return res.status(400).json({ error: "Abonnement invalide." });
  const organizer = await currentOrganizer(req);
  const owners = [organizer ? orgOwner(organizer.id) : null, `gid:${guestAuthor(req, res)}`].filter(Boolean);
  await savePushSub(owners[0], { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
  res.json({ ok: true });
});
// Formulaire de contact du site : message rangé dans la boîte « Contact » de l'administration.
// Statistiques de fréquentation (sans cookie) : une page vue envoyée par chaque page du site.
app.post("/api/hit", async (req, res) => {
  ping(req, String(getSigned(req, "org") || "").split(":")[0] || null, req.body?.path);
  if (req.body?.ping) return res.status(204).end();
  if (!(await tooFast(`hit:${req.ip}`, 120, 60_000))) recordHit(req, { path: String(req.body?.path || ""), ref: String(req.body?.ref || ""), lang: req.body?.lang, tz: String(req.body?.tz || "").slice(0, 40) });
  res.status(204).end();
});

// Nombre de personnes présentes en ce moment sur la page d'un événement (ou son live).
app.get("/api/public/:slug/here", (req, res) => res.json({ here: onlineOn(String(req.params.slug).slice(0, 120)) }));

app.post("/api/contact", async (req, res) => {
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const msg = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(),
    name: clean(req.body?.name, 80), email: clean(req.body?.email, 200).toLowerCase(), subject: clean(req.body?.subject, 120), message: clean(req.body?.message, 5000) };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email) || msg.message.length < 5) return res.status(400).json({ error: "Email et message obligatoires." });
  if (await tooFast(`${req.ip}:contact`, 5, 3_600_000)) return res.status(429).json({ error: "Trop de messages, réessayez plus tard." });
  const list = (await getSetting("contact").catch(() => null)) || [];
  await setSetting("contact", [msg, ...list].slice(0, 500));
  // 🔔 Notification aux administrateurs (appli + site) : nouveau message à lire dans Admin → Contact.
  alertAdmins({ title: `✉️ Nouveau message de ${msg.name || msg.email}`, body: (msg.subject ? `${msg.subject} — ` : "") + msg.message.slice(0, 120), url: "/admin#contact" }).catch(() => {});
  res.status(201).json({ ok: true });
});

// Application iPhone / Android : jeton de l'appareil (APNs ou Firebase) lié au compte connecté.
app.post("/api/push/native", async (req, res) => {
  const token = String(req.body?.token || "");
  if (!/^[\w:.-]{20,300}$/.test(token)) return res.status(400).json({ error: "Jeton invalide." });
  const organizer = await currentOrganizer(req);
  const owner = organizer ? orgOwner(organizer.id) : `gid:${guestAuthor(req, res)}`;
  await saveNativeToken(owner, token, req.body?.platform);
  res.json({ ok: true });
});
app.post("/api/push/unsubscribe", async (req, res) => {
  if (req.body?.endpoint) await deletePushSub(String(req.body.endpoint)).catch(() => {});
  res.json({ ok: true });
});

// Tâche quotidienne (Vercel Cron) : rappel de fin de replay (J+13) à l'organisateur, notifications « aujourd'hui / demain »,
// rappel par email aux invités la veille.
app.get(["/api/cron/daily", "/api/cron/replay-reminders"], async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.get("authorization") !== `Bearer ${secret}`) return res.status(401).json({ error: "Non autorisé." });
  res.json(await dailyJob());
});
async function dailyJob() {
  // Rappel 2 jours avant la fin du replay : J+13 (15 jours, gratuit) ou J+28 (30 jours, premium).
  const day = new Date(Date.now() - 13 * 86400000).toISOString().slice(0, 10);
  const dayPremium = new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10);
  let sent = 0;
  const ending = [
    ...(await listEventsOnDate(day)).filter((e) => e), ...(await listEventsOnDate(dayPremium)),
  ];
  for (const event of ending) {
    if ((await isPremium(event.organizerId)) !== (event.date === dayPremium)) continue;
    // Rappel s'il y a quelque chose à récupérer : un live (replay) ou des photos / vidéos des invités.
    if (!event.cameras?.length && !(await listPhotos(event.id, 1).catch(() => [])).length) continue;
    const organizer = await findOrganizer(event.organizerId);
    if (!organizer) continue;
    const L = await eventLang(event), en = L !== "fr";
    const ok = await sendEmail(en ? {
      to: organizer.email, lang: L,
      subject: `The replay of “${event.name}” expires in 2 days`,
      title: "Remember to save your replay",
      body: `<p>The replay of <b>${event.name.replace(/</g, "&lt;")}</b> will no longer be offered to guests in 2 days.</p>
        <p>The replay, photos, videos, voice messages, guest messages and the memory film can be downloaded as one .zip file from
        your home page → 📦 Download (zip).</p>
        <p><a href="${SITE_URL}/dashboard" style="display:inline-block;background:#e8137a;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:700">📦 Download my memories</a></p>`,
    } : {
      to: organizer.email,
      subject: `Le replay de « ${event.name} » expire dans 2 jours`,
      title: "Pensez à récupérer votre replay",
      body: `<p>Le replay de <b>${event.name.replace(/</g, "&lt;")}</b> ne sera plus proposé aux invités dans 2 jours.</p>
        <p>Vos vidéos restent disponibles sur vos comptes YouTube / Twitch, d'où vous pouvez les télécharger :
        YouTube Studio → Contenu → ⋮ → Télécharger.</p>
        <p>Le replay, les photos, vidéos, vocaux et messages de vos invités, ainsi que le film souvenir, se téléchargent en un fichier .zip depuis
        votre tableau de bord → 📦 Télécharger (zip).</p>
        <p><a href="${SITE_URL}/dashboard" style="display:inline-block;background:#e8137a;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:700">📦 Télécharger mes souvenirs</a></p>`,
    });
    if (ok) sent++;
  }
  // Notifications du jour : « c'est aujourd'hui » (live) et « c'est demain » aux organisateurs et à ceux qui suivent l'événement.
  const date = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  let pushed = 0;
  for (const [offset, label] of [[0, "aujourd'hui"], [1, "demain"]]) {
    for (const event of await listEventsOnDate(date(offset))) {
      if (event.suspended || event.archived) continue;
      const followers = await listFollowerIds(event.id).catch(() => []);
      const live = offset === 0 && event.cameras?.length;
      pushed += await notify([event.organizerId, ...followers].map(orgOwner), {
        title: live ? `● Live ${label} : ${event.name}` : `📅 ${event.name}, c'est ${label} !`,
        body: `${label === "demain" ? "Demain" : "Aujourd'hui"} à ${event.time} — ${event.location}`,
        url: live ? `/live?e=${event.slug}` : `/e/${event.slug}`,
      });
      if (offset === 1) sent += await remindInvites(event).catch(() => 0);
    }
  }
  // Lendemain de l'événement : replay envoyé automatiquement par email aux invités et à l'organisateur,
  // sauf s'il a été supprimé ou retiré par l'organisateur.
  // Rattrapage sur 3 jours (serveur arrêté, tâche manquée) ; jamais deux envois pour un même événement.
  const recent = (await Promise.all([-1, -2, -3].map((d) => listEventsOnDate(date(d)).catch(() => [])))).flat();
  for (const event of recent) {
    if (event.suspended || event.archived || !event.cameras?.length) continue;
    const [off, hide, done] = await Promise.all([getSetting(`replayoff:${event.id}`), getSetting(`replayhide:${event.id}`), getSetting(`replaysent:${event.id}`)].map((p) => p.catch(() => null)));
    if (off || hide || done) continue;
    await setSetting(`replaysent:${event.id}`, new Date().toISOString());
    const organizer = await findOrganizer(event.organizerId).catch(() => null);
    sent += await sendReplay(event, organizer ? [organizer.email] : []).catch(() => 0);
    pushed += await notify([orgOwner(event.organizerId)], {
      title: `🎞️ Le replay de « ${event.name} » est disponible`, body: "Il a été envoyé à vos invités par email.", url: `/live?e=${event.slug}`,
    }).catch(() => 0);
  }
  return { day, sent, pushed };
}
// Sur le VPS (pas de Vercel Cron) : le serveur lance lui-même la tâche une fois par jour, à partir de 9 h (heure de Paris).
// La date du dernier passage est enregistrée en base : jamais deux envois le même jour, même après un redémarrage.
async function dailyTick() {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Paris" }).format(now));
  const today = now.toISOString().slice(0, 10);
  if (hour < 9 || (await getSetting("cron:daily").catch(() => today)) === today) return;
  await setSetting("cron:daily", today);
  const r = await dailyJob().catch((err) => ({ error: err.message }));
  console.log("Tâche quotidienne :", JSON.stringify(r));
}
if (!process.env.VERCEL) { setTimeout(dailyTick, 60_000); setInterval(dailyTick, 10 * 60_000); }

// Toutes les 5 min : rappel « Ça commence bientôt ! » environ 1 h avant chaque live du jour (une seule fois par événement).
async function liveSoonTick() {
  const now = new Date();
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  const today = `${parts.year}-${parts.month}-${parts.day}`, nowMin = Number(parts.hour) * 60 + Number(parts.minute);
  for (const event of await listEventsOnDate(today).catch(() => [])) {
    if (event.suspended || event.archived || !event.cameras?.length || !/^\d{2}:\d{2}$/.test(event.time || "")) continue;
    const [h, m] = event.time.split(":").map(Number), left = h * 60 + m - nowMin;
    if (left < 45 || left > 65) continue;
    if (await getSetting(`livesoon:${event.id}`).catch(() => true)) continue;
    await setSetting(`livesoon:${event.id}`, new Date().toISOString());
    const followers = await listFollowerIds(event.id).catch(() => []);
    await notify([event.organizerId, ...followers].map(orgOwner), {
      title: `⏰ « ${event.name} » commence dans 1 heure`, body: `Le live démarre à ${event.time.replace(":", "h")} : installez-vous !`, url: `/simple?e=${event.slug}`,
    }).catch(() => 0);
    await liveSoonInvites(event).catch(() => 0);
  }
}
if (!process.env.VERCEL) setInterval(() => liveSoonTick().catch((err) => console.error("Rappel live :", err.message)), 5 * 60_000);

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/reels", reelRoutes);
app.use(["/api/public", "/api/me"], translateMiddleware);
app.use("/api/public", publicRoutes);
app.use("/api/public/:slug", socialRoutes);
app.use("/api/cameraman", cameramanRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/me", meRoutes);

// Page publique : on injecte titre + balises Open Graph pour un bel aperçu dans WhatsApp/SMS.
// Versions automatiques des scripts et styles (empreinte du contenu) : chaque mise à jour change leur
// adresse, si bien qu'aucun téléphone ne garde un ancien fichier en cache (y compris les modules importés,
// redirigés par une « import map » ajoutée en tête de chaque page).
const ASSET_VERSIONS = {};
let IMPORT_MAP = "";
function computeAssets() {
  for (const k of Object.keys(ASSET_VERSIONS)) delete ASSET_VERSIONS[k];
  for (const dir of ["js", "css"]) {
    for (const f of readdirSync(`${PUBLIC_DIR}/${dir}`).filter((n) => /\.(js|css)$/.test(n))) {
      ASSET_VERSIONS[`/${dir}/${f}`] = createHash("sha1").update(readFileSync(`${PUBLIC_DIR}/${dir}/${f}`)).digest("hex").slice(0, 10);
    }
  }
  IMPORT_MAP = `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(Object.entries(ASSET_VERSIONS).filter(([k]) => k.endsWith(".js")).map(([k, v]) => [k, `${k}?v=${v}`])) })}</script>`;
}
computeAssets();
// Nom du site pour Google (sinon il le devine) : « MaFeliza » dans chaque page.
// + fiche « Organisation » (logo affiché par Google) et « Application web ».
const SITE_NAME = `<meta property="og:site_name" content="MaFeliza"><meta name="application-name" content="MaFeliza">
<meta name="format-detection" content="telephone=no, address=no, email=no, date=no">
<script type="application/ld+json">[{"@context":"https://schema.org","@type":"WebSite","name":"MaFeliza","alternateName":["Ma Feliza","mafeliza.com"],"url":"https://mafeliza.com/","inLanguage":["fr","en","de","es","it","pt","nl","tr","ar","pl","ro","ru","uk","zh","hi"]},
{"@context":"https://schema.org","@type":"Organization","name":"MaFeliza","url":"https://mafeliza.com/","logo":"https://mafeliza.com/img/icon-512.png","email":"contact@mafeliza.com","sameAs":["https://play.google.com/store/apps/details?id=fr.mafeliza.app","https://apps.apple.com/app/id6818968509"]},
{"@context":"https://schema.org","@type":"MobileApplication","name":"MaFeliza","operatingSystem":"Android, iOS","applicationCategory":"LifestyleApplication","installUrl":"https://play.google.com/store/apps/details?id=fr.mafeliza.app","offers":{"@type":"Offer","price":"0","priceCurrency":"EUR"}},
{"@context":"https://schema.org","@type":"WebApplication","name":"MaFeliza","url":"https://mafeliza.com/","applicationCategory":"LifestyleApplication","operatingSystem":"Web, iOS, Android","offers":{"@type":"Offer","price":"0","priceCurrency":"EUR"},"description":"Le réseau social de vos événements : faire-part en ligne, mariage en direct, photos des invités, livre d'or, stories et réels."}]</script>`;
export const versionHtml = (html) => html
  .replace(/<\/head>/i, (m) => (html.includes("og:site_name") ? m : `${SITE_NAME}\n${m}`))
  .replace(/((?:src|href)=")(\/(?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=[\w]+)?"/g, (m, a, path) => (ASSET_VERSIONS[path] ? `${a}${path}?v=${ASSET_VERSIONS[path]}"` : m))
  // Table des versions tout en haut (juste après l'encodage) : placée après un préchargement ou un script,
  // le navigateur l'ignore et retélécharge chaque script sans version.
  .replace(/<meta charset[^>]*>|<script/i, (m) => (m.startsWith("<meta") ? `${m}\n${IMPORT_MAP}` : `${IMPORT_MAP}${m}`));
const pageCache = new Map();
const gz = new Map(); // scripts et styles compressés (gzip), vidés à chaque mise à jour du site
const SITE_URL = (process.env.PUBLIC_URL || "https://mafeliza.com").replace(/\/$/, "");
const INDEXABLE = new Set(["/", "/decouvrir", "/connexion", "/contact", "/mentions-legales", "/cgu", "/confidentialite", "/securite-enfants"]);
// Lien canonique + og:url, image de partage en adresse complète, et liens vers les pages Google en bas de l'accueil.
const withCanonical = (html, path) => (!INDEXABLE.has(path) || html.includes('rel="canonical"') ? html : html
  .replace(/<\/head>/i, `<link rel="canonical" href="${SITE_URL}${path === "/" ? "/" : path}"><meta property="og:url" content="${SITE_URL}${path === "/" ? "/" : path}">\n</head>`)
  .replace(/(<meta property="og:image" content=")\//, `$1${SITE_URL}/`)
  .replace("<!--GUIDES-->", `<span class="footer-guides">${landingLinks()}</span>`));
const versionedPage = (file) => pageCache.get(file) ?? pageCache.set(file, versionHtml(readFileSync(file, "utf8"))).get(file);

let eventTemplate = versionHtml(readFileSync(new URL("./public/event.html", import.meta.url), "utf8"));
// Mise à jour du site (git pull) sans redémarrage : pages, scripts et styles modifiés sont rechargés tout seuls.
// (Le code du serveur lui-même, dans routes/ et lib/, demande toujours un redémarrage.)
migrateSeo().catch(() => {}); // textes Google (avec la correction de décembre 2026, appliquée une fois)
let reloadTimer = null;
function reloadPublic() {
  try {
    computeAssets();
    pageCache.clear();
    gz.clear();
    eventTemplate = versionHtml(readFileSync(new URL("./public/event.html", import.meta.url), "utf8"));
    console.log("Pages et styles rechargés (mise à jour détectée).");
  } catch (err) { console.error("Rechargement :", err.message); }
}
// Filet de sécurité : la surveillance des fichiers rate parfois des modifications (git, éditeurs) ;
// toutes les 3 s, on compare dates et tailles des pages, scripts et styles, et on recharge si besoin.
const publicSignature = () => ["", "/js", "/css"].flatMap((d) => readdirSync(PUBLIC_DIR + d)
  .filter((n) => /\.(html|js|css)$/.test(n)).map((n) => { const st = statSync(`${PUBLIC_DIR}${d}/${n}`); return `${d}/${n}:${st.mtimeMs}:${st.size}`; })).join("|");
let lastSignature = publicSignature();
setInterval(() => {
  try { const sig = publicSignature(); if (sig !== lastSignature) { lastSignature = sig; reloadPublic(); } } catch { /* ignoré */ }
}, 3000).unref?.();
try {
  watch(PUBLIC_DIR, { recursive: true }, () => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      lastSignature = publicSignature();
      reloadPublic();
    }, 800);
  });
} catch { /* surveillance indisponible : un redémarrage reste nécessaire */ }
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Carte de partage de l'événement (image 1200×630 pour Facebook, WhatsApp…).
app.get("/og/:file", async (req, res, next) => {
  const slug = String(req.params.file).replace(/\.png$/, "");
  const event = await findEventBySlug(slug).catch(() => null);
  if (!event || event.suspended) return next();
  const host = (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  try {
    const png = await ogCard(event, host);
    if (!png) return next();
    res.set("Cache-Control", "public, max-age=86400").type("png").send(png);
  } catch (err) { reportError(err, { url: req.originalUrl }); next(); }
});

app.get("/e/:slug", async (req, res) => {
  const event = await findEventBySlug(req.params.slug);
  const title = event ? event.name : "Événement";
  // Titre affiché sous l'aperçu Facebook / WhatsApp : « 💍 Frieda & Elias · Nous nous marions · 18 avril 2027 ».
  const EMO = { mariage: "💍", fiancailles: "💍", anniversaire: "🎂", bapteme: "🕊️", communion: "🕊️", "baby-shower": "🍼", diplome: "🎓", retraite: "🌴", inauguration: "🎉", autre: "🎉" };
  const shareTitle = event ? [
    `${EMO[event.type] || "🎉"} ${(event.invite?.title || event.name).replace(/\s*&\s*/g, " & ")}`,
    event.invite?.kicker || "",
    new Date(`${event.date}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }),
  ].filter(Boolean).join(" · ") : title;
  let image = "";
  // Aperçu WhatsApp / SMS : photo du faire-part (ou couverture), y compris pour les événements privés,
  // puisque le lien n'est envoyé qu'aux invités. Sans photo : visuel du type d'événement.
  if (event && !event.suspended) {
    const pic = event.invite?.photo && !["none", "cover"].includes(event.invite.photo) ? event.invite.photo : event.cover;
    const host = (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    // Sans photo : logo MaFeliza (Facebook n'affiche pas d'aperçu sans image).
    const url = OG_ENABLED ? `${host}/og/${encodeURIComponent(event.slug)}.png?v=${ogVersion(event)}`
      : pic ? (pic.startsWith("/") ? `${host}${pic}` : pic) : `${host}/img/icon-1024.png`;
    image = `<meta property="og:image" content="${escapeHtml(url)}">${OG_ENABLED ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ""}<meta name="twitter:card" content="summary_large_image">`;
  }
  const isPublic = event?.visibility === "public" && !event.suspended && !event.archived && !(await listUnlistedIds()).has(event.id) && !(await listPendingIds()).has(event.id);
  const base = (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  const desc = isPublic
    ? `${event.name} — ${event.date.split("-").reverse().join("/")} à ${event.time}, ${event.location}. Suivez l'événement en direct sur MaFeliza.`
    : "💌 Vous êtes invité·e ! Faire-part, compte à rebours, live le jour J, photos et livre d'or.";
  // Fiche « Événement » pour Google (événements publics) ; les événements privés ne sont pas indexés.
  const jsonLd = isPublic ? `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "Event", name: event.name, startDate: `${event.date}T${event.time || "12:00"}`,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: event.cameras?.length ? "https://schema.org/MixedEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode",
    // Lieu réel + diffusion en direct sur MaFeliza (live depuis le téléphone, YouTube…).
    location: event.cameras?.length
      ? [{ "@type": "Place", name: event.location, address: event.location }, { "@type": "VirtualLocation", url: `${base}/live?e=${event.slug}` }]
      : { "@type": "Place", name: event.location, address: event.location },
    image: [OG_ENABLED ? `${base}/og/${encodeURIComponent(event.slug)}.png` : null, event.cover ? (event.cover.startsWith("/") ? base + event.cover : event.cover) : null].filter(Boolean),
    description: event.description || desc, url: `${base}/e/${event.slug}`, isAccessibleForFree: true, inLanguage: "fr",
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR", availability: "https://schema.org/InStock", url: `${base}/e/${event.slug}`, validFrom: String(event.createdAt || "").slice(0, 10) || undefined },
    organizer: { "@type": "Organization", name: "MaFeliza", url: base },
  }).replace(/</g, "\\u003c")}</script>` : "";
  const meta = `<title>${escapeHtml(title)} — MaFeliza</title>
    <meta name="description" content="${escapeHtml(desc)}">
    ${isPublic ? `<link rel="canonical" href="${escapeHtml(`${base}/e/${event.slug}`)}">` : '<meta name="robots" content="noindex">'}
    <meta property="og:title" content="${escapeHtml(shareTitle)}">
    <meta property="og:description" content="${escapeHtml(desc)}">
    <meta property="og:type" content="website"><meta property="og:site_name" content="MaFeliza">
    ${isPublic ? `<meta property="og:url" content="${escapeHtml(`${base}/e/${event.slug}`)}">` : ""}${image}${jsonLd}`;
  // Contenu de l'événement intégré à la page : affichage immédiat, sans attendre une 2e requête.
  // (Lien « ?code=… » : la page déverrouille d'abord, puis charge normalement.)
  let data = "";
  if (event && !("code" in req.query) && !/bot|crawl|spider|facebookexternalhit|whatsapp|preview|slack|telegram/i.test(req.get("user-agent") || "")) {
    const payload = await eventPayload(req, req.params.slug).then((p) => translateNames(p, reqLangFull(req))).catch(() => null);
    if (payload) data = `<script>window.__evdata=${localMedia(JSON.stringify(payload)).replace(/</g, "\\u003c")}</script>`;
  }
  // Nom de l'événement déjà dans le titre principal (h1) : lisible par les moteurs sans exécuter le JavaScript.
  const page = event ? eventTemplate.replace('<h1 id="name" class="sr-only"></h1>', `<h1 id="name" class="sr-only">${escapeHtml(event.name)}</h1>`) : eventTemplate;
  res.status(event ? 200 : 404).set("Cache-Control", "no-store").type("html").send(page.replace("<!--META-->", localMedia(meta, `${base}/media/`) + data));
});

// Pages publiques (plan du site et IndexNow) : accueil et pages Google en 15 langues, pages d'information,
// événements publics (à venir et de l'année écoulée ; hors démonstration, non répertoriés et en attente de validation).
const SEO_CONTENT_DATE = "2026-12-02"; // dernière mise à jour du contenu des pages Google (à changer avec le contenu)
const INFO_PAGES = ["/decouvrir", "/contact", "/connexion", "/mentions-legales", "/cgu", "/confidentialite", "/securite-enfants"];
async function publicEvents() {
  const since = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const [upcoming, all, hidden, pending, demo] = await Promise.all([listPublicUpcoming(500).catch(() => []), searchEvents("", 100000).catch(() => []),
    listUnlistedIds().catch(() => new Set()), listPendingIds().catch(() => new Set()), findOrganizerByEmail(DEMO_EMAIL).catch(() => null)]);
  const seen = new Set();
  return [...upcoming, ...all.filter((e) => e?.date >= since)].filter((e) => e && !seen.has(e.id) && seen.add(e.id) && e.visibility === "public"
    && !e.suspended && !e.archived && !hidden.has(e.id) && !pending.has(e.id) && (!demo || String(e.organizerId) !== String(demo.id))).slice(0, 5000);
}
app.get("/sitemap.xml", async (req, res) => {
  const base = (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  const events = await publicEvents();
  const today = new Date().toISOString().slice(0, 10);
  const urls = [sitemapEntries(base, "/", SEO_CONTENT_DATE), ...Object.keys(LANDINGS).map((s) => sitemapEntries(base, `/${s}`, SEO_CONTENT_DATE)),
    ...INFO_PAGES.map((p) => `<url><loc>${base}${p}</loc><lastmod>${p === "/decouvrir" ? today : SEO_CONTENT_DATE}</lastmod></url>`)]
    .concat(events.map((e) => `<url><loc>${base}/e/${encodeURIComponent(e.slug)}</loc><lastmod>${String(e.updatedAt || e.createdAt || "").slice(0, 10) || e.date}</lastmod></url>`));
  res.type("application/xml").set("Cache-Control", "public, max-age=3600")
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`);
});

// IndexNow : clé du site, puis envoi des pages publiques aux moteurs (10 min après le démarrage, puis chaque jour).
app.get(/^\/([a-f0-9]{32})\.txt$/, async (req, res, next) => (req.params[0] === await indexNowKey() ? res.type("text/plain").send(req.params[0]) : next()));
if (process.env.PUBLIC_URL && !/localhost|127\.0\.0\.1/.test(SITE_URL) && process.env.INDEXNOW !== "0") {
  const pingEngines = async () => {
    const paths = ["/", ...Object.keys(LANDINGS).map((s) => `/${s}`)];
    const urls = [...paths.flatMap((p) => ["fr", ...SEO_LANGS].map((l) => urlFor(SITE_URL, l, p))), ...INFO_PAGES.map((p) => SITE_URL + p),
      ...(await publicEvents()).map((e) => `${SITE_URL}/e/${encodeURIComponent(e.slug)}`)];
    console.log("IndexNow :", await submitUrls(SITE_URL, urls).catch((err) => err.message), `(${urls.length} pages)`);
  };
  setTimeout(pingEngines, 10 * 60_000);
  setInterval(pingEngines, 24 * 3600_000);
}

// Erreurs JavaScript des navigateurs (limitées) : transmises au suivi des erreurs.
app.post("/api/client-error", async (req, res) => {
  if (!(await tooFast(`cerr:${req.ip}`, 20, 3_600_000))) {
    const b = req.body || {};
    reportError({ name: "ErreurNavigateur", message: String(b.message || "").slice(0, 300), stack: String(b.stack || "").slice(0, 3000) },
      { source: "navigateur", url: String(b.url || "").slice(0, 300), extra: { ua: String(req.get("user-agent") || "").slice(0, 200) } });
  }
  res.status(204).end();
});

// Route d'API inconnue : réponse JSON (et non une page HTML).
app.use("/api", (req, res) => res.status(404).json({ error: "Ressource introuvable." }));

// Erreur inattendue (base injoignable…) : réponse propre au lieu d'un plantage.
app.use((err, req, res, next) => {
  reportError(err, { url: req.originalUrl });
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Service momentanément indisponible, réessayez dans un instant." });
});

// En local uniquement : sur Vercel, public/ est servi par le CDN et api/index.js reçoit le reste (vercel.json).
if (!ON_VERCEL) {
  // Photos envoyées en version réduite (480, 960 ou 1440 px de large, WebP) : pages bien plus rapides sur mobile.
  // Créées à la première demande, puis gardées sur disque (UPLOAD_DIR/w/<largeur>/) ; l'original reste intact.
  const sizing = new Map(), sharpLib = import("sharp").then((m) => m.default).catch(() => null);
  app.get(/^\/uploads\/w(480|960|1440)\/([a-f0-9]{16,32})\.(jpe?g|png|webp)$/i, async (req, res) => {
    const [w, id, ext] = [Number(req.params[0]), req.params[1], req.params[2]];
    const src = `${UPLOAD_DIR}/${id}.${ext}`, out = `${UPLOAD_DIR}/w/${w}/${id}.webp`;
    try {
      if (!existsSync(out)) {
        const sharp = await sharpLib;
        if (!existsSync(src)) return res.status(404).end();
        if (!sharp) return res.redirect(302, `/uploads/${id}.${ext}`);
        if (!sizing.has(out)) sizing.set(out, sharp(src, { failOn: "none" }).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
          .then((buf) => { mkdirSync(`${UPLOAD_DIR}/w/${w}`, { recursive: true }); writeFileSync(out, buf); }).finally(() => sizing.delete(out)));
        await sizing.get(out);
      }
      res.set("Cache-Control", "public, max-age=2592000, immutable").type("image/webp").sendFile(resolvePath(out));
    } catch { res.redirect(302, `/uploads/${id}.${ext}`); }
  });
  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true }));
  // Pages HTML : servies avec les versions automatiques des scripts, toujours revalidées.
  // Page Réglages : même page que le profil, affichée en mode « réglages ».
  app.get("/reglages", (req, res) => res.set("Cache-Control", "no-cache").type("html").send(versionedPage(`${PUBLIC_DIR}/profil.html`)));
  // Pages Google (mariage en direct, faire-part en ligne…), rendues côté serveur.
  // Adresse unique par page (sinon Google voit des doublons) : « /page/ » et « /page.html » → « /page ».
  const qs = (req) => req.originalUrl.slice(req.path.length);
  app.get("/:landing", (req, res, next) => {
    const slug = req.params.landing;
    if (!Object.hasOwn(LANDINGS, slug)) return next();
    if (req.path.endsWith("/")) return res.redirect(301, `/${slug}${qs(req)}`);
    const key = `landing:${slug}`;
    if (!pageCache.has(key)) pageCache.set(key, versionHtml(renderLanding(slug, SITE_URL)));
    res.set("Cache-Control", "no-cache").type("html").send(withAlternates(applySeo(pageCache.get(key), `/${slug}`), SITE_URL, `/${slug}`));
  });
  // Versions traduites de l'accueil et des pages Google : /en/, /es/mariage-en-direct… (référencement par langue).
  // Traductions gardées en mémoire et sur disque (DATA_DIR/seo) : prêtes dès le redémarrage, sans retraduire.
  const langCache = new Map(), langPending = new Map();
  const SEO_DIR = `${process.env.DATA_DIR || "./data"}/seo`;
  const langPaths = () => ["/", ...Object.keys(LANDINGS).map((x) => `/${x}`)];
  function buildLang(lang, path) {
    const key = `${lang}:${path}`;
    if (langCache.has(key)) return Promise.resolve(langCache.get(key));
    if (!langPending.has(key)) {
      const slug = path === "/" ? "" : path.slice(1);
      const src = applySeo(slug ? versionHtml(renderLanding(slug, SITE_URL)) : withCanonical(versionedPage(`${PUBLIC_DIR}/index.html`), "/"), path);
      const file = `${SEO_DIR}/${lang}_${slug || "index"}_${createHash("sha1").update(src).digest("hex").slice(0, 12)}.html`;
      const job = (async () => {
        if (existsSync(file)) return readFileSync(file, "utf8");
        const html = await localize(src, lang, path, SITE_URL, true, langPaths().slice(1)).catch(() => null); // tout le texte traduit, accueil compris (moteurs sans JavaScript)
        if (html) { try { mkdirSync(SEO_DIR, { recursive: true }); writeFileSync(file, html); } catch { /* disque plein : mémoire seule */ } }
        return html;
      })();
      langPending.set(key, job.then((html) => { if (html) langCache.set(key, html); return html; }).finally(() => langPending.delete(key)));
    }
    return langPending.get(key);
  }
  app.get(new RegExp(`^/(${SEO_LANGS.join("|")})(?:/([\\w-]+))?/?$`), async (req, res, next) => {
    const [lang, slug] = [req.params[0], req.params[1]];
    if (slug && !Object.hasOwn(LANDINGS, slug)) return next();
    // Adresse unique : « /en/ » pour l'accueil, « /en/page » (sans barre finale) pour les autres.
    if (slug ? req.path.endsWith("/") : !req.path.endsWith("/")) return res.redirect(301, `/${lang}/${slug || ""}${qs(req)}`);
    const path = slug ? `/${slug}` : "/";
    // Traduction pas encore prête : 8 s d'attente au plus (elle continue en arrière-plan pour la visite suivante).
    const html = await Promise.race([buildLang(lang, path), new Promise((r) => setTimeout(() => r(null), 8000))]);
    if (!html) {
      // Moteurs de recherche : « revenez dans 2 minutes », plutôt qu'une page française à l'adresse d'une version traduite.
      if (/bot|crawl|spider|slurp|bingpreview|yandex|baidu|duckduck/i.test(req.get("user-agent") || "")) return res.status(503).set("Retry-After", "120").type("text/plain").send("Traduction en préparation.");
      return res.redirect(302, path); // visiteur : version française en attendant
    }
    res.set("Cache-Control", "no-cache").type("html").send(html);
  });
  // Après chaque démarrage : toutes les versions traduites préparées une à une (les moteurs ne tombent jamais sur une page lente).
  if (process.env.SEO_WARMUP !== "0") setTimeout(async () => {
    for (const path of langPaths()) for (const lang of SEO_LANGS) { await buildLang(lang, path).catch(() => null); await new Promise((r) => setTimeout(r, 200)); }
    console.log(`Pages traduites prêtes : ${langCache.size}/${langPaths().length * SEO_LANGS.length}`);
  }, 15_000);
  app.get(/^\/(?:[\w-]+(?:\.html)?)?$/, (req, res, next) => {
    if (req.path.endsWith(".html") || req.path === "/index") return res.redirect(301, `${/^\/index(\.html)?$/.test(req.path) ? "/" : req.path.slice(0, -5)}${qs(req)}`);
    // Déjà connecté : la page d'accueil publique mène directement à l'accueil du compte (sauf « /?accueil »).
    if (req.path === "/" && getSigned(req, "org") && !("accueil" in req.query)) return res.redirect(302, "/dashboard");
    const name = req.path === "/" ? "index" : req.path.slice(1).replace(/\.html$/, "");
    const file = `${PUBLIC_DIR}/${name}.html`;
    if (!existsSync(file)) return next();
    const path = req.path.replace(/\.html$/, "") || "/";
    // Pages publiques : adresse officielle (canonique) ; pages de compte : jamais dans Google.
    if (!INDEXABLE.has(path)) res.set("X-Robots-Tag", "noindex");
    const page = applySeo(withCanonical(versionedPage(file), path), path);
    res.set("Cache-Control", "no-cache").type("html").send(path === "/" ? withAlternates(page, SITE_URL, "/") : page);
  });
  // Scripts et styles compressés (gzip, ~4 fois plus légers sur mobile), gardés en mémoire après la 1re fois.
  app.get(/^\/(js|css)\/[\w.-]+\.(js|css)$/, (req, res, next) => {
    if (!/\bgzip\b/.test(req.get("accept-encoding") || "")) return next();
    const file = `${PUBLIC_DIR}${req.path}`;
    let body = gz.get(file);
    if (!body) {
      if (!existsSync(file)) return next();
      body = gzipSync(readFileSync(file), { level: 9 });
      gz.set(file, body);
    }
    const versioned = "v" in req.query;
    res.set({
      "Content-Encoding": "gzip", Vary: "Accept-Encoding",
      "Content-Type": req.path.endsWith(".css") ? "text/css; charset=utf-8" : "text/javascript; charset=utf-8",
      "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
    }).send(body);
  });
  app.use(express.static(PUBLIC_DIR, {
    extensions: ["html"],
    // Photos et bibliothèques : gardées en cache ; CSS versionnée (?v=) : cache long.
    setHeaders: (res, file) => {
      // Scripts et styles appelés avec leur version (?v=…, ajoutée automatiquement) : le contenu ne change jamais
      // pour une version donnée → gardés 1 an, sans revérification (beaucoup plus rapide sur mobile).
      if (/[?&]v=/.test(res.req?.originalUrl || "") && /\.(js|css)$/.test(file)) res.set("Cache-Control", "public, max-age=31536000, immutable");
      else if (/[\\/](img|vendor)[\\/]/.test(file)) res.set("Cache-Control", "public, max-age=604800");
      // Scripts : toujours revalidés, pour que les téléphones prennent la dernière version.
      else if (/[\\/]js[\\/]/.test(file)) res.set("Cache-Control", "public, max-age=0, must-revalidate");
    },
  }));
  app.use((req, res) => res.status(404).sendFile(`${PUBLIC_DIR}/404.html`));
  const port = process.env.PORT || 3000;
  const server = app.listen(port, () => {
    console.log(`Plateforme événementielle : http://localhost:${port}`);
    if (!process.env.LIVEKIT_URL || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) console.warn("⚠️ LiveKit non configuré : le direct depuis le téléphone est désactivé (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET).");
  });
  // Vidéos envoyées en 4G (jusqu'à 50 Mo) : Node coupe sinon toute requête de plus de 5 min.
  server.requestTimeout = 30 * 60_000;
}

export default app;
