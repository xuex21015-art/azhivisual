(function () {
  "use strict";

  const config = window.PORTFOLIO_CONFIG || { projects: [] };
  const projects = config.projects || [];
  const grid = document.querySelector("[data-project-grid]");
  const filters = document.querySelector("[data-filters]");
  const toast = document.querySelector("[data-toast]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>\"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;"
  }[char]));

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function visualMarkup(project, index) {
    if (project.poster) {
      return `<img src="${escapeHTML(project.poster)}" alt="${escapeHTML(project.client + " — " + project.title)}" loading="${index < 3 ? "eager" : "lazy"}">`;
    }
    const accent = project.accent || ["#ddd", "#888", "#111"];
    return `
      <span class="placeholder-visual" style="--c1:${escapeHTML(accent[0])};--c2:${escapeHTML(accent[1])};--c3:${escapeHTML(accent[2])}">
        <span class="visual-ring"></span>
        <span class="visual-line"></span>
        <span class="visual-code">PLACEHOLDER / ${String(index + 1).padStart(2, "0")}</span>
      </span>`;
  }

  function cardMarkup(project, index) {
    return `
      <article class="project-card reveal" data-category="${escapeHTML(project.category)}" data-size="${escapeHTML(project.size || "standard")}">
        <a class="project-link" href="./project.html?id=${encodeURIComponent(project.id)}" aria-label="查看 ${escapeHTML(project.client)} ${escapeHTML(project.title)}">
          <span class="project-media" style="--ratio:${escapeHTML(project.aspect || "16 / 10")}">
            ${visualMarkup(project, index)}
            <span class="project-hover"><span>VIEW PROJECT</span></span>
          </span>
          <span class="project-caption">
            <span><strong>${escapeHTML(project.client)}</strong><small>${escapeHTML(project.title)}</small></span>
            <span><small>${escapeHTML(project.category)}</small><small>${escapeHTML(project.year)}</small></span>
          </span>
        </a>
      </article>`;
  }

  function renderProjects(category = "All") {
    const filtered = category === "All" ? projects : projects.filter((item) => item.category === category);
    grid.innerHTML = filtered.map(cardMarkup).join("");
    requestAnimationFrame(() => observeReveals(grid));
  }

  function renderFilters() {
    const categories = ["All", ...new Set(projects.map((item) => item.category))];
    filters.innerHTML = categories.map((category, index) => `
      <button type="button" class="${index === 0 ? "is-active" : ""}" data-category="${escapeHTML(category)}">
        ${category === "All" ? "All Work" : escapeHTML(category)}
      </button>`).join("");

    filters.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-category]");
      if (!button) return;
      filters.querySelectorAll("button").forEach((item) => item.classList.toggle("is-active", item === button));
      renderProjects(button.dataset.category);
    });
  }

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8%", threshold: 0.06 });

  function observeReveals(scope = document) {
    scope.querySelectorAll(".reveal:not(.is-visible)").forEach((element) => revealObserver.observe(element));
  }

  function updateScrollUI() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    document.documentElement.style.setProperty("--page-progress", progress.toFixed(4));

    const hero = document.querySelector(".hero");
    if (hero) {
      const heroProgress = Math.max(0, Math.min(1, window.scrollY / Math.max(1, hero.offsetHeight - window.innerHeight)));
      hero.style.setProperty("--hero-progress", heroProgress.toFixed(4));
    }
    document.querySelector("[data-header]")?.classList.toggle("is-scrolled", window.scrollY > 80);
  }

  document.addEventListener("click", async (event) => {
    const copyButton = event.target.closest("[data-copy]");
    if (copyButton) {
      try {
        await navigator.clipboard.writeText(copyButton.dataset.copy);
        showToast("已复制到剪贴板");
      } catch {
        showToast("请手动复制：" + copyButton.dataset.copy);
      }
    }

    const downloadButton = event.target.closest("[data-portfolio-download]");
    if (downloadButton) {
      if (config.portfolioFile) {
        const link = document.createElement("a");
        link.href = config.portfolioFile;
        link.download = "portfolio";
        link.click();
      } else {
        showToast("作品集文件尚未添加，请在 projects.js 中配置");
      }
    }
  });

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScrollUI();
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener("pointermove", (event) => {
    document.documentElement.style.setProperty("--cursor-x", `${event.clientX}px`);
    document.documentElement.style.setProperty("--cursor-y", `${event.clientY}px`);
  }, { passive: true });

  document.querySelector("[data-year]").textContent = new Date().getFullYear();
  renderFilters();
  renderProjects();
  observeReveals();
  updateScrollUI();

  if (reduceMotion) {
    document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
  }
})();
