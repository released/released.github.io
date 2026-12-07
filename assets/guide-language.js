(function () {
  "use strict";
  var config = window.webGuideLocales;
  var key = document.body.getAttribute("data-language-page");
  var page = config && config.pages && config.pages[key];
  var requested = new URL(location.href).searchParams.get("lang");
  var language = requested === "en" ? "en" : "zh-Hant";
  var english = language === "en";
  var words = {
    "知識庫總索引": "Knowledge base",
    "指南章節": "Guide chapters",
    "跳至正文": "Skip to content",
    "頁面目錄": "On this page",
    "開啟或關閉目錄": "Toggle contents",
    "回到頁首": "Back to top",
    "圖片原尺寸檢視": "Full-size image",
    "開啟原圖": "Open original image",
    "關閉 ×": "Close ×",
    "放大圖片：": "Enlarge image: ",
    "段落": "Sections",
    "重新載入": "Reload",
    "。原稿：": ". Source: ",
    "Markdown renderer 載入失敗": "The Markdown renderer could not be loaded",
    "無法載入知識庫": "The guide could not be loaded",
    "指南內容與語言資料版本不一致，請重新載入": "Guide content and language metadata have different versions. Reload the page",
    "無法核對指南內容版本": "The guide content version could not be checked",
    "流程圖元件未載入": "The diagram component is unavailable",
    "流程圖元件載入失敗": "The diagram component could not be loaded",
    "流程圖元件載入逾時": "The diagram component timed out",
    "流程圖未完成繪製，保留原始描述": "The diagram could not be rendered; its source is retained",
    "，以下保留原始描述。": "; the source is retained below."
  };
  function text(value) { return english && words[value] ? words[value] : value; }
  document.documentElement.lang = language;
  if (!page) {
    window.webGuideLanguage = {
      language: language, text: text, contentHash: null,
      ready: function () {}, updateSection: function () {}
    };
    return;
  }
  if (english) {
    var skip = document.querySelector(".skip-link");
    if (skip) { skip.textContent = text("跳至正文"); }
    document.body.setAttribute("data-markdown", page.english);
    document.title = page.title;
    var description = document.querySelector('meta[name="description"]');
    if (description) { description.content = page.description || page.title; }
    var brand = document.querySelector(".sidebar-brand strong");
    if (brand) { brand.textContent = page.brand || config.title; }
    document.querySelectorAll("[aria-label]").forEach(function (node) {
      node.setAttribute("aria-label", text(node.getAttribute("aria-label")));
    });
    Object.keys(window.webGuideNavigation || {}).forEach(function (name) {
      if (config.navigation[name]) { window.webGuideNavigation[name].title = config.navigation[name]; }
    });
  }
  var bar;
  var activeSection = location.hash.slice(1);
  var readingMoved = false;
  window.addEventListener("wheel", function () { readingMoved = true; }, {passive:true});
  window.addEventListener("touchmove", function () { readingMoved = true; }, {passive:true});
  window.addEventListener("keydown", function (event) {
    if (["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "].indexOf(event.key) >= 0) { readingMoved = true; }
  });
  window.addEventListener("pointerdown", function (event) {
    if (event.target === document.documentElement) { readingMoved = true; }
  });
  function updateSwitch(section) {
    if (section && window.scrollY > 80 && (readingMoved || !location.hash)) { activeSection = section; }
    if (!bar) { return; }
    bar.querySelectorAll("a").forEach(function (link) {
      var destination = new URL(location.href);
      destination.searchParams.set("lang", link.lang);
      destination.hash = activeSection;
      link.href = destination.href;
    });
  }
  function localizeLinks() {
    if (!english && requested !== "zh-Hant") { return; }
    document.querySelectorAll("#content a[href], #sidebar a[href]").forEach(function (link) {
      if (link.closest(".guide-language-switch")) { return; }
      var raw = link.getAttribute("href");
      if (!raw || raw[0] === "#" || link.hasAttribute("download")) { return; }
      var destination;
      try { destination = new URL(raw, location.href); } catch (error) { return; }
      if ((config.reportPages || []).indexOf(destination.pathname) >= 0) {
        if (destination.origin === location.origin || destination.origin === "https://released.github.io") {
          if (english) { destination.pathname = destination.pathname.replace(/\.html$/, ".en.html"); }
          destination.searchParams.set("lang", language);
          link.href = destination.href;
        }
        return;
      }
      if ((destination.origin !== location.origin && destination.origin !== "https://released.github.io") ||
          !(config.guideRoots || ['/slide_boot_loader_for_RL78/','/slide_boot_loader_for_RH850/','/slide_boot_loader_for_RA6/','/slide_simple_renesas_isp_tool/']).some(function (root) { return destination.pathname.indexOf(root) === 0; }) ||
          /\/data\//.test(destination.pathname) ||
          !/(?:\/|\.html)$/.test(destination.pathname)) { return; }
      destination.searchParams.set("lang", language);
      link.href = destination.href;
    });
  }
  function ready() {
    var content = document.getElementById("content");
    if (!content) { return; }
    if (!bar || !bar.isConnected) {
      bar = document.createElement("nav");
      bar.className = "guide-language-switch";
      bar.setAttribute("aria-label", english ? "Page language" : "頁面語言");
      [["zh-Hant", "繁體中文"], ["en", "English"]].forEach(function (choice, index) {
        if (index) { bar.appendChild(document.createTextNode(" | ")); }
        var link = document.createElement("a");
        link.lang = choice[0];
        link.hreflang = choice[0];
        link.textContent = choice[1];
        if (choice[0] === language) { link.setAttribute("aria-current", "true"); }
        bar.appendChild(link);
      });
      content.prepend(bar);
    }
    localizeLinks();
    updateSwitch();
  }
  window.webGuideLanguage = {
    language: language,
    text: text,
    headings: english ? page.headings : null,
    contentHash: english ? page.english_sha256 : page.source_sha256,
    updateSection: updateSwitch,
    ready: ready
  };
  window.addEventListener("hashchange", function () {
    activeSection = location.hash.slice(1);
    readingMoved = false;
    updateSwitch();
  });
  window.addEventListener("guide:content-ready", ready);
  window.addEventListener("guide:ready", ready);
}());
