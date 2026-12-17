/* LUNO — shared warm dark theme + edge-aligned header controls */
(function () {
  "use strict";
  var root = document.documentElement;
  var STORE_KEY = "luno-site-theme";
  var LEGACY_KEYS = ["madar-theme-mode-choice", "madar-theme", "theme", "answer-sheet-theme"];
  var STYLE_ID = "luno-global-theme-styles";

  function readMode() {
    try {
      var saved = localStorage.getItem(STORE_KEY);
      if (saved === "dark" || saved === "light") return saved;
      for (var i = 0; i < LEGACY_KEYS.length; i++) {
        saved = localStorage.getItem(LEGACY_KEYS[i]);
        if (saved === "dark" || saved === "light") return saved;
      }
    } catch (e) {}
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function updateButtons(mode) {
    var dark = mode === "dark";
    document.querySelectorAll("[data-luno-theme-toggle]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(dark));
      button.setAttribute("aria-label", dark ? "فعال‌سازی حالت روشن" : "فعال‌سازی حالت تیره");
      button.title = dark ? "حالت روشن" : "حالت تیره";
      var label = button.querySelector(".luno-theme-label");
      if (label) label.textContent = dark ? "حالت روشن" : "حالت تیره";
      var moon = button.querySelector(".luno-theme-moon, .ic-moon");
      var sun = button.querySelector(".luno-theme-sun, .ic-sun");
      if (moon) moon.style.display = dark ? "none" : "block";
      if (sun) sun.style.display = dark ? "block" : "none";
    });
  }

  function applyMode(mode, persist) {
    var dark = mode === "dark";
    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.classList.toggle("dark", dark);
    root.classList.toggle("dark-mode", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    if (document.body) {
      document.body.classList.toggle("dark", dark);
      document.body.classList.toggle("dark-mode", dark);
      document.body.classList.toggle("is-dark", dark);
    }
    if (persist !== false) {
      try {
        localStorage.setItem(STORE_KEY, mode);
        LEGACY_KEYS.forEach(function (key) { localStorage.setItem(key, mode); });
      } catch (e) {}
    }
    if (window.MadarTheme && typeof window.MadarTheme.setMode === "function") {
      window.MadarTheme.setMode(mode);
    }
    updateButtons(mode);
  }

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .luno-site-theme-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:38px;min-height:36px;padding:7px 10px;border:1px solid rgba(130,105,85,.22);border-radius:11px;background:rgba(255,255,255,.72);color:inherit;font-family:inherit;font-size:12px;font-weight:700;line-height:1.3;cursor:pointer;transition:background .2s,border-color .2s,transform .2s;flex:none;position:relative;z-index:3}
      .luno-site-theme-button:hover{transform:translateY(-1px);background:rgba(255,255,255,.95);border-color:rgba(190,105,48,.5)}
      .luno-site-theme-button svg{width:17px;height:17px;display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      @media(max-width:760px){.luno-site-theme-button{padding:7px;min-width:34px}.luno-theme-label{display:none}}
      @media(min-width:0px){
        body>header,body>.luno-header,body>.dk-header,body>header.box.card.nav,body>.nav-wrap,body>header.topbar,body>header.top,body>header.header,body>.top-header,.nav-wrap>header,.shell>header,.page>header,.auth-page>.auth-topbar{width:100%!important;max-width:none!important;margin:0!important;left:0!important;right:0!important;border-radius:0!important}
        body>header,body>.luno-header,body>.dk-header,body>header.box.card.nav,body>.nav-wrap>header,body>.shell>header,body>.page>header,body>header.topbar,body>header.top{top:0!important}
        body>.nav-wrap{padding-inline:0!important}
        body>.luno-header{border-radius:0!important}
      }
      :root[data-theme="dark"],:root.dark,:root.dark-mode{color-scheme:dark;--luno-bg:#191411;--luno-surface:#241c18;--luno-raised:#2f241e;--luno-line:rgba(251,154,80,.2);--luno-text:#fdf8f2;--luno-muted:#cbb8a6}
      :root[data-theme="dark"] body,:root.dark body,:root.dark-mode body{background-color:#191411!important;background-image:radial-gradient(68rem 44rem at 52% 14%,rgba(239,125,34,.16) 0,transparent 72%),radial-gradient(50rem 36rem at 12% 22%,rgba(251,154,80,.08) 0,transparent 70%),radial-gradient(54rem 38rem at 88% 26%,rgba(235,176,118,.08) 0,transparent 70%),radial-gradient(72rem 44rem at 50% 66%,rgba(251,154,80,.06) 0,transparent 74%),linear-gradient(180deg,#191411 0%,#221b17 48%,#181310 100%)!important;color:#f5ebe0!important}
      :root[data-theme="dark"] header,:root[data-theme="dark"] .nav,:root[data-theme="dark"] .sub,:root[data-theme="dark"] aside,:root[data-theme="dark"] .sidebar,:root[data-theme="dark"] .side-panel,:root[data-theme="dark"] .surface-card,:root[data-theme="dark"] [class*="card"],:root[data-theme="dark"] [class*="panel"],:root[data-theme="dark"] [class*="modal"],:root[data-theme="dark"] [class*="tile"],:root[data-theme="dark"] [class*="widget"]{background-color:#241c18!important;border-color:rgba(251,154,80,.2)!important;color:#fdf8f2}
      :root[data-theme="dark"] .item,:root[data-theme="dark"] .prod-thumb,:root[data-theme="dark"] .tool-ic,:root[data-theme="dark"] .search,:root[data-theme="dark"] .ai-pill,:root[data-theme="dark"] .feature,:root[data-theme="dark"] [class*="inner"],:root[data-theme="dark"] [class*="row"]{background-color:#2f241e!important;border-color:rgba(251,154,80,.2)!important;color:#fdf8f2}
      :root[data-theme="dark"] h1,:root[data-theme="dark"] h2,:root[data-theme="dark"] h3,:root[data-theme="dark"] h4,:root[data-theme="dark"] p,:root[data-theme="dark"] label,:root[data-theme="dark"] .link,:root[data-theme="dark"] a:not(.primary):not(.prod-btn),:root[data-theme="dark"] span:not(.badge){color:#fdf8f2}
      :root[data-theme="dark"] .lead,:root[data-theme="dark"] .sec-sub,:root[data-theme="dark"] .item p,:root[data-theme="dark"] .prod-desc,:root[data-theme="dark"] .tool-tag,:root[data-theme="dark"] small,:root[data-theme="dark"] .muted{color:#cbb8a6}
      :root[data-theme="dark"] input,:root[data-theme="dark"] textarea,:root[data-theme="dark"] select{background-color:#30251f!important;border:1px solid rgba(251,154,80,.22)!important;color:#fdf8f2!important}
      :root[data-theme="dark"] input::placeholder,:root[data-theme="dark"] textarea::placeholder{color:#bda995}
      :root[data-theme="dark"] footer,:root[data-theme="dark"] .footer,:root[data-theme="dark"] .auth-footer{background:#1f1815!important;border-color:rgba(251,154,80,.18)!important;color:#cbb8a6}
      :root[data-theme="dark"] .luno-site-theme-button,:root[data-theme="dark"] .lh-theme-btn{background:#2a211d!important;border-color:rgba(251,154,80,.24)!important;color:#fdf8f2!important}
      :root[data-theme="dark"] .luno-site-theme-button:hover,:root[data-theme="dark"] .lh-theme-btn:hover{background:#342924!important;border-color:#fb9a50!important;color:#fb9a50!important}
      :root[data-theme="dark"] .luno-header,:root[data-theme="dark"] .dk-header,:root[data-theme="dark"] header.box.card.nav{background:rgba(28,22,19,.96)!important;border-color:rgba(251,154,80,.2)!important;box-shadow:0 .6rem 2rem rgba(0,0,0,.35)!important}
      :root[data-theme="dark"] .logo img,:root[data-theme="dark"] .lh-logo img{filter:brightness(1.08)}
      :root[data-theme="dark"] .primary,:root[data-theme="dark"] .lh-cats,:root[data-theme="dark"] .lh-sell{background:#ef7d22!important;color:#241305!important}
      :root[data-theme="light"] body.luno-has-side-nav{--bg:#fdf8f2;--panel:#fffdfa;--chip:#f3e6d8;--text:#4a3f3a;--accent:#ef7d22;--sel:#fff1e4;--ink:#241305;--line:#ead8c6;background:var(--bg)!important;color:var(--text)!important}
      :root[data-theme="light"] body.luno-has-side-nav .side{background:var(--panel)!important;border-color:var(--line)!important}
      :root[data-theme="light"] body.luno-has-side-nav .item{color:var(--text)!important}
      :root[data-theme="light"] body.luno-has-side-nav .item .chip{background:var(--chip)!important;color:var(--text)!important}
      :root[data-theme="light"] body.luno-has-side-nav .item.on .label{color:var(--accent)!important}
      :root[data-theme="light"] body.luno-has-side-nav .item.on .chip{background:var(--accent)!important;color:var(--ink)!important}
      :root[data-theme="light"] body.luno-has-side-nav .luno-site-theme-button{background:#fffdfa!important;border-color:#ead8c6!important;color:#4a3f3a!important}
    `;
    document.head.appendChild(style);
  }

  function bindExistingButtons() {
    document.querySelectorAll("#lunoThemeBtn, #themeBtn, #themeToggle, .theme-toggle, .lh-theme-btn").forEach(function (button) {
      if (button.hasAttribute("data-luno-theme-bound")) return;
      button.setAttribute("data-luno-theme-bound", "true");
      button.setAttribute("data-luno-theme-toggle", "");
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopImmediatePropagation();
        applyMode(readMode() === "dark" ? "light" : "dark");
      }, true);
    });
  }

  function install() {
    addStyles();
    bindExistingButtons();
    document.querySelectorAll("header").forEach(function (header) {
      if (header.classList.contains("a-head")) return;
      if (header.querySelector("[data-luno-theme-toggle], #lunoThemeBtn, #themeBtn, #themeToggle, .theme-toggle, .lh-theme-btn")) return;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "luno-site-theme-button";
      button.setAttribute("data-luno-theme-toggle", "");
      button.innerHTML = '<svg class="luno-theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.6 8.6 0 1 0 20.2 15.2Z"/></svg><svg class="luno-theme-sun" viewBox="0 0 24 24" aria-hidden="true" style="display:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span class="luno-theme-label">حالت تیره</span>';
      button.addEventListener("click", function () {
        applyMode(readMode() === "dark" ? "light" : "dark");
      });
      var anchor = header.querySelector(".lh-auth, .dk-auth, .login, .back-btn, .actions, .account-group, .auth-top-actions");
      if (anchor && anchor.parentNode === header) anchor.insertAdjacentElement("beforebegin", button);
      else if (anchor) anchor.insertAdjacentElement("beforebegin", button);
      else header.appendChild(button);
    });
    if (!document.querySelector("header")) {
      var fallbackHost = document.querySelector(".page-crumb, .side");
      if (fallbackHost && !fallbackHost.querySelector("[data-luno-theme-toggle]")) {
        if (fallbackHost.classList.contains("side")) document.body.classList.add("luno-has-side-nav");
        var fallbackButton = document.createElement("button");
        fallbackButton.type = "button";
        fallbackButton.className = "luno-site-theme-button";
        fallbackButton.setAttribute("data-luno-theme-toggle", "");
        fallbackButton.innerHTML = '<svg class="luno-theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.6 8.6 0 1 0 20.2 15.2Z"/></svg><svg class="luno-theme-sun" viewBox="0 0 24 24" aria-hidden="true" style="display:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l-1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span class="luno-theme-label">حالت تیره</span>';
        fallbackButton.style.marginInlineStart = "auto";
        if (fallbackHost.classList.contains("side")) fallbackButton.style.marginTop = "auto";
        fallbackButton.addEventListener("click", function () {
          applyMode(readMode() === "dark" ? "light" : "dark");
        });
        fallbackHost.appendChild(fallbackButton);
      }
    }
    updateButtons(readMode());
  }

  applyMode(readMode(), false);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
  window.addEventListener("storage", function (event) {
    if (event.key === STORE_KEY || LEGACY_KEYS.indexOf(event.key) !== -1) {
      if (event.newValue === "dark" || event.newValue === "light") applyMode(event.newValue, false);
    }
  });
})();
