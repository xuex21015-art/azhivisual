(() => {
  "use strict";

  const categories = {
    video: { label: "视频", formats: ["mp4", "mov", "webm", "m4v"], media: "video" },
    image: { label: "图片", formats: ["jpg", "jpeg", "png", "webp", "avif", "gif", "bmp"], media: "img" },
    slides: { label: "PPT", formats: ["ppt", "pptx", "pps", "ppsx", "odp"] },
    document: { label: "文档", formats: ["pdf", "doc", "docx", "txt", "md", "rtf", "odt"] },
    sheet: { label: "表格", formats: ["xls", "xlsx", "csv", "tsv", "ods"] }
  };
  const tabs = [...document.querySelectorAll("#upload-categories button")];
  const choose = document.querySelector("#choose-files");
  const input = document.querySelector("#upload-files");
  const drop = document.querySelector("#upload-drop");
  const feedback = document.querySelector("#upload-feedback");
  const list = document.querySelector("#library-files");
  const dialog = document.querySelector("#preview-dialog");
  const preview = document.querySelector("#preview-content");
  const previewMessage = document.querySelector("#preview-message");
  const dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });
  const dbName = "azhivisual-material-library";
  let current = "video";
  let database;
  let items = [];
  let busy = false;
  let previewUrl;

  function setFeedback(message, state = "") {
    feedback.textContent = message;
    feedback.dataset.state = state;
  }

  function openLibrary() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("items", { keyPath: "id" });
        request.result.createObjectStore("contents");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function transact(stores, mode, queue) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(stores, mode);
      let request;
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error || new Error("事务中止"));
      request = queue(transaction);
    });
  }

  function saveFile(file, category, extension) {
    const metadata = {
      id: crypto.randomUUID(),
      category, extension,
      name: file.name,
      bytes: file.size,
      addedAt: Date.now()
    };
    return transact(["items", "contents"], "readwrite", (transaction) => {
      transaction.objectStore("items").add(metadata);
      transaction.objectStore("contents").add(file, metadata.id);
    });
  }

  function getFile(id) {
    return transact("contents", "readonly", (transaction) => transaction.objectStore("contents").get(id));
  }

  async function refresh() {
    items = await transact("items", "readonly", (transaction) => transaction.objectStore("items").getAll());
    items.sort((a, b) => b.addedAt - a.addedAt || a.name.localeCompare(b.name, "zh-CN"));
    render();
  }

  function setCategory(category) {
    current = category;
    const { label, formats } = categories[current];
    tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.category === current)));
    document.querySelector("#upload-heading").textContent = `上传${label}`;
    choose.textContent = `选择${label}`;
    input.setAttribute("aria-label", `选择${label}文件`);
    input.accept = formats.map((extension) => `.${extension}`).join(",");
    document.querySelector("#upload-formats").textContent = formats.join("、").toUpperCase();
    document.querySelector("#library-heading").textContent = `已添加的${label}`;
    if (database) setFeedback("");
    render();
  }

  function describeSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function action(label, intent, item) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.action = intent;
    button.dataset.id = item.id;
    button.setAttribute("aria-label", `${label} ${item.name}`);
    return button;
  }

  function renderRow(item) {
    const row = document.createElement("li");
    row.className = "library-file";
    const details = document.createElement("div");
    const name = document.createElement("p");
    name.className = "library-name";
    name.textContent = item.name;
    const meta = document.createElement("p");
    meta.className = "library-meta";
    meta.textContent = `${item.extension.toUpperCase()} · ${describeSize(item.bytes)} · ${dateFormat.format(item.addedAt)}`;
    details.append(name, meta);
    const actions = document.createElement("div");
    actions.className = "library-actions";
    if (categories[item.category].media) actions.append(action("预览", "preview", item));
    actions.append(action("下载", "download", item), action("移除", "remove", item));
    row.append(details, actions);
    return row;
  }

  function render() {
    const filtered = items.filter((item) => item.category === current);
    document.querySelector("#library-count").textContent = `${filtered.length} 个文件`;
    document.querySelector("#library-empty").hidden = filtered.length > 0;
    list.replaceChildren(...filtered.map(renderRow));
  }

  async function importFiles(files) {
    if (!database || busy || files.length === 0) return;
    const category = current;
    const { label, formats } = categories[category];
    const rejected = [];
    let saved = 0;
    busy = true;
    choose.disabled = true;
    drop.setAttribute("aria-busy", "true");
    tabs.forEach((tab) => { tab.disabled = true; });
    navigator.storage?.persist?.().catch(() => {});

    try {
      for (const [index, file] of files.entries()) {
        setFeedback(`正在保存 ${index + 1} / ${files.length}：${file.name}`);
        const extension = file.name.split(".").pop().toLowerCase();
        if (!file.name.includes(".") || !formats.includes(extension) || file.size === 0) {
          rejected.push(`${file.name}（格式不属于${label}或文件为空）`);
          continue;
        }
        try {
          await saveFile(file, category, extension);
          saved++;
        } catch (error) {
          const reason = error.name === "QuotaExceededError" ? "浏览器空间不足" : "浏览器未能保存";
          rejected.push(`${file.name}（${reason}）`);
        }
      }
      await refresh();
      const message = [`已添加 ${saved} 个${label}文件。`];
      if (rejected.length) message.push(`未添加：${rejected.join("、")}。`);
      setFeedback(message.join(" "), rejected.length ? "error" : "success");
    } catch {
      setFeedback("无法刷新素材列表。请重新打开页面查看已保存的文件。", "error");
    } finally {
      input.value = "";
      busy = false;
      choose.disabled = false;
      drop.setAttribute("aria-busy", "false");
      tabs.forEach((tab) => { tab.disabled = false; });
      choose.focus();
    }
  }

  function showPreview(item, file) {
    if (dialog.open) return;
    const media = document.createElement(categories[item.category].media);
    document.querySelector("#preview-title").textContent = item.name;
    if (item.category === "video") {
      media.controls = true;
      media.playsInline = true;
    } else {
      media.alt = item.name;
    }
    previewMessage.hidden = true;
    media.addEventListener("error", () => { previewMessage.hidden = false; }, { once: true });
    previewUrl = URL.createObjectURL(file);
    media.src = previewUrl;
    preview.replaceChildren(media);
    dialog.showModal();
  }

  function download(item, file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = item.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function remove(item) {
    if (!window.confirm(`从这个浏览器的素材库移除「${item.name}」？你电脑上的原文件会保留。`)) return;
    await transact(["items", "contents"], "readwrite", (transaction) => {
      transaction.objectStore("items").delete(item.id);
      transaction.objectStore("contents").delete(item.id);
    });
    await refresh();
    setFeedback(`已从素材库移除「${item.name}」。`, "success");
  }

  tabs.forEach((tab) => tab.addEventListener("click", () => setCategory(tab.dataset.category)));
  choose.addEventListener("click", () => input.click());
  input.addEventListener("change", () => importFiles([...input.files]));
  drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    if (database && !busy && event.dataTransfer.types.includes("Files")) drop.classList.add("is-dragging");
  });
  drop.addEventListener("dragleave", (event) => {
    if (!drop.contains(event.relatedTarget)) drop.classList.remove("is-dragging");
  });
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("is-dragging");
    importFiles([...event.dataTransfer.files]);
  });

  list.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button || busy) return;
    const item = items.find((entry) => entry.id === button.dataset.id);
    if (!item) return;
    button.disabled = true;
    try {
      if (button.dataset.action === "remove") {
        await remove(item);
        return;
      }
      const file = await getFile(item.id);
      if (!file) throw new Error("找不到文件");
      if (button.dataset.action === "preview") showPreview(item, file);
      else download(item, file);
    } catch {
      setFeedback(`无法处理「${item.name}」，请刷新后重试。`, "error");
    } finally {
      button.disabled = false;
    }
  });

  dialog.addEventListener("close", () => {
    preview.replaceChildren();
    URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
  });

  setCategory(current);
  openLibrary().then(async (connection) => {
    database = connection;
    await refresh();
    choose.disabled = false;
  }).catch(() => {
    setFeedback("这个浏览器无法访问本地素材库。请用常规窗口打开此页后再试。", "error");
  });
})();
