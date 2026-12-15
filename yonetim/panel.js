import {
  saved,
  save,
  derive,
  seal,
  unseal,
  verify,
  latest,
  publish,
  setupURL,
  photo,
  fileData,
} from "./depo.js";
import { youtubeId, publishedStore, hostedMedia } from "../magaza-verisi.js";
const $ = (id) => document.getElementById(id);
const view = $("view"),
  notice = $("notice");
const assetURL = (value) =>
  value?.startsWith("/media/")
    ? "https://raw.githubusercontent.com/gokhandincc-star/-gokhan-oyuncak/main" +
      value
    : value;
const categories = [
  "Bebekler",
  "Arabalar",
  "Yapı setleri",
  "Aile oyunları",
  "Peluşlar",
  "Hediyelikler",
];
const icons = [
  ["M12 3 3 8l9 5 9-5-9-5M3 8v9l9 5v-9M21 8v4M17 17h6m-3-3v6"],
  ["M12 3 3 8l9 5 9-5-9-5M3 8v9l9 5 9-5V8M12 13v9"],
  ["M3 10h18l-3-6H6l-3 6Zm1 0v9h16v-9M9 19v-5h6v5"],
  ["M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4", "M15 8h.1"],
  ["M3 7h18v13H3zM8 3l4 4 4-4"],
  [
    "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z",
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  ],
];
let token,
  key,
  draft,
  stamp,
  dirty = false,
  frame,
  editing = false,
  active = false,
  timer,
  liveTimer;
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function tell(text, error = false) {
  notice.textContent = text;
  notice.dataset.error = String(error);
}
async function run(action) {
  if (active) return;
  active = true;
  view.inert = true;
  view.setAttribute("aria-busy", "true");
  $("lock").disabled = true;
  try {
    await action();
  } catch (e) {
    tell(e.message || "İşlem tamamlanamadı.", true);
  } finally {
    active = false;
    view.inert = false;
    view.removeAttribute("aria-busy");
    $("lock").disabled = false;
    if (key) arm();
  }
}
function btn(label, action, cls) {
  const b = el("button", label, cls);
  b.type = "button";
  b.onclick = () => run(action);
  return b;
}
function external(label, url) {
  const a = el("a", label);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function label(text, node) {
  node.setAttribute("aria-label", text);
  const l = el("label", text);
  l.append(node);
  return l;
}
function input(type, value = "") {
  const e = el("input");
  e.type = type;
  if (value) e.value = value;
  return e;
}
function textField(form, title, value = "", required = false, max = 180) {
  const node = input("text", value);
  node.required = required;
  node.maxLength = max;
  form.append(label(title, node));
  return node;
}
function select(form, title, values, value) {
  const node = el("select");
  for (const v of values) {
    const o = el("option", v);
    o.value = v;
    node.append(o);
  }
  node.value = value || values[0];
  form.append(label(title, node));
  return node;
}
function check(form, title, value) {
  const node = input("checkbox");
  node.checked = value;
  const l = el("label", null, "check");
  l.append(node, title);
  form.append(l);
  return node;
}
function submit(form, text, action) {
  const b = el("button", text, "primary");
  b.type = "submit";
  form.append(b);
  form.onsubmit = (e) => {
    e.preventDefault();
    run(action);
  };
}
function viewOf(title, back) {
  frame = null;
  editing = false;
  clearTimeout(liveTimer);
  $("title").textContent = title;
  view.replaceChildren();
  tell("");
  if (back) {
    const nav = el("div", null, "toolbar");
    nav.append(
      btn("‹ Geri", () => {
        if (
          !editing ||
          confirm("Formdaki kaydedilmemiş değişikliklerden vazgeçilsin mi?")
        )
          back();
      }),
    );
    view.append(nav);
  }
}
function arm() {
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      if (active) {
        arm();
        return;
      }
      location.reload();
    },
    15 * 60 * 1000,
  );
}
for (const ev of ["pointerdown", "keydown"])
  window.addEventListener(
    ev,
    () => {
      if (key) arm();
    },
    { passive: true },
  );
