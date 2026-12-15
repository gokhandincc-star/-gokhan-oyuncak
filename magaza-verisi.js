export async function loadStore() {
  const preview = new URLSearchParams(location.search).has("onizleme");
  if (preview && window.parent !== window) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error("Ön izleme süresi doldu.")),
        12000,
      );
      function receive(event) {
        if (
          event.origin !== location.origin ||
          event.source !== parent ||
          event.data?.type !== "magaza-taslagi"
        )
          return;
        clearTimeout(timeout);
        window.removeEventListener("message", receive);
        resolve(event.data.catalog);
      }
      window.addEventListener("message", receive);
      parent.postMessage({ type: "magaza-onizleme-hazir" }, location.origin);
    });
  }
  return publishedStore();
}

const publicRoot =
  "https://raw.githubusercontent.com/gokhandincc-star/-gokhan-oyuncak/main";
async function catalogAt(url, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      cache: "no-cache",
      credentials: "omit",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Mağaza içeriği yüklenemedi.");
    const data = await response.json();
    if (
      !Array.isArray(data.products) ||
      !Array.isArray(data.slides) ||
      !Array.isArray(data.videos) ||
      !Array.isArray(data.featured)
    )
      throw new Error("Katalog okunamadı.");
    return data;
  } finally {
    clearTimeout(timer);
  }
}
export function hostedMedia(data) {
  const copy = structuredClone(data);
  for (const item of [...copy.products, ...copy.slides, ...copy.videos]) {
    for (const field of ["img", "fallbackImg", "src"]) {
      if (
        /^\/media\/[0-9a-f]{40}\.(?:jpg|mp4|webm|mov)$/.test(item[field] || "")
      )
        item[field] = publicRoot + item[field];
    }
  }
  return copy;
}
export async function publishedStore(probe = false) {
  const site = catalogAt(
    "/magaza.json" + (probe ? "?kontrol=" + Date.now() : ""),
    7000,
  );
  if (location.hostname !== "gokhan-oyuncak.onrender.com") return site;
  const remote = catalogAt(
    publicRoot +
      "/magaza.json?t=" +
      (probe ? Date.now() : Math.floor(Date.now() / 60000)),
    4000,
  );
  const [a, b] = await Promise.allSettled([site, remote]);
  const local = a.value,
    source = b.value;
  if (source && (!local || (source.edition || 0) > (local.edition || 0)))
    return hostedMedia(source);
  if (local) return local;
  throw new Error("Mağaza içeriği yüklenemedi.");
}

export function showLoadError() {
  const message = document.createElement("p");
  message.textContent = "Mağaza içeriği yüklenemedi. ";
  const retry = document.createElement("button");
  retry.textContent = "Tekrar dene";
  retry.onclick = () => location.reload();
  message.append(retry);
  document.querySelector("main").prepend(message);
}

export function youtubeId(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    let id;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (
      [
        "www.youtube.com",
        "youtube.com",
        "m.youtube.com",
        "www.youtube-nocookie.com",
      ].includes(host)
    ) {
      id =
        url.searchParams.get("v") ||
        url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];
    }
    return /^[\w-]{11}$/.test(id || "") ? id : "";
  } catch {
    return "";
  }
}
