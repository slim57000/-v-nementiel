// Écran de connexion / inscription : email + mot de passe, connexion sociale, mot de passe oublié (code à 6 chiffres).
import { api, $, toast } from "./common.js";
import { t as tr } from "./i18n.js";
import { BRAND } from "./icons.js";
import { hasNativeApple, appleNative, inAppView } from "./native.js";
import { googleSignIn } from "./google-app.js";

// Page de retour après connexion (chemin interne uniquement).
const next = new URLSearchParams(location.search).get("next");
// Chemin interne uniquement : « //site », « /\site » ou un espace caché redirigeraient vers un autre site.
const target = next && /^\/(?![\/\\])/.test(next) && !/[\\\s]/.test(next) ? next : "/dashboard";
let social = []; // connexions sociales configurées sur le serveur

api("/api/auth/me").then(() => location.replace(target)).catch(() => {});

// Arrivée depuis « Créer mon événement » sans compte : l'événement est prêt, il ne manque que le compte.
if (new URLSearchParams(location.search).has("creer")) {
  const h = document.querySelector("main h1"), sub = h?.nextElementSibling;
  if (h) h.textContent = tr("Dernière étape : votre compte");
  if (sub) sub.textContent = tr("Votre événement est prêt. Il sera publié dès que votre compte gratuit sera créé.");
}

$("#login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = e.submitter;
  $("#error").textContent = "";
  button.disabled = true;
  try {
    const res = await api("/api/auth/login", {
      method: "POST",
      body: { email: $("#email").value, password: $("#password").value, code: $("#code").value },
    });
    location.href = target;
  } catch (err) {
    // Ancien compte sans mot de passe : le code organisateur reste accepté.
    if (err.data?.legacy) $("#code-block").classList.remove("hidden");
    // Nouveau compte : code de vérification envoyé par email (le compte est créé une fois le code saisi).
    if (err.data?.needCode) {
      $("#code-block").classList.remove("hidden");
      $("#code-label").textContent = tr("Code reçu par email (6 chiffres)");
      $("#forgot")?.classList.add("hidden");
      $("#code").focus();
      $("#error").textContent = err.data.error || tr("Un code à 6 chiffres vient de vous être envoyé par email. Saisissez-le pour créer votre compte.");
    } else if (err.data?.needPassword && !err.data.error) {
      $("#password").focus();
      $("#error").textContent = err.data.isNew ? "Nouveau compte : choisissez un mot de passe (8 caractères minimum)." : "Saisissez votre mot de passe.";
    } else {
      $("#error").textContent = err.message;
      // Compte bloqué pour l'âge : lien direct vers le contact (pour corriger une date erronée).
      if (err.data?.minor) $("#error").insertAdjacentHTML("beforeend", ' <a href="/contact">Nous contacter</a>');
    }
  } finally {
    button.disabled = false;
  }
});

$("#continue").addEventListener("click", () => { location.href = target; });

// Afficher / masquer le mot de passe.
$("#toggle-pw").addEventListener("click", () => { const i = $("#password"); i.type = i.type === "password" ? "text" : "password"; });

// Mot de passe oublié, tout sur un seul écran : email → code reçu → nouveau mot de passe → connecté.
$("#forgot-pw").addEventListener("click", (e) => {
  e.preventDefault();
  document.body.insertAdjacentHTML("beforeend", `<div class="sheet" id="fp-sheet" role="dialog" aria-modal="true">
    <form class="card" id="fp-form" novalidate>
      <h2 style="margin-top:0">Mot de passe oublié</h2>
      <label for="fp-email">Votre adresse email</label>
      <input id="fp-email" type="email" autocomplete="username" inputmode="email" required>
      <div id="fp-step2" class="hidden">
        <p class="small muted" style="margin:10px 0 4px">📧 Code envoyé ! Regardez vos emails (et les spams).</p>
        <label for="fp-code">Code reçu (6 chiffres)</label>
        <input id="fp-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="code-input" placeholder="••••••">
        <label for="fp-pw">Nouveau mot de passe</label>
        <input id="fp-pw" type="password" autocomplete="new-password" minlength="8" placeholder="8 caractères minimum">
      </div>
      <p class="error" id="fp-error" role="alert"></p>
      <button class="btn btn-block" type="submit" id="fp-btn">Recevoir mon code</button>
      <button class="btn btn-light btn-block" type="button" id="fp-close" style="margin-top:8px">Annuler</button>
    </form></div>`);
  const sheet = $("#fp-sheet"), step2 = $("#fp-step2"), err = $("#fp-error");
  $("#fp-email").value = $("#email").value.trim();
  ($("#fp-email").value ? $("#fp-btn") : $("#fp-email")).focus();
  sheet.addEventListener("click", (ev) => { if (ev.target === sheet || ev.target.id === "fp-close") sheet.remove(); });
  $("#fp-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    err.textContent = "";
    const email = $("#fp-email").value.trim(), btn = $("#fp-btn");
    btn.disabled = true;
    try {
      if (step2.classList.contains("hidden")) {
        await api("/api/auth/forgot", { method: "POST", body: { email } });
        step2.classList.remove("hidden");
        btn.textContent = "Valider et me connecter";
        $("#fp-code").focus();
      } else {
        await api("/api/auth/reset-code", { method: "POST", body: { email, code: $("#fp-code").value, password: $("#fp-pw").value } });
        location.href = target;
      }
    } catch (e2) { err.textContent = e2.message; }
    btn.disabled = false;
  });
});

