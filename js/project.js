(function () {
  "use strict";

  const config = window.PORTFOLIO_CONFIG || { projects: [] };
  const projects = config.projects || [];
  const root = document.querySelector("[data-project-detail]");
  const toast = document.querySelector("[data-toast]");
  const id = new URLSearchParams(location.search).get("id");
  let index = projects.findIndex((item) => item.id === id);
  if (index < 0) index = 0;
  const project = projects[index];

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>\"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;"
  }[char]));

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function projectVisual(item) {
    if (item.video) {
      return `<video src="${escapeHTML(item.video)}" poster="${escapeHTML(item.poster)}" controls playsinline preload="metadata"></video>`;
    }
    if (item.poster) {
      return `<img src="${escapeHTML(item.poster)}" alt="${escapeHTML(item.client + " — " + item.title)}">`;
    }
    const accent = item.accent || ["#ddd", "#777", "#111"];
    return `
      <div class="detail-placeholder" style="--c1:${escapeHTML(accent[0])};--c2:${escapeHTML(accent[1])};--c3:${escapeHTML(accent[2])}">
        <span class="detail-orbit"></span>
        <span class="detail-project-code">REAL MEDIA PLACEHOLDER</span>
        <span class="detail-project-name">${escapeHTML(item.title)}</span>
      </div>`;
  }

  if (!project) {
    root.innerHTML = `<div class="project-not-found"><h1>Project not found.</h1><a href="./index.html#work">返回作品列表</a></div>`;
    return;
  }

  document.title = `${project.client} — ${project.title}`;
  const previous = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  root.innerHTML = `
    <section class="project-stage" aria-label="项目主视觉">
      <div class="project-stage-media" style="--ratio:${escapeHTML(project.aspect || "16 / 10")}">
        ${projectVisual(project)}
      </div>
      <div class="project-stage-actions">
        <button type="button" data-copy-intro>COPY INFO <small>复制介绍</small></button>
        <button type="button" data-download ${project.download ? "" : "aria-disabled=\"true\""}>DOWNLOAD <small>下载作品</small></button>
      </div>
    </section>

    <section class="project-info">
      <div class="project-title-block">
        <p class="eyebrow">${escapeHTML(project.category)} · ${escapeHTML(project.year)}</p>
        <h1>${escapeHTML(project.client)}<span>${escapeHTML(project.title)}</span></h1>
      </div>
      <div class="project-description">
        <p>${escapeHTML(project.description)}</p>
        <dl>
          <div><dt>ROLE</dt><dd>${escapeHTML(project.role)}</dd></div>
          <div><dt>FORMAT</dt><dd>${escapeHTML(project.format)}</dd></div>
          <div><dt>TOOLS / SCOPE</dt><dd>${project.tools.map(escapeHTML).join(" · ")}</dd></div>
        </dl>
      </div>
    </section>

    <nav class="project-pagination" aria-label="项目切换">
      <a href="./project.html?id=${encodeURIComponent(previous.id)}"><small>PREVIOUS</small><span>${escapeHTML(previous.title)}</span></a>
      <a href="./project.html?id=${encodeURIComponent(next.id)}"><small>NEXT</small><span>${escapeHTML(next.title)}</span></a>
    </nav>`;

  root.querySelector("[data-copy-intro]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(project.intro);
      showToast("项目介绍已复制");
    } catch {
      showToast("复制失败，请手动选择项目介绍");
    }
  });

  root.querySelector("[data-download]").addEventListener("click", () => {
    if (!project.download) {
      showToast("真实视频尚未添加");
      return;
    }
    const link = document.createElement("a");
    link.href = project.download;
    link.download = "";
    link.click();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") location.href = "./index.html#work";
    if (event.key === "ArrowLeft") location.href = `./project.html?id=${encodeURIComponent(previous.id)}`;
    if (event.key === "ArrowRight") location.href = `./project.html?id=${encodeURIComponent(next.id)}`;
  });

  window.addEventListener("pointermove", (event) => {
    document.documentElement.style.setProperty("--cursor-x", `${event.clientX}px`);
    document.documentElement.style.setProperty("--cursor-y", `${event.clientY}px`);
  }, { passive: true });
})();
