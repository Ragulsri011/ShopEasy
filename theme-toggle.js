(() => {
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  const label = document.getElementById("themeToggleLabel");
  const icon = document.getElementById("themeToggleIcon");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let switching = false;

  if (!toggle || !label || !icon) return;

  const currentTheme = () => root.dataset.siteTheme === "light" ? "light" : "dark";

  function applyTheme(theme) {
    root.dataset.siteTheme = theme;
    const isLight = theme === "light";
    toggle.setAttribute("aria-pressed", String(isLight));
    toggle.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} mode`);
    label.textContent = `Switch to ${isLight ? "dark" : "light"} mode`;
    icon.textContent = isLight ? "☾" : "☼";
    if (themeColor) themeColor.content = isLight ? "#FFFFFF" : "#000000";
  }

  function getOrigin(event) {
    if (event.clientX || event.clientY) return { x: event.clientX, y: event.clientY };
    const rect = toggle.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  function setOrigin(x, y) {
    const radius = Math.ceil(Math.max(
      Math.hypot(x, y),
      Math.hypot(window.innerWidth - x, y),
      Math.hypot(x, window.innerHeight - y),
      Math.hypot(window.innerWidth - x, window.innerHeight - y)
    ));
    root.style.setProperty("--theme-wipe-x", `${x}px`);
    root.style.setProperty("--theme-wipe-y", `${y}px`);
    root.style.setProperty("--theme-wipe-radius", `${radius}px`);
  }

  function fallbackWipe(theme, x, y) {
    const overlay = document.createElement("div");
    overlay.className = "theme-wipe-fallback";
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.setProperty("--wipe-x", `${x}px`);
    overlay.style.setProperty("--wipe-y", `${y}px`);
    overlay.style.setProperty("--wipe-radius", `${Math.ceil(Math.hypot(window.innerWidth, window.innerHeight))}px`);
    overlay.style.setProperty("--wipe-color", theme === "light" ? "#FFFFFF" : "#000000");
    document.body.append(overlay);

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      applyTheme(theme);
      overlay.remove();
      switching = false;
      toggle.disabled = false;
    };
    overlay.addEventListener("animationend", finish, { once: true });
    window.setTimeout(finish, 950);
  }

  toggle.addEventListener("click", (event) => {
    if (switching) return;
    const nextTheme = currentTheme() === "dark" ? "light" : "dark";
    if (reducedMotion.matches) {
      applyTheme(nextTheme);
      return;
    }

    const { x, y } = getOrigin(event);
    setOrigin(x, y);
    switching = true;
    toggle.disabled = true;

    if (typeof document.startViewTransition === "function") {
      try {
        root.classList.add("theme-transitioning");
        const transition = document.startViewTransition(() => applyTheme(nextTheme));
        transition.finished.catch(() => {}).finally(() => {
          root.classList.remove("theme-transitioning");
          switching = false;
          toggle.disabled = false;
        });
        return;
      } catch {
        root.classList.remove("theme-transitioning");
      }
    }

    if (window.CSS?.supports?.("clip-path", "circle(1px at 50% 50%)")) {
      fallbackWipe(nextTheme, x, y);
      return;
    }

    applyTheme(nextTheme);
    switching = false;
    toggle.disabled = false;
  });

  applyTheme(currentTheme());
})();