// « Code oublié » : proposé seulement si l'envoi d'emails est configuré.
fetch("/api/config").then((r) => r.json()).then((c) => {
  if (c.emailEnabled) $("#forgot").classList.remove("hidden");
  // Connexion Google (si configurée), masquée dans l'application iOS / Android.
  social = c.social || [];
  // Appli : Google passe par le navigateur (google-app.js) ; bouton retiré si Google n'est pas configuré.
  if (inAppView() && !social.includes("google")) document.querySelector('[data-social="Google"]')?.remove();
}).catch(() => {});

// Logos Apple / Google / Facebook : connexion si configurée, sinon « bientôt ». Dans l'app : Google via le navigateur, Facebook masqué.
if (inAppView()) {
  document.querySelectorAll('[data-social="Facebook"]').forEach((b) => b.remove());
  if (!hasNativeApple()) document.querySelector('[data-social="Apple"]')?.remove(); // Android : pas de connexion Apple native
}
document.querySelectorAll("[data-social]").forEach((b) => {
  b.innerHTML = BRAND[b.dataset.social.toLowerCase()];
  b.addEventListener("click", () => {
    const provider = b.dataset.social.toLowerCase();
    if (provider === "magic") return magicLink();
    if (provider === "apple" && hasNativeApple()) return appleNative(target, toast);
    if (provider === "google" && inAppView() && social.includes("google")) return googleSignIn(target, toast);
    if (social.includes(provider)) location.href = `/api/auth/${provider}?next=${encodeURIComponent(target)}`;
    else toast(`Connexion ${b.dataset.social} : bientôt disponible`);
  });
});
$("#forgot").addEventListener("click", async (e) => {
  e.preventDefault();
  $("#error").textContent = "";
  try {
    await api("/api/auth/send-code", { method: "POST", body: { email: $("#email").value } });
    $("#error").textContent = "📧 Si un compte existe pour cette adresse, un code valable 15 minutes vient d'y être envoyé.";
  } catch (err) {
    $("#error").textContent = err.message;
  }
});

// Retour de Google en erreur : message clair (au lieu d'un simple retour sur la page de connexion).
{
  const err = new URLSearchParams(location.search).get("erreur");
  const msgs = {
    "google-session": "Connexion Google interrompue : rouvrez mafeliza.com (sans « www ») puis réessayez.",
    "google-refus": "Connexion Google annulée.",
    "google-jeton": "Google a refusé la connexion (configuration du serveur). Utilisez l'email en attendant.",
    "apple-session": "Connexion Apple interrompue : rouvrez mafeliza.com puis réessayez.",
    "apple-refus": "Connexion Apple annulée.",
    "apple-jeton": "Apple a refusé la connexion (configuration du serveur). Utilisez l'email en attendant.",
    "age": "Ce compte est réservé aux personnes de 15 ans et plus. Date de naissance erronée ? Écrivez-nous depuis la page Contact pour débloquer le compte.",
    "suspendu": "Ce compte a été suspendu. Contactez le support.",
    "lien-expire": "Ce lien de connexion a expiré ou a déjà servi : demandez-en un nouveau avec l'enveloppe ✉️.",
  };
  if (msgs[err]) setTimeout(() => import("./common.js").then(({ toast }) => toast(msgs[err])), 300);
}

// Lien magique : on reçoit par email un lien qui connecte en un clic (sans mot de passe).
async function magicLink() {
  let email = $("#email").value.trim();
  if (!email) email = (prompt("Votre adresse email : nous vous envoyons un lien de connexion.") || "").trim();
  if (!email) return;
  try {
    await api("/api/auth/magic", { method: "POST", body: { email, next: target } });
    toast("📧 Lien envoyé ! Ouvrez l'email et touchez « Me connecter ».");
    $("#error").textContent = "";
  } catch (err) { $("#error").textContent = err.message; }
}
if (new URLSearchParams(location.search).has("lien")) setTimeout(() => { $("#email").focus(); toast("Entrez votre email puis touchez l'enveloppe ✉️ pour recevoir un lien de connexion."); }, 600);
