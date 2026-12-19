(function () {
  "use strict";

  // Canonical runtime; deployed copies are checked by sync_web_runtime.mjs.
  window.webGuideRuntime = "2.0";

  var content = document.getElementById("content");
  var toc = document.getElementById("toc");
  var sidebarButton = document.getElementById("sidebar-toc-btn");
  var backToTop = document.getElementById("back-to-top");
  var markdownSource = document.body.getAttribute("data-markdown") || "index.md";
  var staticReader = document.body.hasAttribute("data-static-reader");
  var homeReader = document.body.hasAttribute("data-site-home");
  var headingLinks = new Map();
  var sectionFrame = 0;
  var activeHeading;
  var imageSizes = document.getElementById("guide-image-sizes");
  imageSizes = imageSizes ? JSON.parse(imageSizes.textContent) : {};
  var imagePreviews = document.getElementById("guide-image-previews");
  imagePreviews = imagePreviews ? JSON.parse(imagePreviews.textContent) : {};
  var navigationHash = location.hash;
  var language = window.webGuideLanguage;
  var requiresLanguage = document.body.hasAttribute("data-language-page");
  var localizedStaticReader = requiresLanguage && !!document.querySelector("script[data-localized-static]");
  var fallbackEnglish = requiresLanguage && !language && new URL(location.href).searchParams.get("lang") === "en";
  var fallbackWords = { "。原稿：": ". Source: ", "重新載入": "Reload", "知識庫總索引": "Knowledge base", "指南章節": "Guide chapters", "跳至正文": "Skip to content" };
  var text = language ? language.text : function (value) { return fallbackEnglish && fallbackWords[value] ? fallbackWords[value] : value; };
  var englishWords = { "水平捲動查看完整表格": "Scroll horizontally to view the complete table", "原尺寸流程圖": "Full-size diagram", "放大流程圖": "Enlarge diagram", "縮小流程圖": "Reduce diagram" };
  function uiText(value) { return language && language.language === "en" && englishWords[value] ? englishWords[value] : text(value); }

  function showError(message) {
    var notice = document.createElement("p");
    notice.className = "render-error";
    notice.appendChild(document.createTextNode(message + text("。原稿：")));
    var link = document.createElement("a");
    var errorSource = markdownSource;
    if (requiresLanguage && (!language || !language.contentHash) && new URL(location.href).searchParams.get("lang") === "en") {
      errorSource = document.body.getAttribute("data-language-page").split("/").pop().replace(/\.md$/, ".en.md");
    }
    link.href = errorSource;
    link.textContent = errorSource;
    notice.appendChild(link);
    var retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = text("重新載入");
    retry.addEventListener("click", function () { location.reload(); });
    notice.appendChild(retry);
    if (homeReader && !staticReader) {
      var fallback = document.createElement("a");
      fallback.href = "/README.html" + location.hash;
      fallback.className = "static-reader-link";
      fallback.textContent = "開啟靜態知識庫索引";
      notice.appendChild(fallback);
    }
    content.replaceChildren(notice);
    if (language) { language.ready(); }
  }

  function prepareNavigation() {
    var home = document.querySelector("#sidebar .knowledge-home") || document.createElement("a");
    home.href = "/";
    home.className = "knowledge-home";
    home.textContent = text("知識庫總索引");
    if (!home.isConnected) { document.getElementById("sidebar").prepend(home); }
    var guide = window.webGuideNavigation;
    if (guide) {
      var chapters = document.createElement("nav");
      chapters.className = "guide-chapters";
      chapters.setAttribute("aria-label", text("指南章節"));
      var currentPage = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
      var parent = guide[currentPage] && guide[currentPage].parent;
      Object.keys(guide).filter(function (page) { return !guide[page].parent; }).forEach(function (page) {
        var link = document.createElement("a");
        link.href = page + ".html";
        link.textContent = guide[page].title;
        if (new URL(link.href).pathname === location.pathname ||
            (page === "index" && location.pathname.endsWith("/"))) {
          link.setAttribute("aria-current", "page");
        } else if (page === parent) {
          link.setAttribute("aria-current", "location");
        }
        chapters.appendChild(link);
      });
      toc.before(chapters);
    }
    var siteNav = document.getElementById("site-nav");
    if (siteNav) {
      document.body.classList.add("has-site-header");
      var header = document.querySelector(".site-header");
      function sizeHeader() { document.body.style.setProperty("--header-height", header.offsetHeight + "px"); }
      sizeHeader();
      if (window.ResizeObserver) { new ResizeObserver(sizeHeader).observe(header); }
      var base = /\/(roles|layers|iso|services|bootloader|implementation|references)\/(?:index\.html)?$/.test(location.pathname) ? "../" : "./";
      [["概述", ""], ["角色", "roles/"], ["分層", "layers/"], ["ISO", "iso/"],
        ["Services", "services/"], ["Bootloader", "bootloader/"],
        ["實作與測試", "implementation/"], ["來源", "references/"]].forEach(function (page) {
        var link = document.createElement("a");
        link.href = base + page[1];
        link.textContent = page[0];
        if (new URL(link.href).pathname.replace(/index\.html$/, "") === location.pathname.replace(/index\.html$/, "")) { link.className = "active"; }
        siteNav.appendChild(link);
      });
      sizeHeader();
    }
  }

  function prepareImages() {
    var viewer = document.getElementById("image-viewer");
    if (!viewer) {
      viewer = document.createElement("dialog");
      viewer.id = "image-viewer";
      viewer.setAttribute("aria-label", text("圖片原尺寸檢視"));
      viewer.innerHTML = '<header><span id="image-caption"></span><a id="image-original" target="_blank" rel="noopener"></a><button id="image-close" type="button"></button></header><div class="image-canvas"><img id="image-full" alt=""></div>';
      viewer.querySelector("#image-original").textContent = text("開啟原圖");
      viewer.querySelector("#image-close").textContent = text("關閉 ×");
      document.body.appendChild(viewer);
    }
    var opener;
    document.getElementById("image-close").addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("close", function () { if (opener) { opener.focus(); } });
    content.querySelectorAll("img").forEach(function (img) {
      img.decoding = "async";
      // Static reader images can start loading before the deferred runtime runs.
      if ((staticReader || localizedStaticReader) && img.hasAttribute("srcset")) {
        var useOriginal = function () { img.removeAttribute("srcset"); img.removeAttribute("sizes"); };
        if (img.complete && !img.naturalWidth) { useOriginal(); }
        else { img.addEventListener("error", useOriginal, { once: true }); }
      }
      var link = img.closest("a");
      if (!link) {
        link = document.createElement("a");
        link.href = img.src;
        img.replaceWith(link);
        link.appendChild(img);
      }
      // Preserve links that lead to pages rather than the image itself.
      if (link.href !== img.src) { return; }
      link.classList.add("image-link");
      link.setAttribute("aria-label", text("放大圖片：") + img.alt);
      if (typeof viewer.showModal !== "function") { return; }
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
        event.preventDefault();
        opener = link;
        var full = document.getElementById("image-full");
        full.src = img.src;
        full.alt = img.alt;
        document.getElementById("image-caption").textContent = img.alt;
        document.getElementById("image-original").href = img.src;
        viewer.showModal();
      });
    });
  }

  function slugify(text, index) {
    var slug = text.trim().toLowerCase()
      .replace(/[`~!@#$%^&*()+=\[\]{}\\|;:'",.<>/?，。；：「」『』（）]/g, "")
      .replace(/\s+/g, "-");
    return slug || "section-" + index;
  }

  function verifyLocalizedContent(markdown) {
    if (!language) { return Promise.resolve(markdown); }
    if (!/^[a-f0-9]{64}$/.test(language.contentHash || "")) {
      return Promise.reject(new Error(text("指南內容與語言資料版本不一致，請重新載入")));
    }
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error(text("無法核對指南內容版本")));
    }
    var normalized = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
      .replace(/<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->[^]*?<!-- GUIDE_LANGUAGE_LINKS_END -->\s*/g, "");
    return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized)).then(function (bytes) {
      var actual = Array.from(new Uint8Array(bytes)).map(function (value) {
        return value.toString(16).padStart(2, "0");
      }).join("");
      if (actual !== language.contentHash) {
        throw new Error(text("指南內容與語言資料版本不一致，請重新載入"));
      }
      return markdown;
    });
  }

  function prepareHeadings() {
    var used = Object.create(null);
    // Allocate existing heading IDs first, so new deep links cannot rename them.
    var headings = Array.from(content.querySelectorAll("h1, h2, h3"))
      .concat(Array.from(content.querySelectorAll("h4")));
    headings.forEach(function (heading, index) {
      var previous = heading.previousElementSibling;
      var manualAnchor = previous && previous.tagName === "A" && previous.id ? previous : null;
      var anchorContainer = null;
      if (!manualAnchor && previous && previous.tagName === "P" && !previous.textContent.trim() && previous.children.length === 1) {
        manualAnchor = previous.firstElementChild.tagName === "A" && previous.firstElementChild.id ? previous.firstElementChild : null;
        anchorContainer = manualAnchor ? previous : null;
      }
      var originalText = heading.textContent;
      if (language && language.headings && language.headings[index] !== undefined) {
        var original = document.createElement("span");
        original.innerHTML = window.marked.parseInline(language.headings[index]);
        originalText = original.textContent;
      }
      var preferred = manualAnchor ? manualAnchor.id : slugify(originalText, index);
      if (manualAnchor) { manualAnchor.removeAttribute("id"); }
      if (anchorContainer) { anchorContainer.remove(); }
      var id = preferred;
      var suffix = 2;
      while (used[id] || document.getElementById(id)) {
        id = preferred + "-" + suffix++;
      }
      used[id] = true;
      if (!heading.id) { heading.id = id; }
    });
  }

  function buildToc() {
    var fragment = document.createDocumentFragment();
    var pageTitle = content.querySelector("h1");
    var group = null;
    var groupHeading = null;
    headingLinks.clear();
    content.querySelectorAll("h1, h2, h3, h4").forEach(function (heading) {
      if (heading === pageTitle) { return; }
      var link = document.createElement("a");
      link.href = "#" + heading.id;
      link.textContent = heading.textContent;
      link.className = "toc-" + heading.tagName.toLowerCase();
      headingLinks.set(heading, link);
      if (heading.tagName === "H4") {
        if (!group) {
          group = document.createElement("details");
          var summary = document.createElement("summary");
          summary.textContent = text("段落");
          group.appendChild(summary);
          if (groupHeading) {
            // Keep the section link independent from the native disclosure toggle.
            groupHeading.parentNode.replaceChild(group, groupHeading);
            summary.textContent = "";
            summary.appendChild(groupHeading);
          } else { fragment.appendChild(group); }
        }
        group.appendChild(link);
      } else {
        group = null;
        groupHeading = link;
        fragment.appendChild(link);
      }
    });
    toc.replaceChildren(fragment);
  }

  function namespaceSvgIds(container, index) {
    var svg = container.querySelector("svg");
    if (!svg) { return; }
    var prefix = "canUds" + index + "-";
    var mapping = Array.from(svg.querySelectorAll("[id]")).map(function (element) {
      return { element: element, oldId: element.id, newId: prefix + element.id };
    }).sort(function (left, right) { return right.oldId.length - left.oldId.length; });

    mapping.forEach(function (item) { item.element.id = item.newId; });
    Array.from(svg.querySelectorAll("*")).concat([svg]).forEach(function (element) {
      Array.from(element.attributes).forEach(function (attribute) {
        var value = attribute.value;
        if (attribute.name === "aria-labelledby" || attribute.name === "aria-describedby") {
          value = value.split(/\s+/).map(function (id) {
            var match = mapping.find(function (item) { return item.oldId === id; });
            return match ? match.newId : id;
          }).join(" ");
        }
        mapping.forEach(function (item) {
          var escaped = item.oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          value = value.replace(new RegExp("#" + escaped + "(?=[^A-Za-z0-9_.:-]|$)", "g"), "#" + item.newId);
        });
        if (value !== attribute.value) { element.setAttribute(attribute.name, value); }
      });
    });
    svg.querySelectorAll("style").forEach(function (style) {
      var css = style.textContent;
      mapping.forEach(function (item) {
        var escaped = item.oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        css = css.replace(new RegExp("#" + escaped + "(?=[^A-Za-z0-9_.:-]|$)", "g"), "#" + item.newId);
      });
      style.textContent = css;
    });
  }

  // The authoring entry reads the same pinned renderer and configuration.
  var mermaidConfig = {"startOnLoad":false,"theme":"neutral","securityLevel":"strict","flowchart":{"htmlLabels":true,"curve":"basis"}};
  function getMermaid() {
    if (window.mermaid) { return Promise.resolve(window.mermaid); }
    var script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js";
    script.integrity = "sha384-rbtjAdnIQE/aQJGEgXrVUlMibdfTSa4PQju4HDhN3sR2PmaKFzhEafuePsl9H/9I";
    script.crossOrigin = "anonymous";
    script.async = true;
    script.dataset.guideDiagrams = "true";
    return new Promise(function (resolve, reject) {
      function finish(error) {
        clearTimeout(timer);
        script.removeEventListener("load", loaded);
        script.removeEventListener("error", failed);
        if (error) { script.remove(); reject(error); } else { resolve(window.mermaid); }
      }
      function loaded() { finish(window.mermaid ? null : new Error(text("流程圖元件未載入"))); }
      function failed() { finish(new Error(text("流程圖元件載入失敗"))); }
      var timer = setTimeout(function () { finish(new Error(text("流程圖元件載入逾時"))); }, 15000);
      script.addEventListener("load", loaded);
      script.addEventListener("error", failed);
      document.head.appendChild(script);
    });
  }

  function prepareDiagramZoom(diagram) {
    var svg = diagram.querySelector("svg");
    if (!svg || !svg.viewBox || !svg.viewBox.baseVal.width) { return; }
    var naturalWidth = Math.ceil(svg.viewBox.baseVal.width);
    var naturalHeight = Math.ceil(svg.viewBox.baseVal.height);
    if (!naturalHeight) { return; }
    var button = document.createElement("button");
    button.type = "button";
    button.className = "diagram-zoom";
    button.textContent = uiText("放大流程圖");
    button.setAttribute("aria-pressed", "false");
    diagram.style.setProperty("--diagram-width", naturalWidth + "px");
    diagram.style.setProperty("--diagram-height", naturalHeight + "px");
    button.addEventListener("click", function () {
      var zoomed = diagram.classList.toggle("diagram-expanded");
      button.setAttribute("aria-pressed", String(zoomed));
      button.textContent = uiText(zoomed ? "縮小流程圖" : "放大流程圖");
      if (!zoomed) { diagram.scrollLeft = 0; }
    });
    diagram.before(button);
    diagram.tabIndex = 0;
    diagram.setAttribute("aria-label", uiText("原尺寸流程圖"));
  }

  function prepareMermaid() {
    var authored = new Map();
    content.querySelectorAll("pre > code.language-mermaid").forEach(function (code) {
      var pre = code.parentElement;
      var template = pre.nextElementSibling;
      var diagram = document.createElement("div");
      diagram.className = "mermaid";
      diagram.textContent = code.textContent;
      if (template && template.matches("template[data-guide-mermaid]")) {
        var svg = template.content.querySelector("svg");
        if (svg && template.content.children.length === 1 && !svg.querySelector("script,base,meta[http-equiv]") && svg.hasAttribute("viewBox")) {
          authored.set(diagram, svg.cloneNode(true));
        }
        template.remove();
      }
      pre.replaceWith(diagram);
    });
    var diagrams = Array.from(content.querySelectorAll(".mermaid"));
    if (!diagrams.length) { return Promise.resolve(); }
    var pending = [];
    diagrams.forEach(function (diagram, index) {
      var svg = authored.get(diagram);
      if (svg) {
        var source = diagram.textContent;
        try {
          diagram.replaceChildren(svg);
          namespaceSvgIds(diagram, index);
          prepareDiagramZoom(diagram);
          return;
        } catch (error) {
          // Preserve the original definition for the existing live renderer.
          diagram.textContent = source;
        }
      }
      pending.push({ diagram: diagram, index: index });
    });
    if (!pending.length) { return Promise.resolve(); }
    return getMermaid().then(function (mermaid) {
      mermaid.initialize(mermaidConfig);
      return pending.reduce(function (chain, item) {
        var diagram = item.diagram, index = item.index;
        return chain.then(function () {
          return mermaid.render("canUdsDiagram" + index, diagram.textContent).then(function (result) {
            diagram.innerHTML = result.svg;
            namespaceSvgIds(diagram, index);
            if (result.bindFunctions) { result.bindFunctions(diagram); }
            prepareDiagramZoom(diagram);
          });
        }).catch(function (error) {
          console.error("Mermaid render failed", error);
          diagram.classList.add("render-warning");
          diagram.setAttribute("aria-label", text("流程圖未完成繪製，保留原始描述"));
        });
      }, Promise.resolve());
    }).catch(function (error) {
      pending.forEach(function (item) {
        var diagram = item.diagram;
        diagram.classList.add("render-warning");
        var notice = document.createElement("p");
        notice.textContent = error.message + text("，以下保留原始描述。");
        diagram.prepend(notice);
      });
    });
  }

  function observeSections() {
    if (sectionFrame) { return; }
    sectionFrame = requestAnimationFrame(function () {
      sectionFrame = 0;
      var headings = Array.from(headingLinks.keys());
      var selected = headings[0];
      var readingLine = innerHeight * .2;
      headings.some(function (heading) {
        if (heading.getBoundingClientRect().top > readingLine) { return true; }
        selected = heading;
        return false;
      });
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
        selected = headings[headings.length - 1];
      }
      if (activeHeading === selected) { return; }
      activeHeading = selected;
      if (language && selected) { language.updateSection(selected.id); }
      headingLinks.forEach(function (link, heading) {
        var active = heading === selected;
        link.classList.toggle("active", active);
        if (active) { link.setAttribute("aria-current", "location"); }
        else { link.removeAttribute("aria-current"); }
      });
      toc.querySelectorAll("details").forEach(function (group) {
        group.classList.toggle("contains-active", !!group.querySelector("a.active"));
      });
    });
  }

  function scrollToInitialHash() {
    if (!window.location.hash) { return; }
    var id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); }
    catch (error) { id = window.location.hash.slice(1); }
    var target = document.getElementById(id);
    if (target) {
      var link = headingLinks.get(target);
      if (link && link.parentElement.tagName === "DETAILS") { link.parentElement.open = true; }
      var previousBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      target.scrollIntoView({ block: "start" });
      window.requestAnimationFrame(function () {
        document.documentElement.style.scrollBehavior = previousBehavior;
      });
    }
  }

  function toggleSidebar(force, moveFocus) {
    var open = typeof force === "boolean" ? force : !document.body.hasAttribute("html-show-sidebar-toc");
    document.body.toggleAttribute("html-show-sidebar-toc", open);
    document.body.setAttribute("data-sidebar-ready", "");
    sidebarButton.setAttribute("aria-expanded", String(open));
    if (open && moveFocus && window.innerWidth <= 760) {
      var first = document.getElementById("sidebar").querySelector("a[href], summary, button");
      if (first) { first.focus(); }
    }
  }

  sidebarButton.addEventListener("click", function (event) { toggleSidebar(undefined, event.detail === 0); });
  sidebarButton.textContent = "≡";
  sidebarButton.setAttribute("aria-controls", "sidebar");
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !event.defaultPrevented && window.innerWidth <= 760 &&
        document.body.hasAttribute("html-show-sidebar-toc") && !event.target.closest("dialog")) {
      toggleSidebar(false);
      sidebarButton.focus();
    }
  });
  document.addEventListener("click", function (event) {
    var link = event.target.closest("#sidebar a");
    if (link && window.innerWidth <= 760 && !event.defaultPrevented && event.button === 0 &&
        !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !link.target) {
      toggleSidebar(false);
      var destination = new URL(link.href);
      if (destination.pathname === location.pathname && destination.hash) {
        var target;
        try { target = document.getElementById(decodeURIComponent(destination.hash.slice(1))); } catch (error) { return; }
        if (target) {
          target.setAttribute("tabindex", "-1");
          target.addEventListener("blur", function () { target.removeAttribute("tabindex"); }, { once: true });
          target.focus({ preventScroll: true });
        }
      }
    }
    if (window.innerWidth <= 760 && document.body.hasAttribute("html-show-sidebar-toc") &&
        !document.getElementById("sidebar").contains(event.target) && event.target !== sidebarButton) {
      toggleSidebar(false);
    }
  });
  function updateBackToTop() {
    var visible = window.scrollY > 700;
    backToTop.classList.toggle("visible", visible);
    backToTop.tabIndex = visible ? 0 : -1;
    backToTop.setAttribute("aria-hidden", String(!visible));
  }
  updateBackToTop();
  window.addEventListener("scroll", function () {
    updateBackToTop();
    observeSections();
  }, { passive: true });
  var desktopSidebar = window.matchMedia("(min-width: 761px)");
  function syncSidebar(event) { toggleSidebar(event.matches); }
  syncSidebar(desktopSidebar);
  if (desktopSidebar.addEventListener) { desktopSidebar.addEventListener("change", syncSidebar); }
  else { desktopSidebar.addListener(syncSidebar); }
  prepareNavigation();
  var skipLink = document.querySelector(".skip-link");
  if (!skipLink) {
    skipLink = document.createElement("a");
    skipLink.className = "skip-link";
    skipLink.href = "#content";
    document.body.prepend(skipLink);
  }
  if (skipLink) {
    content.tabIndex = -1;
    skipLink.textContent = text("跳至正文");
    skipLink.addEventListener("click", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
      event.preventDefault();
      content.focus({ preventScroll: true });
      content.scrollIntoView({ block: "start" });
    });
  }
  if (language) { language.ready(); }
  window.addEventListener("resize", observeSections);
  window.addEventListener("hashchange", function () { navigationHash = location.hash; });
  document.addEventListener("pointerdown", function () { navigationHash = null; });
  document.addEventListener("keydown", function () { navigationHash = null; });
  document.addEventListener("wheel", function () { navigationHash = null; }, { passive: true });

  if (requiresLanguage && !language) {
    document.documentElement.lang = fallbackEnglish ? "en" : "zh-Hant";
    showError(fallbackEnglish ? "The language component could not be loaded. Reload the page" : "語言元件載入失敗，請重新載入");
    return;
  }

  function prepareTables() {
    var tables = Array.from(content.querySelectorAll("table"));
    if (homeReader && tables.length) { tables[0].classList.add("home-topic-table"); }
    tables.forEach(function (table) {
      if (table.classList.contains("home-topic-table")) { return; }
      var hint = document.createElement("p");
      hint.className = "table-scroll-hint";
      hint.textContent = uiText("水平捲動查看完整表格");
      hint.hidden = true;
      table.before(hint);
      var originalTabIndex = table.getAttribute("tabindex");
      var originalLabel = table.getAttribute("aria-label");
      function update() {
        var scrollable = table.scrollWidth > table.clientWidth + 2;
        hint.hidden = !scrollable;
        if (scrollable) {
          if (originalTabIndex === null) { table.tabIndex = 0; }
          if (originalLabel === null) { table.setAttribute("aria-label", uiText("水平捲動查看完整表格")); }
        } else {
          if (originalTabIndex === null) { table.removeAttribute("tabindex"); }
          if (originalLabel === null) { table.removeAttribute("aria-label"); }
        }
      }
      update();
      if (window.ResizeObserver) { new ResizeObserver(update).observe(table); }
    });
  }

  function prepareSearch() {
    if (!homeReader) { return; }
    // A static home reserves the actual search controls before its first paint.
    var form = content.querySelector("form.site-search[data-static-search]");
    var input, status, results, more;
    if (form) {
      input = form.querySelector("#site-search-query");
      status = form.querySelector(".site-search-status");
      results = form.querySelector(".site-search-results");
      more = form.querySelector(".site-search-more");
    } else {
      form = document.createElement("form");
      form.className = "site-search";
      form.setAttribute("role", "search");
      var label = document.createElement("label");
      label.htmlFor = "site-search-query";
      label.textContent = "全站主題與章節查找";
      input = document.createElement("input");
      input.id = label.htmlFor;
      input.type = "search";
      input.maxLength = 120;
      input.placeholder = "例如：RL78 UART、SMBus、PWM";
      status = document.createElement("p");
      status.className = "site-search-status";
      status.setAttribute("role", "status");
      results = document.createElement("ul");
      results.className = "site-search-results";
      more = document.createElement("button");
      more.type = "button";
      more.textContent = "顯示更多結果";
      more.className = "site-search-more";
      more.hidden = true;
      form.append(label, input, status, results, more);
      content.querySelector("h1").after(form);
    }
    var catalogue;
    var request;
    var generation = 0;
    var matches = [];
    var shown = 0;
    function appendResults() {
      matches.slice(shown, shown + 20).forEach(function (item) {
        var url = new URL(item.path, location.origin);
        if (url.origin !== location.origin) { return; }
        var li = document.createElement("li");
        var link = document.createElement("a");
        link.href = url.href; link.textContent = item.title;
        li.appendChild(link); results.appendChild(li);
      });
      shown = Math.min(shown + 20, matches.length);
      more.hidden = shown >= matches.length;
      status.textContent = matches.length ? "共 " + matches.length + " 頁" + (shown < matches.length ? "，已顯示 " + shown + " 頁" : "") : "沒有符合的頁面";
    }
    more.addEventListener("click", appendResults);
    function search() {
      var token = ++generation;
      var terms = input.value.normalize("NFKC").trim().toLowerCase().split(/\s+/).filter(Boolean);
      results.replaceChildren();
      matches = []; shown = 0; more.hidden = true;
      if (!terms.length) { status.textContent = ""; return; }
      status.textContent = "查找中…";
      if (!request) {
        request = fetch("/assets/site-search.json", { cache: "no-cache", signal: AbortSignal.timeout(10000) })
          .then(function (response) { if (!response.ok) { throw new Error("HTTP " + response.status); } return response.json(); })
          .then(function (data) { if (!Array.isArray(data.pages)) { throw new Error("Search index"); } catalogue = data.pages; });
      }
      request.then(function () {
        if (token !== generation) { return; }
        matches = catalogue.filter(function (item) {
          var haystack = (item.title + " " + item.terms + " " + item.path).normalize("NFKC").toLowerCase();
          return terms.every(function (term) { return haystack.includes(term); });
        });
        function score(item) {
          var title = item.title.normalize("NFKC").toLowerCase();
          return terms.filter(function (term) { return title.includes(term); }).length;
        }
        matches.sort(function (a, b) { return score(b) - score(a); });
        appendResults();
      }).catch(function () {
        request = null;
        if (token === generation) { status.textContent = "查找索引無法載入，仍可使用下方主題連結。"; }
      });
    }
    var composing = false;
    input.addEventListener("compositionstart", function () { composing = true; });
    input.addEventListener("input", function (event) { if (!composing && !event.isComposing) { search(); } });
    input.addEventListener("compositionend", function () { composing = false; search(); });
    form.addEventListener("submit", function (event) { event.preventDefault(); if (!composing) { search(); } });
    input.disabled = false;
  }

  function finishContent() {
    if (!staticReader && !localizedStaticReader) { prepareHeadings(); }
    backToTop.href = "#" + content.querySelector("h1").id;
    buildToc();
    prepareImages();
    prepareTables();
    prepareSearch();
    observeSections();
    scrollToInitialHash();
    window.dispatchEvent(new Event("guide:content-ready"));
    return prepareMermaid().then(function () {
      observeSections();
      if (navigationHash === location.hash) { scrollToInitialHash(); }
      window.dispatchEvent(new Event("guide:ready"));
    });
  }

  if (staticReader) { finishContent(); return; }
  if (localizedStaticReader) {
    // The selected HTML body is pre-rendered from the canonical language source.
    // Check the existing source binding independently of the generated body hash.
    var site = location.pathname.split("/")[1];
    var key = document.body.getAttribute("data-language-page");
    var staticCatalog = window.webGuideStaticCatalog;
    var entry = staticCatalog && staticCatalog.schema === 1 && staticCatalog.pages && staticCatalog.pages[site + "/" + key];
    var locale = language && language.language;
    var chosen = entry && entry.languages && entry.languages[locale];
    var expectedSource = site + "/" + (locale === "en" ? key.replace(/\.md$/, ".en.md") : key);
    var expectedBody = "assets/guide-static/" + site + "/" + key.replace(/\.md$/, "") + "." + locale + ".html";
    var mismatch = text("指南內容與語言資料版本不一致，請重新載入");
    if (!language || !chosen || chosen.source !== expectedSource || chosen.body !== expectedBody ||
        !/^[a-f0-9]{64}$/.test(language.contentHash || "") || chosen.source_sha256 !== language.contentHash ||
        !/^[a-f0-9]{64}$/.test(chosen.body_sha256 || "")) {
      showError(mismatch); return;
    }
    if (!window.crypto || !window.crypto.subtle) { showError(text("無法核對指南內容版本")); return; }
    var staticController = new AbortController();
    var staticTimeout = setTimeout(function () { staticController.abort(); }, 15000);
    fetch("/" + expectedBody + "?v=" + chosen.body_sha256.slice(0, 16), { cache: "default", signal: staticController.signal })
      .then(function (response) { if (!response.ok) { throw new Error("HTTP " + response.status); } return response.text(); })
      .then(function (html) {
        var normalized = html.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
        return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized)).then(function (bytes) {
          var actual = Array.from(new Uint8Array(bytes), function (value) { return value.toString(16).padStart(2, "0"); }).join("");
          if (actual !== chosen.body_sha256) { throw new Error(mismatch); }
          var template = document.createElement("template");
          template.innerHTML = normalized;
          if (!template.content.querySelector("h1[id]") || template.content.querySelector("script,base,meta[http-equiv]")) { throw new Error(mismatch); }
          content.replaceChildren(template.content);
          clearTimeout(staticTimeout);
          return finishContent();
        });
      })
      .catch(function (error) {
        clearTimeout(staticTimeout);
        showError(text("無法載入知識庫") + (locale === "en" ? " (" : "（") + error.message + (locale === "en" ? ")" : "）"));
      });
    return;
  }
  if (!window.marked) {
    showError(text("Markdown renderer 載入失敗"));
    return;
  }

  var controller = new AbortController();
  var fetchTimer = setTimeout(function () { controller.abort(); }, 15000);
  fetch(markdownSource, { cache: "no-cache", signal: controller.signal })
    .then(function (response) {
      if (!response.ok) { throw new Error("HTTP " + response.status); }
      return response.text();
    })
    .then(verifyLocalizedContent)
    .then(function (markdown) {
      // Set loading hints before DOM insertion, so offscreen images stay deferred.
      var template = document.createElement("template");
      template.innerHTML = window.marked.parse(markdown, { gfm: true });
      template.content.querySelectorAll("img").forEach(function (img, index) {
        var size = imageSizes[img.getAttribute("src")];
        if (size) { img.width = size[0]; img.height = size[1]; }
        var preview = imagePreviews[img.getAttribute("src")];
        if (size && preview && !img.hasAttribute("srcset")) {
          img.srcset = preview[0] + " " + preview[1] + "w, " + img.getAttribute("src") + " " + size[0] + "w";
          img.sizes = "(max-width: 760px) calc(100vw - 42px), (max-width: 1274px) calc(100vw - 364px), 960px";
          img.addEventListener("error", function () { img.removeAttribute("srcset"); img.removeAttribute("sizes"); }, { once: true });
        }
        img.loading = index === 0 ? "eager" : "lazy";
        img.decoding = "async";
      });
      content.replaceChildren(template.content);
      clearTimeout(fetchTimer);
      return finishContent();
    })
    .catch(function (error) {
      clearTimeout(fetchTimer);
      var english = language && language.language === "en";
      showError(text("無法載入知識庫") + (english ? " (" : "（") + error.message + (english ? ")" : "）"));
    });
}());
