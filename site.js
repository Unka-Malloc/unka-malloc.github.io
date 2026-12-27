(function () {
  "use strict";

  var STORAGE_KEY = "theme";
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");
  var label = document.getElementById("theme-toggle-label");
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function readStoredTheme() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      return val === "dark" || val === "light" ? val : null;
    } catch (_) {
      return null;
    }
  }

  function writeStoredTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (_) {
      /* Storage disabled; keep in-memory DOM state cleanly. */
    }
  }

  function currentTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") {
      return attr;
    }
    var stored = readStoredTheme();
    if (stored) {
      return stored;
    }
    return media && media.matches ? "dark" : "light";
  }

  function syncUI(theme) {
    var isDark = theme === "dark";
    root.setAttribute("data-theme", theme);
    if (toggle) {
      toggle.setAttribute("aria-pressed", isDark ? "true" : "false");
      toggle.setAttribute(
        "aria-label",
        isDark ? "Dark theme — switch to light" : "Light theme — switch to dark"
      );
      toggle.setAttribute("title", isDark ? "Switch to light theme" : "Switch to dark theme");
    }
    if (label) {
      label.textContent = isDark ? "Dark" : "Light";
    }
  }

  syncUI(currentTheme());

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      writeStoredTheme(next);
      syncUI(next);
    });
  }

  if (media && typeof media.addEventListener === "function") {
    media.addEventListener("change", function (event) {
      if (!readStoredTheme()) {
        syncUI(event.matches ? "dark" : "light");
      }
    });
  }
})();
