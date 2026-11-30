(() => {
  "use strict";

  const form = document.querySelector("#upload-form");
  const fields = form.elements;
  const openFolder = document.querySelector("#open-folder");
  const folderStatus = document.querySelector("#folder-status");
  const feedback = document.querySelector("#upload-feedback");
  const saveButton = document.querySelector("#save-project");
  const previewLink = document.querySelector("#preview-project");
  const projectChoice = document.querySelector("#project-choice");
  const categoryList = document.querySelector("#project-categories");
  const assetTypes = {
    cover: { label: "封面", extensions: /^(jpe?g|png|webp|avif|gif)$/i, maxMB: 15, folder: "images" },
    video: { label: "视频", extensions: /^(mp4|webm)$/i, maxMB: 95, folder: "videos" }
  };
  const ratios = { "16 / 10": "wide", "16 / 9": "wide", "4 / 5": "portrait", "9 / 16": "portrait", "1 / 1": "square" };
  const previews = {
    cover: { node: document.querySelector("#cover-preview") },
    video: { node: document.querySelector("#video-preview") }
  };
  const localPage = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  let workspace;

  function showFeedback(message, state = "") {
    feedback.textContent = message;
    feedback.dataset.state = state;
  }

  function setBusy(busy) {
    openFolder.disabled = busy;
    saveButton.disabled = busy || !workspace;
    document.querySelector("#upload-fields").disabled = saveButton.disabled;
    document.querySelector("#media-fields").disabled = saveButton.disabled;
    form.setAttribute("aria-busy", String(busy));
  }

  async function readConfig(handle) {
    const source = await (await handle.getFile()).text();
    const assignment = /(^|\n)window\.PORTFOLIO_CONFIG\s*=\s*(\{[\s\S]*\});\s*$/.exec(source);
    if (!assignment) throw new Error("找不到可编辑的作品配置。请选择包含最新版上传页的项目根目录。");
    let config;
    try {
      config = JSON.parse(assignment[2]);
    } catch {
      throw new Error("该目录中的作品配置仍是旧格式。请选择包含最新版上传页的项目根目录。");
    }
    if (!Array.isArray(config.projects) || config.projects.some((project) => typeof project?.id !== "string")) {
      throw new Error("作品配置缺少有效的项目列表。");
    }
    const header = source.slice(0, assignment.index + assignment[1].length);
    return { config, header, source };
  }

  function fillChoices(selectedId = "") {
    const projects = workspace.config.projects;
    projectChoice.replaceChildren(new Option("新增作品", ""));
    projects.forEach((project) => {
      projectChoice.add(new Option(`更新：${project.title || project.id}`, project.id));
    });
    const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))];
    categoryList.replaceChildren(...categories.map((category) => new Option(category, category)));
    projectChoice.value = selectedId;
    fillForm(selectedId);
  }

  function updatePreview(kind, file) {
    const preview = previews[kind];
    if (preview.url) URL.revokeObjectURL(preview.url);
    preview.node.removeAttribute("src");
    preview.url = file ? URL.createObjectURL(file) : "";
    if (preview.url) preview.node.src = preview.url;
    if (kind === "video") preview.node.load();
    preview.node.hidden = !preview.url;
  }

  function fillForm(id) {
    const project = workspace.config.projects.find((item) => item.id === id);
    form.reset();
    projectChoice.value = id;
    for (const name of ["title", "client", "category", "year", "role", "description"]) {
      fields[name].value = project?.[name] || "";
    }
    fields.tools.value = project?.tools?.join(", ") || "";
    fields.aspect.value = Object.hasOwn(ratios, project?.aspect) ? project.aspect : "16 / 10";
    fields.allowDownload.checked = !project?.video || Boolean(project.download);
    for (const kind of Object.keys(assetTypes)) updatePreview(kind);
    document.querySelector("#cover-hint").textContent = project?.poster
      ? "已有关联的封面。留空则保留，选择文件可替换。"
      : "JPG、PNG、WebP、AVIF 或 GIF，最大 15 MB。";
    document.querySelector("#video-hint").textContent = project?.video
      ? "已有关联的视频。留空则保留，选择文件可替换。"
      : "可选。MP4 或 WebM，最大 95 MB。";
    previewLink.hidden = true;
  }

  openFolder.addEventListener("click", async () => {
    try {
      const root = await window.showDirectoryPicker({ id: "visual-portfolio-source", mode: "readwrite" });
      setBusy(true);
      showFeedback("");
      if (root.name === "dist") throw new Error("请选择外层项目目录（能看到 dist 的那一层）。");
      await root.getFileHandle("index.html");
      const scripts = await root.getDirectoryHandle("js");
      const handle = await scripts.getFileHandle("projects.js");
      const assets = await root.getDirectoryHandle("assets");
      const assetFolders = {
        cover: await assets.getDirectoryHandle("images"),
        video: await assets.getDirectoryHandle("videos")
      };
      workspace = { handle, assetFolders, ...(await readConfig(handle)) };
      fillChoices();
      folderStatus.textContent = `已连接 ${root.name}。作品将保存到这个本地目录。`;
    } catch (error) {
      if (error.name === "AbortError") return;
      const message = error.name === "NotFoundError" || error.name === "TypeMismatchError"
        ? "所选目录缺少作品集文件，请选择包含 index.html、js 和 assets 的项目根目录。"
        : error.message;
      showFeedback(message, "error");
    } finally {
      setBusy(false);
    }
  });

  projectChoice.addEventListener("change", () => {
    showFeedback("");
    fillForm(projectChoice.value);
  });
  for (const kind of Object.keys(assetTypes)) {
    fields[kind].addEventListener("change", () => updatePreview(kind, fields[kind].files[0]));
  }

  function validateAsset(kind) {
    const file = fields[kind].files[0];
    if (!file) return null;
    const { label, extensions, maxMB } = assetTypes[kind];
    const extension = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase();
    if (!extension || !extensions.test(extension)) throw new Error(`${label}文件格式不支持。`);
    if (!file.size || file.size > maxMB * 1_000_000) throw new Error(`${label}文件须大于 0 且不超过 ${maxMB} MB。`);
    return { file, extension };
  }

  async function writeAsset(kind, asset, id, created) {
    const folder = workspace.assetFolders[kind];
    const name = `${id}-${crypto.randomUUID()}.${asset.extension}`;
    const handle = await folder.getFileHandle(name, { create: true });
    created.push({ folder, name });
    const output = await handle.createWritable();
    try {
      await output.write(asset.file);
      await output.close();
    } catch (error) {
      await output.abort().catch(() => {});
      throw error;
    }
    return `../assets/${assetTypes[kind].folder}/${name}`;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!workspace || saveButton.disabled) return;
    const input = new FormData(form);
    const value = (name) => String(input.get(name) || "").trim();
    const existing = workspace.config.projects.find((project) => project.id === value("project-choice"));
    const created = [];
    let output;
    let committed = false;
    setBusy(true);
    previewLink.hidden = true;
    showFeedback("正在写入作品，请保持页面开启…");

    try {
      const title = value("title");
      const category = value("category");
      const description = value("description");
      if (!title || !category || !description) throw new Error("请填写作品名称、分类和介绍。");
      const cover = validateAsset("cover");
      const video = validateAsset("video");
      if (!cover && !existing?.poster) throw new Error("请为作品选择一张封面。");

      output = await workspace.handle.createWritable({ mode: "exclusive" });
      const latest = await readConfig(workspace.handle);
      if (latest.source !== workspace.source) throw new Error("作品配置已在其他窗口修改。请保存当前填写内容，重新选择项目目录后再提交。");

      const id = existing?.id || `project-${crypto.randomUUID()}`;
      // Use a fresh safe filename even when an older project has a custom ID.
      const assetId = /^[a-z0-9_-]{1,64}$/i.test(id) ? id : "project";
      const poster = cover ? await writeAsset("cover", cover, assetId, created) : existing.poster;
      const videoPath = video ? await writeAsset("video", video, assetId, created) : existing?.video || "";
      const aspect = value("aspect");
      const client = value("client") || "PERSONAL PROJECT";
      const project = {
        ...existing,
        id, category, client, title,
        year: value("year"),
        format: `${aspect.replace(" / ", ":")} ${videoPath ? "FILM" : "KEY VISUAL"}`,
        role: value("role"),
        description,
        intro: `${client} — ${title}\n${description}`,
        tools: value("tools").split(/[,，、]/).map((tool) => tool.trim()).filter(Boolean),
        poster,
        video: videoPath,
        download: input.has("allowDownload") && videoPath ? (video ? videoPath : existing?.download || videoPath) : "",
        accent: existing?.accent || ["#ececec", "#6e7c89", "#111111"],
        aspect,
        size: existing?.aspect === aspect ? existing.size || ratios[aspect] : ratios[aspect]
      };
      const projects = existing
        ? latest.config.projects.map((item) => item.id === id ? project : item)
        : [project, ...latest.config.projects];
      const config = { ...latest.config, projects };
      const source = `${latest.header}window.PORTFOLIO_CONFIG = ${JSON.stringify(config, null, 2)};\n`;
      await output.write(source);
      await output.close();
      committed = true;

      Object.assign(workspace, { config, source });
      fillChoices(id);
      previewLink.href = `./project.html?id=${encodeURIComponent(id)}`;
      previewLink.hidden = !localPage;
      showFeedback(`「${title}」已保存到本机。将项目改动推送到 GitHub 后，线上作品集才会更新。`, "success");
    } catch (error) {
      if (!committed) {
        await output?.abort().catch(() => {});
        await Promise.allSettled(created.map(({ folder, name }) => folder.removeEntry(name)));
      }
      const message = error.name === "NoModificationAllowedError"
        ? "作品文件正在另一个窗口中写入，请稍后重试。"
        : error.message;
      showFeedback(`保存失败：${message}`, "error");
    } finally {
      setBusy(false);
    }
  });

  if (typeof window.showDirectoryPicker !== "function") {
    openFolder.disabled = true;
    folderStatus.textContent = "请在电脑上使用最新版 Chrome 或 Edge 打开这个上传页。";
  }
})();
