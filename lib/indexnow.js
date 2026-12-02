// IndexNow : prévient Bing, Yandex, Seznam et Naver (et les moteurs qui s'appuient sur eux : DuckDuckGo, Ecosia,
// Qwant, Yahoo, la recherche de ChatGPT…) dès qu'une page publique apparaît ou change. Google n'y participe pas
// (pour Google : sitemap dans la Search Console).
import { createHash, randomBytes } from "node:crypto";
import { getSetting, setSetting } from "./store.js";

let key = null;
// Clé publique du site (servie à l'adresse /<clé>.txt pour prouver que le site est bien à nous).
export async function indexNowKey() {
  if (key) return key;
  key = await getSetting("indexnowKey").catch(() => null);
  if (!/^[a-f0-9]{32}$/.test(key || "")) {
    key = randomBytes(16).toString("hex");
    await setSetting("indexnowKey", key).catch(() => {});
  }
  return key;
}

// Envoie la liste des pages publiques, seulement si elle a changé (ou une fois par semaine).
export async function submitUrls(site, urls) {
  if (!urls.length) return "vide";
  const k = await indexNowKey();
  const hash = createHash("sha1").update(urls.join("\n")).digest("hex");
  const last = await getSetting("indexnowLast").catch(() => null);
  if (last?.hash === hash && Date.now() - last.at < 7 * 864e5) return "inchangé";
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(site).host, key: k, keyLocation: `${site}/${k}.txt`, urlList: urls.slice(0, 10000) }),
    signal: AbortSignal.timeout(20000),
  });
  if (res.ok) await setSetting("indexnowLast", { hash, at: Date.now(), count: urls.length });
  return res.status;
}
