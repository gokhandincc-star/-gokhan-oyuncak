// Analytics is opt-in for adult catalogue visitors only; never load in admin previews.
const ID = "G-K0VQ09DWK9";
const PREF = "gokhan-analytics-consent-v1";
const eligible = window.top === window && location.hostname === "gokhan-oyuncak.onrender.com" && !new URLSearchParams(location.search).has("onizleme");
let enabled = false;
let choice = "";
function readChoice() {
  try { return localStorage.getItem(PREF) || ""; } catch { return ""; }
}
function remember(value) {
  choice = value;
  try { localStorage.setItem(PREF, value); } catch {}
}
function startAnalytics() {
  if (!eligible || enabled) return;
  enabled = true;
  window["ga-disable-" + ID] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("consent", "default", {analytics_storage:"denied", ad_storage:"denied", ad_user_data:"denied", ad_personalization:"denied"});
  window.gtag("consent", "update", {analytics_storage:"granted", ad_storage:"denied", ad_user_data:"denied", ad_personalization:"denied"});
  window.gtag("js", new Date());
  let ref = "";
  try { if (document.referrer) ref = new URL(document.referrer).origin + "/"; } catch {}
  window.gtag("config", ID, {allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:7776000, cookie_update:false, page_location:location.origin + location.pathname, page_referrer:ref, send_page_view:true});
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.append(script);
}
function stopAnalytics() {
  window["ga-disable-" + ID] = true;
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0].trim();
    if (name === "_ga" || name.startsWith("_ga_")) {
      document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      document.cookie = name + "=; Max-Age=0; Path=/; Domain=" + location.hostname + "; Secure; SameSite=Lax";
    }
  }
  if (enabled) location.reload();
}
export function trackProductView(p) {
  if (!enabled || choice !== "yes" || !p?.id) return;
  window.gtag("event", "view_item", {send_to:ID, items:[{item_id:String(p.id), item_name:String(p.name || ""), item_category:String(p.category || "")}]});
}
function preferences() {
  if (!eligible) return;
  choice = readChoice();
  const style = document.createElement("style");
  style.textContent = ".go-consent{position:fixed;bottom:12px;left:12px;right:12px;margin:auto;max-width:570px;z-index:1000;background:#fff;color:#25192b;padding:16px;border:2px solid #25192b;border-radius:16px;box-shadow:0 4px 18px #0003;font:normal 14px/1.5 Arial,sans-serif}.go-consent[hidden]{display:none}.go-consent p{margin:8px 0}.go-consent-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.go-consent button,.go-consent-settings{font:inherit;padding:9px 13px;border:1px solid #534071;border-radius:8px;background:#fff;color:#392656;cursor:pointer}.go-consent-settings{margin:12px auto;display:block}";
  document.head.append(style);
  const banner = document.createElement("section");
  banner.className = "go-consent"; banner.setAttribute("aria-label","Analiz çerezleri");
  const heading = document.createElement("strong"); heading.textContent = "Analiz çerezleri (isteğe bağlı)";
  const p = document.createElement("p"); p.textContent = "Yetişkin ziyaretçiler izin verirse Google Analytics, ziyaret ve ürün görüntüleme istatistikleri için cihaz/çerez kimlikleri ve gezinme verilerini işler; veriler yurt dışında işlenebilir. Reklam kişiselleştirmesi kapalıdır. İzin vermeden de mağazayı kullanabilirsiniz.";
  const more = document.createElement("a"); more.href="https://policies.google.com/technologies/partner-sites?hl=tr"; more.target="_blank"; more.rel="noopener noreferrer"; more.textContent="Google veri işleme bilgileri ↗"; more.style.textDecoration="underline";
  const actions=document.createElement("div"); actions.className="go-consent-actions";
  const yes=document.createElement("button"); yes.type="button"; yes.textContent="Yetişkinim, analize izin ver";
  const no=document.createElement("button"); no.type="button"; no.textContent="İzin verme";
  yes.onclick=()=>{remember("yes"); banner.hidden=true; startAnalytics();};
  no.onclick=()=>{remember("no"); banner.hidden=true; stopAnalytics();};
  actions.append(yes,no); banner.append(heading,p,more,actions); document.body.append(banner);
  const settings=document.createElement("button"); settings.type="button"; settings.className="go-consent-settings"; settings.textContent="Analiz çerezi tercihleri"; settings.onclick=()=>{banner.hidden=false; yes.focus();};
  (document.querySelector("footer") || document.body).append(settings);
  banner.hidden=choice==="yes" || choice==="no";
  if (choice==="yes") startAnalytics();
}
if (eligible) {
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",preferences,{once:true});
  else preferences();
}
