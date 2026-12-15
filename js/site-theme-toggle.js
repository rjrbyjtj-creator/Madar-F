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
      :root[data-theme="dark"] body,:root.dark body,:root.dark-mode body{background-color:#171412!important;color:#eee7df}
      :root[data-theme="dark"] .nav,:root[data-theme="dark"] header.box,:root[data-theme="dark"] .sub,:root[data-theme="dark"] .surface-card,:root[data-theme="dark"] .product-sheet,:root[data-theme="dark"] .plans-card,:root[data-theme="dark"] .cart-card,:root[data-theme="dark"] .about-card,:root[data-theme="dark"] .terms-card,:root[data-theme="dark"] .card:not(.luno-site-theme-button){background-color:#211d1a!important;border-color:#49372a!important;color:#eee7df}
      :root[data-theme="dark"] .link,:root[data-theme="dark"] .nav a,:root[data-theme="dark"] .sub a,:root[data-theme="dark"] .breadcrumb,:root[data-theme="dark"] .about-main,:root[data-theme="dark"] .terms-main,:root[data-theme="dark"] .cart-main,:root[data-theme="dark"] .plans-main,:root[data-theme="dark"] .prod-main{color:#eee7df}
      :root[data-theme="dark"] input,:root[data-theme="dark"] textarea,:root[data-theme="dark"] select{background-color:#171513!important;border-color:#594332!important;color:#f4ece4!important}
      :root[data-theme="dark"] input::placeholder,:root[data-theme="dark"] textarea::placeholder{color:#aa9a8b}
      :root[data-theme="dark"] .luno-site-theme-button{background:#302720;border-color:#594332;color:#f2e9e0}
      :root[data-theme="dark"] footer,:root[data-theme="dark"] .footer,:root[data-theme="dark"] .auth-footer{background:#1b1714!important;border-color:#49372a!important;color:#b8a99d}
      :root[data-theme="dark"] .nav img.logo,:root[data-theme="dark"] .logo img{filter:brightness(1.12)}
    `;
    document.head.appendChild(style);
  }

  function install() {
    addStyles();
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