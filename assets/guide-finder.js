(function () {
  "use strict";
  // Optional guide navigation. Failure leaves the authored reader available.
  var catalogue = window.webGuideFinderCatalog;
  var content, form, results, status, controls = {}, panel;
  var english = window.webGuideLanguage && window.webGuideLanguage.language === "en";
  var words = english ? {
    title: "Quick find", model: "MCU", bus: "Interface", task: "Reading task", query: "Keywords",
    allModel: "All MCUs", allBus: "All interfaces", allTask: "Choose a task", clear: "Clear",
    example: "For example: F24 I2C wiring", start: "Choose a task, an MCU, an interface, or enter keywords.",
    empty: "No matching entry. Try fewer keywords or change the filters.",
    unsupported: "This project set does not provide the selected MCU/interface combination.",
    unavailable: "Quick find is unavailable. The guide contents and chapter links remain available.",
    invalid: "Invalid filter values were ignored. Select the required MCU and interface again.",
    count: " matching entries", limit: "Showing the first 12. Refine the filters for more specific results.",
    source: "source", config: "configuration and workflow", shared: "Shared packet format",
    context: "Selected configuration", back: "Return to configuration", pins: "Wiring", scope: "Scope and shared protocol"
  } : {
    title: "快速查找", model: "MCU 型號", bus: "介面", task: "閱讀目的", query: "關鍵字",
    allModel: "全部 MCU", allBus: "全部介面", allTask: "選擇閱讀目的", clear: "清除",
    example: "例如：F24 I2C 接線", start: "選擇目的、型號、介面，或輸入關鍵字。",
    empty: "沒有符合的入口，可減少關鍵字或調整篩選條件。",
    unsupported: "此套範例未提供所選型號與介面的配對工程。",
    unavailable: "快速查找暫時無法使用，仍可閱讀正文與章節目錄。",
    invalid: "已忽略無效的查找條件，請重新選擇所需型號與介面。",
    count: " 項符合", limit: "目前顯示前 12 項，可選擇型號或目的縮小範圍。",
    source: "原始碼", config: "工程與機制", shared: "共用封包格式",
    context: "目前配置", back: "返回配置", pins: "接線", scope: "範圍與共用協定"
  };
  var guidePath = /^\/slide_(?:boot_loader_for_(?:RL78|RH850|RA6|U5L)|simple_renesas_isp_tool)\//;
  var aliases = {
    flow: "架構 流程 lifecycle architecture flow",
    enter: "返回 app boot enter reset 重置 handoff",
    metadata: "metadata irq interrupt 向量 中斷 映像",
    packets: "packet packets frame format 封包 格式 crc crc128",
    operation: "操作 operation tool isp 更新 update 燒錄",
    porting: "移植 導入 整合 porting integration custom_func.c",
    partition: "分區 flash size partition 32k 64k 128k",
    flash: "flash library IDE CS+ e2 studio 自訂 協定 從零 新建 boot app custom protocol library",
    examples: "sample example github 範例 工程 transfer boot app",
    wiring: "接線 腳位 pin assignment wiring jumper evb evm",
    experiments: "耗時 量測 報告 timing measurement report log",
    errors: "錯誤 warning error timeout nack 未確認 app_ready 0x61 internal_error"
  };
  function node(tag, value, className) {
    var element = document.createElement(tag);
    if (value !== undefined) { element.textContent = value; }
    if (className) { element.className = className; }
    return element;
  }
  function normal(value) {
    return String(value).normalize("NFKC").toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g, "");
  }
  function localRoute(value) {
    return typeof value === "string" && guidePath.test(value) &&
      /^\/[A-Za-z0-9_/-]+\.html(?:#[A-Za-z0-9_-]+)?$/.test(value) && value.indexOf("..") < 0;
  }
  function validCatalogue() {
    if (!catalogue || catalogue.schema !== 1 || !/^[a-f0-9]{64}$/.test(catalogue.revision) ||
        catalogue.revision !== document.body.getAttribute("data-guide-finder-version")) { return false; }
    if (!["models", "buses", "tasks", "profiles", "general", "topics", "serialReaders"].every(function (key) { return Array.isArray(catalogue[key]); })) { return false; }
    if (!catalogue.serialReaders.every(localRoute)) { return false; }
    return catalogue.profiles.length > 0 && catalogue.profiles.every(function (profile) {
      return catalogue.models.some(function (model) { return model.id === profile.model; }) &&
        Object.keys(profile.routes).every(function (key) { return localRoute(profile.routes[key]); }) &&
        Object.keys(profile.repositories).every(function (key) { return /^https:\/\/github\.com\/released\/[A-Za-z0-9_-]+$/.test(profile.repositories[key]); });
    }) && catalogue.general.every(function (item) { return localRoute(item.url); }) && catalogue.topics.every(function (item) {
      return localRoute(item.url) && catalogue.models.some(function (model) { return model.id === item.model; }) && Array.isArray(item.terms) && Array.isArray(item.buses);
    });
  }
  function taskName(id) {
    var task = catalogue.tasks.find(function (item) { return item.id === id; });
    return task ? task[english ? "en" : "zh"] : id;
  }
  function selectedProfile() {
    return catalogue.profiles.find(function (profile) { return profile.model === controls.model.value && profile.bus === controls.bus.value; });
  }
  function modelTask(task) {
    return task === "flash" || task === "partition";
  }
  function destination(path, profile, task) {
    var url = new URL(path, location.href);
    url.searchParams.set("lang", english ? "en" : "zh-Hant");
    if (profile) {
      url.searchParams.set("mcu", profile.model);
      if ((modelTask(task) || profile.modelOnly) && !controls.bus.value) { url.searchParams.delete("bus"); }
      else { url.searchParams.set("bus", profile.bus); }
      if (task) { url.searchParams.set("task", task); }
    }
    return url.pathname + url.search + url.hash;
  }
  function link(label, path, profile, task) {
    var anchor = node("a", label);
    anchor.href = path.indexOf("https://github.com/") === 0 ? path : destination(path, profile, task);
    return anchor;
  }
  function records(selection) {
    var query = selection.query.trim().slice(0, 120).split(/\s+/).map(normal).filter(Boolean);
    var chosen = catalogue.profiles.filter(function (profile) {
      return (!selection.model || profile.model === selection.model) && (!selection.bus || profile.bus === selection.bus);
    });
    if (!query.length && !selection.model && !selection.bus && !selection.task) { return []; }
    var rows = [];
    chosen.forEach(function (profile) {
      var tasks = selection.task ? [selection.task] : query.length ? catalogue.tasks.map(function (task) { return task.id; }) : ["examples"];
      tasks.forEach(function (task) {
        var search = normal(profile.label + " " + profile.part + " " + profile.busLabel + " " + taskName(task) + " " + aliases[task] + (task === "flash" ? " " + profile.flashLibrary : ""));
        if (query.every(function (word) { return search.indexOf(word) >= 0; })) {
          rows.push({name: profile.label + " · " + (modelTask(task) ? "" : profile.busLabel + " · ") + taskName(task), url: profile.routes[task], task: task, profile: profile});
        }
      });
    });
    if (query.length) {
      catalogue.topics.slice().reverse().forEach(function (topic) {
        if (selection.task && topic.task !== selection.task) { return; }
        if (selection.bus && topic.buses.length && topic.buses.indexOf(selection.bus) < 0) { return; }
        var profile = chosen.find(function (item) { return item.model === topic.model && (!topic.buses.length || topic.buses.indexOf(item.bus) >= 0); });
        if (!profile) { return; }
        var search = normal(profile.label + " " + topic.zh + " " + topic.en + " " + topic.terms.join(" "));
        if (!query.every(function (word) { return search.indexOf(word) >= 0; })) { return; }
        var context = Object.assign({}, profile, {modelOnly: true});
        rows.unshift({name: profile.label + " · " + topic[english ? "en" : "zh"], url: topic.url, task: topic.task, profile: context});
      });
    }
    if (!selection.model && !selection.bus) {
      catalogue.general.forEach(function (item) {
        if (selection.task && item.task !== selection.task) { return; }
        var search = normal(item.platform + " " + taskName(item.task) + " " + aliases[item.task]);
        if (query.every(function (word) { return search.indexOf(word) >= 0; })) {
          rows.unshift({name: item.platform + " · " + taskName(item.task), url: item.url, task: item.task});
        }
      });
      if (selection.task && !query.length && selection.task !== "examples" && selection.task !== "partition") {
        rows = rows.filter(function (item) { return !item.profile; });
      }
    }
    var family = /^\/slide_boot_loader_for_(RL78|RH850|RA6|U5L)\//.exec(location.pathname);
    if (family) {
      rows.sort(function (a, b) {
        function local(item) { return item.profile ? item.profile.platform === family[1] : item.name.indexOf(family[1] + " · ") === 0; }
        return Number(local(b)) - Number(local(a));
      });
    }
    var seen = new Set();
    return rows.filter(function (item) {
      var identity = item.profile ? (modelTask(item.task) ? item.profile.model : item.profile.key) : "";
      var key = item.url + identity;
      if (seen.has(key)) { return false; } seen.add(key); return true;
    });
  }
  function update(writeUrl) {
    var selection = {model: controls.model.value, bus: controls.bus.value, task: controls.task.value, query: controls.query.value};
    if (writeUrl) {
      var url = new URL(location.href);
      [["mcu", selection.model], ["bus", selection.bus], ["task", selection.task], ["q", selection.query]].forEach(function (pair) {
        if (pair[1]) { url.searchParams.set(pair[0], pair[1]); } else { url.searchParams.delete(pair[0]); }
      });
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      if (window.webGuideLanguage) { window.webGuideLanguage.ready(); }
    }
    results.replaceChildren();
    var rows = records(selection);
    var unsupported = selection.model && selection.bus && !selectedProfile();
    status.textContent = unsupported ? words.unsupported : rows.length ? rows.length + words.count + (rows.length > 12 ? (english ? ". " : "。 ") + words.limit : "") : (selection.query || selection.task || selection.model || selection.bus ? words.empty : words.start);
    rows.slice(0, 12).forEach(function (item) {
      var row = node("li"), title = link(item.name, item.url, item.profile, item.task);
      row.appendChild(title);
      if (item.profile && item.task === "examples") {
        var roles = node("div", undefined, "guide-finder-roles");
        Object.keys(item.profile.repositories).forEach(function (role) {
          var name = role === "transfer" ? "Transfer" : role === "boot" ? "Boot" : "App";
          roles.appendChild(link(item.profile.label + " " + item.profile.busLabel + " " + name + " " + words.source, item.profile.repositories[role]));
        });
        row.appendChild(roles);
      }
      results.appendChild(row);
    });
    if (writeUrl) { qualifyLinks(); }
  }
  function select(field, label, choices, first) {
    var box = node("label", label), input = node("select");
    input.id = "guide-finder-" + field; input.name = field;
    input.appendChild(new Option(first, ""));
    choices.forEach(function (item) { input.appendChild(new Option(item[1], item[0])); });
    box.htmlFor = input.id; box.appendChild(input); controls[field] = input; return box;
  }
  function qualifyLinks() {
    var current = selectedProfile();
    document.querySelectorAll("#content a[href], #sidebar a[href]").forEach(function (anchor) {
      if (panel.contains(anchor)) { return; }
      if (anchor.closest(".guide-reading-context,.guide-language-switch")) { return; }
      var url;
      if (!anchor.hasAttribute("data-guide-original-href")) { anchor.setAttribute("data-guide-original-href", anchor.href); }
      try { url = new URL(anchor.getAttribute("data-guide-original-href")); } catch (error) { return; }
      catalogue.profiles.some(function (profile) {
        var role = Object.keys(profile.repositories).find(function (name) { return url.href === profile.repositories[name]; });
        var target = new URL(profile.routes.examples, location.href);
        var configuration = (url.origin === location.origin || url.origin === "https://released.github.io") && url.pathname === target.pathname && url.hash === target.hash;
        if (!role && !configuration) { return false; }
        var action = role ? (role === "transfer" ? "Transfer" : role === "boot" ? "Boot" : "App") + " " + words.source : words.config;
        anchor.setAttribute("aria-label", profile.label + " " + profile.busLabel + " " + action); return true;
      });
      if (!guidePath.test(url.pathname) || /\/data\//.test(url.pathname) || !/(?:\.html|\/)$/.test(url.pathname) || (url.origin !== location.origin && url.origin !== "https://released.github.io")) { return; }
      var serialContext = current && ["uart", "i2c", "xmodem"].indexOf(current.bus) >= 0 && catalogue.serialReaders.indexOf(url.pathname) >= 0;
      var eligible = anchor.closest("#sidebar") || serialContext || catalogue.profiles.some(function (profile) { return Object.keys(profile.routes).some(function (task) { return new URL(profile.routes[task], location.href).pathname === url.pathname; }); });
      if (!eligible) { return; }
      var targetProfile = catalogue.profiles.slice().sort(function (a, b) { return b.key.length - a.key.length; }).find(function (profile) { return url.hash.indexOf(profile.key) >= 0; });
      var destinationFamily = /\/slide_boot_loader_for_(RL78|RH850|RA6|U5L)\//.exec(url.pathname);
      var currentPacket = current && new URL(current.routes.packets, location.href);
      var sharedPacket = currentPacket && currentPacket.pathname === url.pathname && currentPacket.hash === url.hash;
      var inferred = targetProfile || (current && (!destinationFamily || destinationFamily[1] === current.platform || sharedPacket) ? current : null);
      if (!inferred) {
        var family = /\/slide_boot_loader_for_(RL78|RH850|RA6|U5L)\//.exec(location.pathname);
        if (family && catalogue.models.filter(function (model) { return model.platform === family[1]; }).length === 1) {
          inferred = catalogue.profiles.find(function (profile) {
            var packet = new URL(profile.routes.packets, location.href);
            return profile.platform === family[1] && packet.pathname === url.pathname && packet.hash === url.hash;
          });
        }
      }
      if (inferred) {
        url.searchParams.set("mcu", inferred.model); url.searchParams.set("bus", inferred.bus);
        if (new URL(inferred.routes.packets, location.href).pathname === url.pathname) { url.searchParams.set("task", "packets"); }
      } else {
        var model = catalogue.models.find(function (item) { return item.id === controls.model.value; });
        if (model && !controls.bus.value && (!destinationFamily || destinationFamily[1] === model.platform)) {
          url.searchParams.set("mcu", model.id); url.searchParams.delete("bus");
        } else if (model && destinationFamily && destinationFamily[1] !== model.platform) {
          url.searchParams.delete("mcu"); url.searchParams.delete("bus");
        }
      }
      anchor.href = url.href;
    });
    var previous = content.querySelector(".guide-reading-context");
    if (previous) { previous.remove(); }
    if (!current) { return; }
    var shared = new URL(current.routes.packets, location.href).pathname === location.pathname && current.platform !== "RL78";
    var context = node("div", undefined, "guide-reading-context");
    context.appendChild(node("span", (shared ? words.shared : words.context) + ": " + current.label + " / " + current.busLabel));
    context.appendChild(link(words.back, current.routes.examples, current, "examples"));
    context.appendChild(link(words.pins, current.routes.wiring, current, "wiring"));
    panel.before(context);
  }
  function mount() {
    content = document.getElementById("content");
    if (!content || content.querySelector(".guide-finder")) { return; }
    var heading = content.querySelector("h1");
    if (!heading) { return; }
    if (!validCatalogue()) { heading.after(node("p", words.unavailable, "guide-finder-notice")); return; }
    panel = node("details", undefined, "guide-finder");
    panel.open = document.body.getAttribute("data-language-page") === "index.md";
    panel.appendChild(node("summary", words.title + " · " + words.model + " / " + words.bus + " / " + words.task));
    form = node("form"); form.setAttribute("aria-label", words.title);
    var fields = node("div", undefined, "guide-finder-fields");
    fields.appendChild(select("model", words.model, catalogue.models.map(function (model) { return [model.id, model.label]; }), words.allModel));
    fields.appendChild(select("bus", words.bus, catalogue.buses, words.allBus));
    fields.appendChild(select("task", words.task, catalogue.tasks.map(function (task) { return [task.id, task[english ? "en" : "zh"]]; }), words.allTask));
    var queryLabel = node("label", words.query), query = node("input");
    query.type = "search"; query.id = "guide-finder-query"; query.name = "query"; query.maxLength = 120; query.placeholder = words.example;
    queryLabel.htmlFor = query.id; queryLabel.appendChild(query); fields.appendChild(queryLabel); controls.query = query;
    var clear = node("button", words.clear); clear.type = "reset"; fields.appendChild(clear);
    form.appendChild(fields);
    status = node("p", "", "guide-finder-status"); status.setAttribute("role", "status");
    results = node("ul", undefined, "guide-finder-results");
    form.appendChild(status); form.appendChild(results); panel.appendChild(form); heading.after(panel);
    var params = new URL(location.href).searchParams, invalid = false;
    [["model", "mcu"], ["bus", "bus"], ["task", "task"]].forEach(function (pair) {
      var value = params.get(pair[1]) || "";
      if (Array.from(controls[pair[0]].options).some(function (option) { return option.value === value; })) { controls[pair[0]].value = value; }
      else { invalid = true; }
    });
    query.value = (params.get("q") || "").slice(0, 120);
    if (!controls.model.value && !controls.bus.value && !invalid) {
      var profile = catalogue.profiles.slice().sort(function (a, b) { return b.key.length - a.key.length; }).find(function (item) { return location.hash.indexOf(item.key) >= 0; });
      if (profile) { controls.model.value = profile.model; controls.bus.value = profile.bus; }
    }
    update(false); if (invalid) { status.textContent = words.invalid; }
    form.addEventListener("submit", function (event) { event.preventDefault(); update(true); });
    form.addEventListener("input", function () { update(true); });
    form.addEventListener("change", function () { update(true); });
    form.addEventListener("reset", function (event) { event.preventDefault(); Object.keys(controls).forEach(function (key) { controls[key].value = ""; }); update(true); });
    qualifyLinks();
  }
  window.addEventListener("guide:content-ready", mount);
}());
