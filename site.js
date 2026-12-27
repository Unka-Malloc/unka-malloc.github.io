(() => {
  "use strict";

  const root = document.documentElement;
  const menu = document.querySelector("details");
  const view = document.getElementById("view");
  const themeButton = document.getElementById("theme-toggle");
  const clock = document.getElementById("clock");
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
  function selectTheme(dark) {
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.title = dark ? "Switch to light theme" : "Switch to dark theme";
    // With the scene active, the sky sets the text palette at twilight.
    if (!root.classList.contains("animated")) root.dataset.theme = dark ? "dark" : "light";
  }
  themeButton.addEventListener("click", () => {
    const dark = themeButton.getAttribute("aria-pressed") !== "true";
    selectTheme(dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch { /* Use the selected theme for this page. */ }
  });
  selectTheme(root.dataset.theme === "dark");
  root.classList.add("interactive");

  let timer;
  function updateClock() {
    clearTimeout(timer);
    if (document.hidden || document.querySelector(".sheet:target")) return;
    const now = new Date();
    clock.textContent = formatter.format(now);
    clock.dateTime = now.toISOString();
    timer = setTimeout(updateClock, 1010 - now.getMilliseconds());
  }

  function setArtMode(art) {
    document.body.toggleAttribute("data-art", art);
    view.setAttribute("aria-pressed", String(art));
    view.title = art ? "Show interface (Esc)" : "Hide interface (F)";
  }
  view.addEventListener("click", () => setArtMode(!document.body.hasAttribute("data-art")));

  function navigate(event) {
    setArtMode(false);
    const sheet = document.querySelector(".sheet:target");
    for (const link of document.querySelectorAll("nav a")) {
      if (sheet && link.hash === location.hash) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (event && location.hash !== "#main") {
      (sheet || document.getElementById("home")).focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    updateClock();
  }
  window.addEventListener("hashchange", navigate);
  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const inSheet = document.querySelector(".sheet:target");
    if (event.key === "Escape") {
      if (document.body.hasAttribute("data-art")) setArtMode(false);
      else if (inSheet) location.hash = "home";
      else if (menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus();
      }
    } else if (!inSheet && event.key.toLowerCase() === "f") {
      view.click();
      view.focus({ preventScroll: true });
    }
  });
  document.addEventListener("visibilitychange", updateClock);
  navigate();
})();
