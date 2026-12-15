const owner = "gokhandincc-star";
const repo = "-gokhan-oyuncak";
const api = "https://api.github.com";
const root = "/repos/" + owner + "/" + repo;
const file = "magaza.json";
const enc = new TextEncoder();
const dec = new TextDecoder();
export const setupURL =
  "https://github.com/settings/personal-access-tokens/new?name=Gokhan+Oyuncak+Panel&target_name=" +
  owner +
  "&expires_in=90&contents=write";

const db = new Promise((resolve, reject) => {
  const req = indexedDB.open("gokhan-yonetim", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("panel");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () =>
    reject(new Error("Bu tarayıcıda özel panel depolaması açılamadı."));
});
export async function saved(id) {
  const database = await db;
  return new Promise((ok, no) => {
    const req = database.transaction("panel").objectStore("panel").get(id);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
}
export async function save(id, value, expected) {
  const database = await db;
  return new Promise((ok, no) => {
    const tx = database.transaction("panel", "readwrite");
    const store = tx.objectStore("panel");
    const read = store.get(id);
    let conflict = false;
    read.onsuccess = () => {
      if (expected !== undefined && (read.result?.stamp || null) !== expected) {
        conflict = true;
        tx.abort();
        return;
      }
      if (value === null) store.delete(id);
      else store.put(value, id);
    };
    tx.oncomplete = ok;
    tx.onabort = tx.onerror = () =>
      no(
        new Error(
          conflict
            ? "Taslak başka bir sekmede değişti. Güncel taslağı açmak için paneli yenile."
            : "Telefonda kayıt yapılamadı. Tarayıcı depolama alanını kontrol et.",
        ),
      );
  });
}
export async function derive(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return {
    iv,
    bytes: await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      enc.encode(JSON.stringify(obj)),
    ),
  };
}
export async function unseal(key, box) {
  try {
    return JSON.parse(
      dec.decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: box.iv },
          key,
          box.bytes,
        ),
      ),
    );
  } catch {
    throw new Error("Panel şifresiyle kayıt açılamadı.");
  }
}
async function request(token, path, method = "GET", body) {
  const r = await fetch(api + path, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
  });
  if (!r.ok) {
    if (r.status === 401 || r.status === 403)
      throw new Error(
        "GitHub erişimi doğrulanamadı. Anahtarın süresini ve Contents yazma iznini kontrol et.",
      );
    if (r.status === 409 || r.status === 422)
      throw new Error(
        "GitHub kaydı çakıştı veya kabul edilmedi. Taslağın korunuyor. Yeniden dene.",
      );
    throw new Error("GitHub isteği tamamlanamadı (" + r.status + ").");
  }
  return r.json();
}
export async function verify(token) {
  const user = await request(token, "/user");
  if (String(user.id) !== "369091781")
    throw new Error("Bu paneli yalnızca Gökhan Oyuncak hesabı açabilir.");
  await request(token, root + "/git/blobs", "POST", {
    encoding: "utf-8",
    content: "Gökhan Oyuncak panel erişim kontrolü",
  });
}
async function head(token) {
  const ref = await request(token, root + "/git/ref/heads/main");
  const commit = await request(token, root + "/git/commits/" + ref.object.sha);
  const tree = await request(token, root + "/git/trees/" + commit.tree.sha);
  const entry = tree.tree.find((x) => x.path === file);
  if (!entry) throw new Error("Mağaza kataloğu bulunamadı.");
  return { ref: ref.object.sha, tree: commit.tree.sha, sha: entry.sha };
}
async function readCatalog(token, sha) {
  const b = await request(token, root + "/git/blobs/" + sha);
  return JSON.parse(
    dec.decode(
      Uint8Array.from(atob(b.content.replace(/\s/g, "")), (c) =>
        c.charCodeAt(0),
      ),
    ),
  );
}
export async function latest(token) {
  const state = await head(token);
  return { base: state.sha, catalog: await readCatalog(token, state.sha) };
}
async function uploadMedia(token, value) {
  const match = value.match(
    /^data:(image\/jpeg|video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=]+)$/,
  );
  if (!match) throw new Error("Yüklenen dosya biçimi desteklenmiyor.");
  const ext = {
    "image/jpeg": "jpg",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
  }[match[1]];
  const blob = await request(token, root + "/git/blobs", "POST", {
    content: match[2],
    encoding: "base64",
  });
  return {
    path: "media/" + blob.sha + "." + ext,
    sha: blob.sha,
    mode: "100644",
    type: "blob",
  };
}
export async function publish(token, draft, progress) {
  const current = await head(token);
  if (current.sha !== draft.base) {
    const remote = await readCatalog(token, current.sha);
    if (remote.revision === draft.catalog.revision)
      return { base: current.sha, catalog: remote };
    throw new Error(
      "Mağaza başka bir cihazdan değişti. Taslağın korunuyor. Güncel sürümü açmadan önce değişikliklerini kontrol et.",
    );
  }
  const catalog = structuredClone(draft.catalog);
  catalog.edition = (catalog.edition || 0) + 1;
  const assets = new Map();
  for (const item of [
    ...catalog.products,
    ...catalog.slides,
    ...catalog.videos,
  ]) {
    for (const field of ["img", "src"]) {
      const value = item[field];
      if (!value?.startsWith("data:")) continue;
      if (!assets.has(value)) {
        progress("Dosya yükleniyor…");
        assets.set(value, await uploadMedia(token, value));
      }
      item[field] = "/" + assets.get(value).path;
    }
  }
  progress("Katalog yayın sırasına alınıyor…");
  const entries = [
    ...new Map([...assets.values()].map((v) => [v.path, v])).values(),
  ];
  entries.push({
    path: file,
    mode: "100644",
    type: "blob",
    content: JSON.stringify(catalog, null, 2) + "\n",
  });
  const tree = await request(token, root + "/git/trees", "POST", {
    base_tree: current.tree,
    tree: entries,
  });
  const commit = await request(token, root + "/git/commits", "POST", {
    message: "Mağaza panelinden içeriği güncelle",
    tree: tree.sha,
    parents: [current.ref],
  });
  await request(token, root + "/git/refs/heads/main", "PATCH", {
    sha: commit.sha,
    force: false,
  });
  const result = await request(token, root + "/git/trees/" + tree.sha);
  return { catalog, base: result.tree.find((x) => x.path === file).sha };
}
export async function fileData(file) {
  return new Promise((ok, no) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result);
    reader.onerror = () => no(new Error("Dosya okunamadı."));
    reader.readAsDataURL(file);
  });
}
export async function photo(file) {
  if (file.size > 35 * 1024 * 1024)
    throw new Error("35 MB’tan küçük bir fotoğraf seç.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      throw new Error(
        "Bu fotoğraf açılamadı. Galeriden JPEG, PNG veya WebP biçiminde seç.",
      );
    }
    const scale = Math.min(
      1,
      1400 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}