$("lock").onclick = () => {
  if (!editing || confirm("Kaydedilmemiş formdan çıkılsın mı?"))
    location.reload();
};
function tokenSteps(parent) {
  const list = el("ol");
  const first = el("li");
  first.append(external("GitHub’da mağaza anahtarı oluştur ↗", setupURL));
  list.append(
    first,
    el(
      "li",
      "“Only select repositories” seçeneğinden “-gokhan-oyuncak” deposunu seç.",
    ),
    el(
      "li",
      "“Contents” izni “Read and write” olmalı. “Generate token” ile anahtarı oluştur ve aşağıya yapıştır.",
    ),
  );
  parent.append(list);
}
async function auth(replace = false) {
  const vault = await saved("vault");
  viewOf(
    replace
      ? "GitHub anahtarını yenile"
      : vault
        ? "Panele giriş"
        : "Paneli telefonuna bağla",
    replace ? menu : null,
  );
  const form = el("form");
  let credential;
  if (!vault || replace) {
    tokenSteps(form);
    credential = input("password");
    credential.autocomplete = "off";
    credential.required = true;
    credential.spellcheck = false;
    form.append(label("GitHub mağaza anahtarı", credential));
  }
  let pass;
  if (!replace) {
    pass = input("password");
    pass.autocomplete = vault ? "current-password" : "new-password";
    pass.required = true;
    if (!vault) pass.minLength = 10;
    form.append(
      label(
        vault
          ? "Panel şifren"
          : "Bu cihaz için panel şifresi (en az 10 karakter)",
        pass,
      ),
    );
  }
  if (!vault)
    form.append(
      el(
        "p",
        "Sonraki girişlerinde bu tarayıcıda panel şifreni kullanacaksın.",
        "help",
      ),
    );
  submit(
    form,
    replace ? "Yeni anahtarı kaydet" : vault ? "Paneli aç" : "Cihazı bağla",
    async () => {
      let candidate,
        sessionKey,
        salt = vault?.salt;
      if (!replace) {
        salt = salt || crypto.getRandomValues(new Uint8Array(16));
        sessionKey = await derive(pass.value, salt);
        candidate = vault
          ? await unseal(sessionKey, vault)
          : credential.value.trim();
      } else {
        candidate = credential.value.trim();
        sessionKey = key;
      }
      if (!vault || replace) {
        if (!candidate.startsWith("github_pat_"))
          throw new Error(
            "Mağaza için oluşturduğun ince kapsamlı GitHub anahtarını gir.",
          );
        await verify(candidate);
        await save("vault", { salt, ...(await seal(sessionKey, candidate)) });
      }
      key = sessionKey;
      token = candidate;
      $("lock").hidden = false;
      const local = await saved("taslak");
      if (local) {
        const restored = await unseal(key, local);
        draft = restored.draft;
        dirty = restored.dirty;
        stamp = local.stamp;
      }
      if (!draft || !dirty) {
        try {
          draft = await latest(token);
          dirty = false;
          stamp = local?.stamp || null;
        } catch (e) {
          if (!draft) {
            viewOf("GitHub bağlantısı");
            view.append(
              btn("Anahtarı yenile", () => auth(true)),
              btn("Yeniden dene", () => auth()),
            );
            tell(e.message, true);
            return;
          }
        }
      }
      menu();
      arm();
    },
  );
  view.append(form);
}
async function persist(next, isDirty) {
  const nextStamp = crypto.randomUUID();
  await save(
    "taslak",
    { ...(await seal(key, { draft: next, dirty: isDirty })), stamp: nextStamp },
    stamp || null,
  );
  stamp = nextStamp;
  draft = next;
  dirty = isDirty;
}
async function edit(change, nextPage) {
  const next = structuredClone(draft);
  change(next.catalog);
  next.catalog.revision = crypto.randomUUID();
  await persist(next, true);
  nextPage();
  tell("Taslak bu cihazda kaydedildi.");
}
function glyph(i) {
  const box = el("span", null, "glyph");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  for (const [k, v] of Object.entries({
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.7",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  }))
    svg.setAttribute(k, v);
  for (const d of icons[i]) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  box.append(svg);
  return box;
}
function menu() {
  if (!draft) {
    auth();
    return;
  }
  viewOf("Mağaza yönetimi");
  const actions = [
    [
      "Ürün ekle",
      "Telefondan fotoğraf yükle, isim ve kategori belirle.",
      () => itemForm("products"),
    ],
    [
      "Ürünleri düzenle",
      "Ürünü değiştir, kaldır veya gizle.",
      () => listItems("products"),
    ],
    ["Vitrin yönetimi", "Öne çıkan ürünleri seç ve sırala.", featureList],
    [
      "Tanıtım yönetimi",
      "Kampanya ve sezon görsellerini değiştir.",
      () => listItems("slides"),
    ],
    [
      "TV yönetimi",
      "Video ekle, sırala veya kaldır.",
      () => listItems("videos"),
    ],
    [
      "Ön izleme ve yayınlama",
      dirty
        ? "Yayınlanmayı bekleyen taslağın var."
        : "Ana sayfa ve TV yayınını kontrol et.",
      preview,
    ],
  ];
  actions.forEach(([title, desc, action], i) => {
    const b = btn("", action, "menu-item");
    const box = el("span");
    box.append(el("strong", title), el("small", desc));
    b.append(glyph(i), box, el("span", "›", "arr"));
    view.append(b);
  });
  const stats = external("Ziyaretçi istatistikleri · Google Analytics ↗", "https://analytics.google.com/analytics/web/");
  stats.className = "menu-item";
  view.append(stats);
  const settings = el("details");
  settings.append(
    el("summary", "Bağlantı ve taslak"),
    btn("GitHub anahtarını yenile", () => auth(true)),
    btn("Güncel sürümü aç", refreshDraft),
  );
  view.append(settings);
}
async function refreshDraft() {
  if (
    dirty &&
    !confirm("Bu cihazdaki taslak silinsin ve mağazadaki son kayıt açılsın mı?")
  )
    return;
  const remote = await latest(token);
  await persist(remote, false);
  menu();
  tell("Mağazanın son kaydı açıldı.");
}
const labels = {
  products: ["Ürünleri düzenle", "ürün"],
  slides: ["Tanıtım yönetimi", "tanıtım"],
  videos: ["TV yönetimi", "video"],
};
function titleOf(item) {
  return item.name || item.title;
}
function rowFor(item, detail) {
  const row = el("div", null, "row");
  if (item.img) {
    const image = el("img", null, "thumb");
    image.alt = "";
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    image.onerror = () => {
      image.onerror = null;
      if (item.fallbackImg) image.src = item.fallbackImg;
      else image.hidden = true;
    };
    image.src = assetURL(item.img);
    row.append(image);
  }
  const title = el("div", titleOf(item), "label");
  if (detail) title.append(el("small", detail));
  row.append(title);
  return row;
}
function arrows(row, list, index, perform) {
  for (const [offset, icon, name] of [
    [-1, "↑", "Yukarı taşı"],
    [1, "↓", "Aşağı taşı"],
  ]) {
    const b = btn(icon, () => perform(offset));
    b.setAttribute(
      "aria-label",
      name +
        " · " +
        (row.querySelector(".label")?.firstChild?.textContent || ""),
    );
    b.disabled = index + offset < 0 || index + offset >= list.length;
    row.append(b);
  }
}
function swap(items, i, d) {
  [items[i], items[i + d]] = [items[i + d], items[i]];
}
function listItems(kind) {
  viewOf(labels[kind][0], menu);
  view.append(
    btn("Yeni " + labels[kind][1] + " ekle", () => itemForm(kind), "primary"),
  );
  const items = draft.catalog[kind];
  if (!items.length) view.append(el("p", "Henüz kayıt yok."));
  items.forEach((item, i) => {
    const row = rowFor(
      item,
      kind === "products"
        ? (item.hidden ? "Gizli · " : "") + item.category
        : null,
    );
    if (kind !== "products")
      arrows(row, items, i, (d) =>
        edit(
          (c) => swap(c[kind], i, d),
          () => listItems(kind),
        ),
      );
    row.append(btn("Düzenle", () => itemForm(kind, item)));
    view.append(row);
  });
}
function featureList() {
  viewOf("Vitrin yönetimi", menu);
  const { products, featured } = draft.catalog;
  const visible = products.filter((p) => !p.hidden);
  const selected = featured
    .map((id) => visible.find((p) => p.id === id))
    .filter(Boolean);
  view.append(el("h2", "Vitrindeki ürünler"));
  if (!selected.length) view.append(el("p", "Henüz öne çıkan ürün seçilmedi."));
  selected.forEach((item, i) => {
    const row = rowFor(item);
    arrows(row, selected, i, (d) =>
      edit((c) => {
        const a = c.featured.indexOf(item.id),
          b = c.featured.indexOf(selected[i + d].id);
        [c.featured[a], c.featured[b]] = [c.featured[b], c.featured[a]];
      }, featureList),
    );
    row.append(
      btn("Çıkar", () =>
        edit((c) => {
          c.featured = c.featured.filter((id) => id !== item.id);
        }, featureList),
      ),
    );
    view.append(row);
  });
  const others = visible.filter((x) => !featured.includes(x.id));
  if (others.length) view.append(el("h2", "Vitrine ekle"));
  others.forEach((item) => {
    const row = rowFor(item);
    row.append(
      btn("Ekle", () => edit((c) => c.featured.push(item.id), featureList)),
    );
    view.append(row);
  });
}
function secureURL(value) {
  if (!value) return "";
  try {
    const u = new URL(value);
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
  throw new Error("Tam bir https bağlantısı gir.");
}
function itemForm(kind, original) {
  const goBack = () => listItems(kind);
  const product = kind === "products",
    slide = kind === "slides",
    video = kind === "videos";
  const unit = labels[kind][1];
  viewOf((original ? "Düzenle · " : "Yeni ") + unit, original ? goBack : menu);
  const item = original || { id: crypto.randomUUID() },
    form = el("form");
  form.addEventListener("input", () => {
    editing = true;
  });
  const name = textField(
    form,
    product ? "Ürün adı" : "Başlık",
    titleOf(item),
    true,
  );
  const em = slide ? textField(form, "Vurgulu başlık", item.em) : null;
  const desc = el("textarea");
  desc.value = item.desc || "";
  desc.maxLength = 800;
  form.append(label("Açıklama", desc));
  const category = video
    ? null
    : select(
        form,
        slide ? "Yönlendirilecek kategori" : "Kategori",
        slide ? ["Tümü", ...categories] : categories,
        product ? item.category : item.cat,
      );
  let media, source, credit, license, licenseUrl, url, featured, hidden, style;
  if (video) {
    url = textField(
      form,
      "Video bağlantısı (YouTube, MP4 veya WebM)",
      item.src?.startsWith("https:") ? item.src : "",
      false,
      2000,
    );
    media = input("file");
    media.accept = "video/mp4,video/webm,video/quicktime,.mov";
    form.append(label("Veya telefondan video seç (en fazla 15 MB)", media));
    if (item.src && !item.src.startsWith("https:"))
      form.append(
        el(
          "small",
          "Bu videonun bir dosyası var. Yeni dosya veya bağlantı seçerek değiştirebilirsin.",
        ),
      );
    credit = textField(form, "Video sahibi / kaynak adı", item.credit);
    source = textField(form, "Kaynak bağlantısı", item.source, false, 2000);
    license = textField(form, "Lisans bilgisi", item.license);
    licenseUrl = textField(
      form,
      "Lisans bağlantısı",
      item.licenseUrl,
      false,
      2000,
    );
  } else {
    const img = el("img", null, "media-preview");
    img.alt = "Seçilen görsel";
    img.hidden = !item.img;
    img.referrerPolicy = "no-referrer";
    img.onerror = () => {
      img.onerror = null;
      if (item.fallbackImg) img.src = item.fallbackImg;
      else img.hidden = true;
    };
    if (item.img) img.src = assetURL(item.img);
    media = input("file");
    media.accept = "image/*";
    form.append(label("Fotoğraf seç", media), img);
    if (!original) media.required = true;
    let tempURL;
    media.onchange = () => {
      if (tempURL) URL.revokeObjectURL(tempURL);
      if (media.files[0]) {
        tempURL = URL.createObjectURL(media.files[0]);
        img.src = tempURL;
        img.hidden = false;
      }
    };
    if (slide)
      style = select(
        form,
        "Görsel türü",
        ["Mağaza fotoğrafı", "Katalog görseli", "Temsili çizim"],
        item.illustration
          ? "Temsili çizim"
          : item.storePhoto || !original
            ? "Mağaza fotoğrafı"
            : "Katalog görseli",
      );
    if (product) {
      featured = check(
        form,
        "Vitrinde göster",
        !original || draft.catalog.featured.includes(item.id),
      );
      hidden = check(form, "Ürünü mağazada gizle", !!item.hidden);
    }
  }
  submit(form, "Taslağa kaydet", async () => {
    const result = { ...item, desc: desc.value.trim() };
    if (!name.value.trim()) throw new Error("Bir ad veya başlık gir.");
    if (product) {
      result.name = name.value.trim();
      result.category = category.value;
      result.hidden = hidden.checked;
    } else result.title = name.value.trim();
    if (slide) {
      result.em = em.value.trim();
      result.cat = category.value;
      result.illustration = style.value === "Temsili çizim";
      result.storePhoto = style.value === "Mağaza fotoğrafı";
      result.representative = false;
    }
    const upload = media.files[0];
    if (video) {
      if (upload) {
        if (upload.size > 15 * 1024 * 1024)
          throw new Error(
            "15 MB’tan küçük video seç veya video bağlantısı ekle.",
          );
        const mime =
          upload.type ||
          { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" }[
            upload.name.split(".").pop().toLowerCase()
          ];
        if (!["video/mp4", "video/webm", "video/quicktime"].includes(mime))
          throw new Error("MP4, WebM veya MOV biçiminde video seç.");
        result.src = await fileData(upload.slice(0, upload.size, mime));
      } else if (url.value.trim()) {
        result.src = secureURL(url.value.trim());
        if (
          !youtubeId(result.src) &&
          !/\.(?:mp4|webm|mov)$/i.test(new URL(result.src).pathname)
        )
          throw new Error(
            "YouTube bağlantısı veya doğrudan MP4, WebM, MOV dosya bağlantısı gir.",
          );
      } else if (!item.src || item.src.startsWith("https:"))
        throw new Error("Bir video seç veya bağlantısını gir.");
      result.credit = credit.value.trim();
      result.source = secureURL(source.value.trim());
      result.license = license.value.trim();
      result.licenseUrl = secureURL(licenseUrl.value.trim());
      if (result.src !== item.src) result.original = false;
    } else if (upload) {
      result.img = await photo(upload);
      delete result.fallbackImg;
      delete result.photoType;
      delete result.source;
      result.representative = false;
    }
    await edit((c) => {
      const index = c[kind].findIndex((x) => x.id === item.id);
      if (index === -1) c[kind].push(result);
      else c[kind][index] = result;
      if (product) {
        if (!featured.checked)
          c.featured = c.featured.filter((id) => id !== item.id);
        else if (!c.featured.includes(item.id)) c.featured.push(item.id);
      }
    }, goBack);
  });
  if (original) {
    form.append(
      btn(
        "Taslağından kaldır",
        async () => {
          if (!confirm("“" + titleOf(item) + "” taslaktan kaldırılsın mı?"))
            return;
          await edit((c) => {
            c[kind] = c[kind].filter((x) => x.id !== item.id);
            if (product) c.featured = c.featured.filter((x) => x !== item.id);
          }, goBack);
        },
        "danger",
      ),
    );
  }
  view.append(form);
}
window.addEventListener("message", (e) => {
  if (
    frame &&
    e.source === frame.contentWindow &&
    e.origin === location.origin &&
    e.data?.type === "magaza-onizleme-hazir"
  ) {
    frame.contentWindow.postMessage(
      { type: "magaza-taslagi", catalog: hostedMedia(draft.catalog) },
      location.origin,
    );
  }
});
function preview() {
  viewOf("Ön izleme ve yayınlama", menu);
  const actions = el("div", null, "actions");
  frame = el("iframe", null, "preview");
  frame.title = "Mağaza taslağının ön izlemesi";
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
  function page(url) {
    frame.src = url + "?onizleme";
  }
  actions.append(
    btn("Ana sayfa", () => page("/")),
    btn("TV", () => page("/tv.html")),
  );
  const publishBtn = btn(
    "Değişiklikleri yayınla",
    async () => {
      if (!dirty || !confirm("Bu taslak müşterilere yayınlansın mı?")) return;
      const next = await publish(token, draft, (msg) => tell(msg));
      await persist(next, false);
      preview();
      checkLive(next.catalog.revision);
    },
    "primary",
  );
  publishBtn.disabled = !dirty;
  actions.append(publishBtn);
  view.append(actions, frame);
  page("/");
  tell(
    dirty
      ? "Taslak ön izlemesi. Değişiklikler yayınlamanı bekliyor."
      : "Yayınlanmayı bekleyen değişiklik yok.",
  );
}
async function checkLive(revision, attempt = 0) {
  if (!frame) return;
  try {
    const live = await publishedStore(true);
    if (live.revision === revision) {
      tell("Yayında. Mağazadaki yeni sürüm doğrulandı.");
      return;
    }
  } catch {}
  tell(
    attempt < 15
      ? "Kayıt GitHub’a ulaştı. Mağazadaki yayın kontrol ediliyor…"
      : "Kayıt GitHub’a ulaştı. Mağazanın yayına geçişi henüz doğrulanamadı.",
  );
  if (attempt < 15)
    liveTimer = setTimeout(() => checkLive(revision, attempt + 1), 4000);
}
auth().catch((e) => tell(e.message, true));
