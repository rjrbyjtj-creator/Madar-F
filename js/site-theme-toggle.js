/* LUNO shared header theme toggle */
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

  function applyMode(mode) {
    var dark = mode === "dark";
    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.classList.toggle("dark", dark);
    root.classList.toggle("dark-mode", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    root.style.setProperty('--luno-bg', dark ? '#292725' : '');
    root.style.setProperty('--luno-surface', dark ? '#34312e' : '');
    root.style.setProperty('--luno-raised', dark ? '#3d3935' : '');
    root.style.setProperty('--luno-line', dark ? '#514a43' : '');
    root.style.setProperty('--luno-text', dark ? '#f0eae3' : '');
    root.style.setProperty('--luno-muted', dark ? '#c1b7ad' : '');
    if (document.body) {
      document.body.classList.toggle("dark", dark);
      document.body.classList.toggle("dark-mode", dark);
    }
    try {
      localStorage.setItem(STORE_KEY, mode);
      LEGACY_KEYS.forEach(function (key) { localStorage.setItem(key, mode); });
    } catch (e) {}
    if (window.MadarTheme && typeof window.MadarTheme.setMode === "function") {
      window.MadarTheme.setMode(mode);
    }
    updateButtons(mode);
  }

  function updateButtons(mode) {
    document.querySelectorAll("[data-luno-theme-toggle]").forEach(function (button) {
      var dark = mode === "dark";
      button.setAttribute("aria-pressed", String(dark));
      button.setAttribute("aria-label", dark ? "فعال‌سازی حالت روشن" : "فعال‌سازی حالت تیره");
      button.title = dark ? "حالت روشن" : "حالت تیره";
      var label = button.querySelector(".luno-theme-label");
      if (label) label.textContent = dark ? "حالت روشن" : "حالت تیره";
      var moon = button.querySelector(".luno-theme-moon");
      var sun = button.querySelector(".luno-theme-sun");
      if (moon) moon.style.display = dark ? "none" : "block";
      if (sun) sun.style.display = dark ? "block" : "none";
    });
  }

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .luno-site-theme-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:38px;min-height:36px;padding:7px 10px;border:1px solid rgba(130,105,85,.22);border-radius:11px;background:rgba(255,255,255,.72);color:inherit;font-family:inherit;font-size:12px;font-weight:600;line-height:1.3;cursor:pointer;transition:background .2s,border-color .2s,transform .2s;flex:none}
      .luno-site-theme-button:hover{transform:translateY(-1px);background:rgba(255,255,255,.95);border-color:rgba(190,105,48,.5)}
      .luno-site-theme-button svg{width:17px;height:17px;display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      @media(max-width:760px){.luno-site-theme-button{padding:7px;min-width:34px}.luno-theme-label{display:none}}
      :root[data-theme="dark"],:root.dark,:root.dark-mode{color-scheme:dark;--luno-bg:#292725;--luno-surface:#34312e;--luno-raised:#3d3935;--luno-line:#514a43;--luno-text:#f0eae3;--luno-muted:#c1b7ad}
      :root[data-theme="dark"] body,:root.dark body,:root.dark-mode body{background-color:var(--luno-bg)!important;background-image:none!important;color:var(--luno-text)!important}
      :root[data-theme="dark"] body,:root[data-theme="dark"] main,:root[data-theme="dark"] .page,:root[data-theme="dark"] .main,:root[data-theme="dark"] .content,:root[data-theme="dark"] .workspace,:root[data-theme="dark"] .container{color:var(--luno-text)}
      :root[data-theme="dark"] header,:root[data-theme="dark"] .nav,:root[data-theme="dark"] .sub,:root[data-theme="dark"] aside,:root[data-theme="dark"] .sidebar,:root[data-theme="dark"] .side-panel,:root[data-theme="dark"] .surface-card,:root[data-theme="dark"] [class*="card"],:root[data-theme="dark"] [class*="panel"],:root[data-theme="dark"] [class*="modal"],:root[data-theme="dark"] [class*="tile"],:root[data-theme="dark"] [class*="widget"]{background-color:var(--luno-surface)!important;border-color:var(--luno-line)!important;color:var(--luno-text)}
      :root[data-theme="dark"] .item,:root[data-theme="dark"] .prod-thumb,:root[data-theme="dark"] .tool-ic,:root[data-theme="dark"] .search,:root[data-theme="dark"] .ai-pill,:root[data-theme="dark"] .feature,:root[data-theme="dark"] [class*="inner"],:root[data-theme="dark"] [class*="row"]{background-color:var(--luno-raised)!important;border-color:var(--luno-line)!important;color:var(--luno-text)}
      :root[data-theme="dark"] h1,:root[data-theme="dark"] h2,:root[data-theme="dark"] h3,:root[data-theme="dark"] h4,:root[data-theme="dark"] p,:root[data-theme="dark"] label,:root[data-theme="dark"] .link,:root[data-theme="dark"] a:not(.primary):not(.prod-btn),:root[data-theme="dark"] span:not(.badge){color:var(--luno-text)}
      :root[data-theme="dark"] .lead,:root[data-theme="dark"] .sec-sub,:root[data-theme="dark"] .item p,:root[data-theme="dark"] .prod-desc,:root[data-theme="dark"] .tool-tag,:root[data-theme="dark"] small,:root[data-theme="dark"] .muted{color:var(--luno-muted)}
      :root[data-theme="dark"] input,:root[data-theme="dark"] textarea,:root[data-theme="dark"] select{background-color:#302d2a!important;border:1px solid var(--luno-line)!important;color:var(--luno-text)!important}
      :root[data-theme="dark"] input::placeholder,:root[data-theme="dark"] textarea::placeholder{color:#b5aaa0}
      :root[data-theme="dark"] footer,:root[data-theme="dark"] .footer,:root[data-theme="dark"] .auth-footer{background:#302d2a!important;border-color:var(--luno-line)!important;color:var(--luno-muted)}
      :root[data-theme="dark"] .luno-site-theme-button{background:#45403a;border-color:#66594c;color:#f4ece4}
      :root[data-theme="dark"] .nav img.logo,:root[data-theme="dark"] .logo img{filter:brightness(1.12)}
    `;

    document.head.appendChild(style);
  }

  function bindExistingButtons() {
    document.querySelectorAll("#themeBtn, #themeToggle, .theme-toggle").forEach(function (button) {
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
    var headers = document.querySelectorAll("header");
    headers.forEach(function (header) {
      if (header.querySelector("[data-luno-theme-toggle], #themeBtn, #themeToggle, .theme-toggle")) return;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "luno-site-theme-button";
      button.setAttribute("data-luno-theme-toggle", "");
      button.innerHTML = '<svg class="luno-theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.6 8.6 0 1 0 20.2 15.2Z"/></svg><svg class="luno-theme-sun" viewBox="0 0 24 24" aria-hidden="true" style="display:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span class="luno-theme-label">حالت تیره</span>';
      button.addEventListener("click", function () {
        applyMode(readMode() === "dark" ? "light" : "dark");
      });
      var anchor = header.querySelector(".login, .back-btn, .actions, .account-group");
      if (anchor && anchor.parentNode === header) {
        anchor.insertAdjacentElement("beforebegin", button);
      } else {
        header.appendChild(button);
      }
    });
    updateButtons(readMode());
  }

  applyMode(readMode());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
  window.addEventListener("storage", function (event) {
    if (event.key === STORE_KEY || LEGACY_KEYS.indexOf(event.key) !== -1) {
      if (event.newValue === "dark" || event.newValue === "light") {
        root.setAttribute("data-theme", event.newValue);
        root.classList.toggle("dark", event.newValue === "dark");
        updateButtons(event.newValue);
      }
    }
  });
})();