import { trackProductView } from "/analitik.js";
import { loadStore, showLoadError } from "/magaza-verisi.js";
function start(data) {
  const products = data.products.filter((p) => !p.hidden);
  const featured = data.featured
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);
  const slides = data.slides;
  const $ = (id) => document.getElementById(id);
  const catArt = [
    "/assets/magaza/3a5b59114cfd48da.jpg",
    "/assets/magaza/0bda9a81418560e3.jpg",
    "/assets/magaza/6594b108ab4d64e7.jpg",
    "/assets/magaza/298c4ef14f0e7172.jpg",
    "/assets/magaza/fa23d1c95bbb03bb.jpg",
    "/assets/magaza/e3f7aa8d868221b6.jpg",
  ];
  const categoryData = [
    ["Bebekler", "Barbie & Bebekler", "🪆", "#ffc4e2"],
    ["Arabalar", "Arabalar & Hot Wheels", "🏎️", "#74dfff"],
    ["Yapı setleri", "LEGO & Bloklar", "🧱", "#ffe16e"],
    ["Aile oyunları", "Kutu Oyunları", "🎲", "#d5b9ff"],
    ["Peluşlar", "Peluş Oyuncaklar", "🧸", "#96efcd"],
    ["Hediyelikler", "Yılbaşı Ürünleri", "🎁", "#ffe5a3"],
  ];
  let cat = "Tümü",
    q = "",
    page = 0,
    favOnly = false,
    expanded = false,
    heroIndex = 0;
  let favorites = new Set();
  try {
    favorites = new Set(JSON.parse(localStorage.getItem("gokhan-fav") || "[]"));
  } catch (e) {}
  favorites = new Set(
    products
      .filter((p) => favorites.has(p.id) || favorites.has(p.name))
      .map((p) => p.id),
  );
  const norm = (s) => s.toLocaleLowerCase("tr-TR");
  function drawHero() {
    let section = $("heroTitle").closest("section");
    section.hidden = !slides.length;
    if (!slides.length) return;
    let h = slides[heroIndex];
    $("heroTitle").replaceChildren(document.createTextNode(h.title + " "));
    let e = document.createElement("em");
    e.textContent = h.em;
    $("heroTitle").append(e);
    $("heroDesc").textContent = h.desc;
    $("heroImg").referrerPolicy = "no-referrer";
    $("heroImg").onerror = () => {
      $("heroImg").onerror = null;
      $("heroImg").src = h.fallbackImg || "/assets/magaza/0a667d0112928d07.svg";
    };
    $("heroImg").src = h.img;
    $("heroImg").alt = h.illustration
      ? "Renkli oyuncak dünyası temsili çizimi"
      : h.title;
    $("heroArt").classList.toggle("photo-mode", !h.illustration);
    $("artNote").textContent = h.illustration
      ? "Temsili tema görseli"
      : h.representative
        ? "Temsili katalog görseli"
        : h.storePhoto
          ? "Mağazamızdan gerçek fotoğraf"
          : "Katalog ürün görseli";
    $("dots").replaceChildren(
      ...slides.map((_, i) => {
        let b = document.createElement("button");
        b.className = "dot" + (i === heroIndex ? " current" : "");
        b.setAttribute("aria-label", "Tanıtım " + (i + 1));
        b.onclick = () => {
          heroIndex = i;
          drawHero();
        };
        return b;
      }),
    );
  }
  function changeHero(d) {
    heroIndex = (heroIndex + d + slides.length) % slides.length;
    drawHero();
  }
  $("heroPrev").onclick = () => changeHero(-1);
  $("heroNext").onclick = () => changeHero(1);
  $("heroGo").onclick = () => setCat(slides[heroIndex].cat);
  function setCat(c, scroll = true, showAll = false) {
    cat = c;
    q = "";
    page = 0;
    favOnly = false;
    expanded = showAll;
    $("search").value = $("mobileq").value = "";
    render();
    if (scroll) $("oyuncaklar").scrollIntoView({ block: "start" });
  }
  function saveFav() {
    try {
      if (window.parent === window)
        localStorage.setItem("gokhan-fav", JSON.stringify([...favorites]));
    } catch (e) {}
    $("favcount").textContent = favorites.size;
  }
  function categoryButtons() {
    $("cats").replaceChildren(
      ...categoryData.map(([c, label, icon, color], i) => {
        let b = document.createElement("button");
        b.className = "category" + (cat === c && !favOnly ? " selected" : "");
        b.style.setProperty("--cat", color);
        b.setAttribute("aria-pressed", String(cat === c && !favOnly));
        let e = document.createElement("img");
        e.src = catArt[i];
        e.alt = "";
        b.setAttribute("aria-label", label);
        b.append(e);
        b.onclick = () => setCat(c);
        return b;
      }),
    );
    document
      .querySelectorAll("[data-cat]")
      .forEach((b) =>
        b.classList.toggle("active", b.dataset.cat === cat && !favOnly),
      );
  }
  function showDetail(p) {
    $("detailImg").referrerPolicy = "no-referrer";
    $("detailImg").onerror = () => {
      $("detailImg").onerror = null;
      $("detailImg").src =
        p.fallbackImg || "/assets/magaza/0a667d0112928d07.svg";
    };
    $("detailImg").src = p.img;
    $("detailImg").alt = p.name;
    $("detailTitle").textContent = p.name;
    $("detailText").textContent =
      p.desc +
      (p.representative
        ? " · Temsili katalog görseli; model ve renkler farklılık gösterebilir."
        : "") +
      ". Güncel fiyat ve stok bilgisi için bize ulaşabilirsiniz.";
    $("detailWA").href =
      "https://wa.me/905375078848?text=" +
      encodeURIComponent(
        "Merhaba, " + p.name + " hakkında bilgi alabilir miyim?",
      );
    $("detail").showModal();
    trackProductView(p);
  }
  function pageSize() {
    return innerWidth <= 690 ? 4 : innerWidth <= 1050 ? 6 : 5;
  }
  function render() {
    categoryButtons();
    saveFav();
    let pool =
      cat === "Tümü" && !favOnly && !q && !expanded ? featured : products;
    let all = pool.filter(
      (p) =>
        (favOnly
          ? favorites.has(p.id)
          : cat === "Tümü" || p.category === cat) &&
        norm(p.name + " " + p.desc + " " + p.category).includes(norm(q)),
    );
    let size = expanded ? Math.max(all.length, 1) : pageSize(),
      pages = Math.max(1, Math.ceil(all.length / size));
    page = Math.min(page, pages - 1);
    $("catalogTitle").textContent = favOnly
      ? "♡ Favorilerim"
      : cat === "Tümü"
        ? expanded || q
          ? "★ Tüm Oyuncaklar"
          : "★ Öne Çıkan Ürünler"
        : "★ " + cat;
    $("filterNote").textContent = q ? "Arama: " + q : "";
    $("cards").replaceChildren(
      ...all.slice(page * size, (page + 1) * size).map((p) => {
        let a = document.createElement("article");
        a.className = "card";
        let img = document.createElement("img");
        img.referrerPolicy = "no-referrer";
        img.onerror = () => {
          img.onerror = null;
          img.src = p.fallbackImg || "/assets/magaza/0a667d0112928d07.svg";
        };
        img.src = p.img;
        img.alt = p.name;
        img.loading = "lazy";
        let h = document.createElement("h3");
        h.textContent = p.name;
        let d = document.createElement("p");
        d.textContent = p.desc + (p.representative ? " · Temsili görsel" : "");
        let b = document.createElement("button");
        b.className = "pill";
        b.textContent = "Ürünü İncele ›";
        b.onclick = () => showDetail(p);
        let f = document.createElement("button");
        f.className = "fav" + (favorites.has(p.id) ? " on" : "");
        f.textContent = favorites.has(p.id) ? "♥" : "♡";
        f.setAttribute("aria-label", p.name + " favori");
        f.setAttribute("aria-pressed", String(favorites.has(p.id)));
        f.onclick = () => {
          favorites.has(p.id) ? favorites.delete(p.id) : favorites.add(p.id);
          render();
        };
        a.append(img, h, d, b, f);
        return a;
      }),
    );
    if (!all.length) {
      let e = document.createElement("div");
      e.className = "empty";
      e.textContent = favOnly
        ? "Henüz favori ürün eklemediniz."
        : "Aramanıza uygun ürün bulunamadı.";
      $("cards").append(e);
    }
    $("prev").disabled = page === 0;
    $("next").disabled = page >= pages - 1;
    $("status").textContent = all.length
      ? `${all.length} ürün · ${page + 1}/${pages} sayfa`
      : "0 ürün";
    $("all").textContent = expanded ? "Sayfalı Görünüm" : "Tümünü Gör ›";
  }
  $("prev").onclick = () => {
    page--;
    render();
  };
  $("next").onclick = () => {
    page++;
    render();
  };
  $("all").onclick = () => {
    expanded = !expanded;
    page = 0;
    render();
  };
  $("favorites").onclick = () => {
    favOnly = !favOnly;
    cat = "Tümü";
    page = 0;
    q = "";
    $("search").value = $("mobileq").value = "";
    render();
    $("oyuncaklar").scrollIntoView();
  };
  document
    .querySelectorAll("[data-cat]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          setCat(
            b.dataset.cat,
            !b.textContent.includes("Ana Sayfa"),
            b.dataset.cat === "Tümü" && !b.textContent.includes("Ana Sayfa"),
          )),
    );
  for (const [input, form] of [
    ["search", "searchform"],
    ["mobileq", "mobileform"],
  ]) {
    $(input).addEventListener("input", () => {
      q = $(input).value.trim();
      $("search").value = $("mobileq").value = q;
      cat = "Tümü";
      favOnly = false;
      page = 0;
      render();
    });
    $(form).onsubmit = (e) => {
      e.preventDefault();
      $("oyuncaklar").scrollIntoView();
    };
  }
  $("hamb").onclick = () => {
    let open = $("menu").classList.toggle("open");
    $("hamb").setAttribute("aria-expanded", String(open));
  };
  for (const [c, label] of categoryData) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      setCat(c);
      $("menu").classList.remove("open");
      $("hamb").setAttribute("aria-expanded", "false");
    };
    $("menu").append(b);
  }
  $("detail").querySelector(".close").onclick = () => $("detail").close();
  window.addEventListener("resize", render);
  drawHero();
  render();
}
loadStore().then(start).catch(showLoadError);
