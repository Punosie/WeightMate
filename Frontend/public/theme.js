// Runs before the first paint so a dark theme never flashes light.
window.applyTheme = function () {
  var choice = null;
  try { choice = localStorage.getItem("wm.theme"); } catch { /* storage is blocked */ }
  var dark = choice ? choice === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
};
window.applyTheme();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", window.applyTheme);
