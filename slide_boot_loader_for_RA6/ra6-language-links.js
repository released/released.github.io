(function () {
  "use strict";
  function links() {
    var lang = window.webGuideLanguage && window.webGuideLanguage.language;
    if (!lang) { return; }
    document.querySelectorAll('#content a[href],#sidebar a[href]').forEach(function (link) {
      if (link.closest('.guide-language-switch')) { return; }
      var url = new URL(link.href, location.href);
      if (url.origin === location.origin && url.pathname.startsWith('/slide_boot_loader_for_RA6/') &&
          /(?:\/|\.html)$/.test(url.pathname)) {
        url.searchParams.set('lang', lang); link.href = url.href;
      }
    });
  }
  window.addEventListener('guide:content-ready', links);
  window.addEventListener('guide:ready', links);
}());
