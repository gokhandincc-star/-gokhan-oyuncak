import { loadStore, showLoadError, youtubeId } from "./magaza-verisi.js";
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(text, href) {
  const node = el("a", text);
  node.href = href;
  node.rel = "noopener noreferrer";
  node.target = "_blank";
  return node;
}
function card(item) {
  const article = el("article", "", "video");
  const screen = el("div", "", "screen");
  const play = el("button", "", "play");
  play.setAttribute("aria-label", item.title + " videosunu oynat");
  play.append(el("span", item.icon || "▶"), el("b", "▶ Oynat"));
  const message = el("p", "", "error");
  message.hidden = true;
  message.setAttribute("role", "status");
  screen.append(play, message);
  const copy = el("div", "", "copy");
  copy.append(el("h2", item.title), el("p", item.desc));
  if (item.credit || item.source || item.license) {
    const details = el("details");
    const info = el("p", item.credit);
    if (item.license)
      info.append(
        " · ",
        item.licenseUrl ? link(item.license, item.licenseUrl) : item.license,
      );
    if (item.source) info.append(" · ", link("Orijinal kaynak", item.source));
    if (item.original) info.append(". İçerik değiştirilmemiştir.");
    details.append(el("summary", "Kaynak ve lisans"), info);
    copy.append(details);
  }
  function stopOtherPlayers() {
    document.querySelectorAll(".screen").forEach((box) => {
      if (box === screen) return;
      box.querySelector("video")?.pause();
      const frame = box.querySelector("iframe");
      if (frame) {
        frame.remove();
        box.querySelector("button").hidden = false;
      }
    });
  }
  play.onclick = () => {
    stopOtherPlayers();
    play.hidden = true;
    message.hidden = true;
    const id = youtubeId(item.src);
    if (id) {
      const frame = el("iframe");
      frame.title = item.title;
      frame.allowFullscreen = true;
      frame.allow = "autoplay; encrypted-media; picture-in-picture";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.style.cssText = "width:100%;height:100%;border:0";
      frame.src =
        "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
      screen.append(frame);
      return;
    }
    const video = el("video");
    video.controls = true;
    video.playsInline = true;
    const fail = () => {
      if (!video.isConnected) return;
      video.remove();
      play.hidden = false;
      message.hidden = false;
      message.textContent = "Video açılamadı. Yeniden deneyebilirsin.";
    };
    video.onerror = fail;
    video.onplay = stopOtherPlayers;
    screen.append(video);
    video.src = item.src;
    video.play().catch((e) => {
      if (e.name !== "NotAllowedError" && e.name !== "AbortError") fail();
    });
  };
  article.append(screen, copy);
  return article;
}
loadStore()
  .then((data) => {
    const list = document.querySelector(".videos");
    list.replaceChildren(...data.videos.map(card));
    if (!data.videos.length) list.append(el("p", "Şu anda yayında video yok."));
  })
  .catch(showLoadError);
