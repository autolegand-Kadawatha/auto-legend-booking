/* AUTO LEGEND - screenshot / copy protection (best effort, browser level)
 *
 * Blocks: right-click menu and copy/cut outside form fields, Ctrl+C/S/P
 * printing shortcuts, PrintScreen key, and blurs the page when the
 * window loses focus or the tab is hidden (screen-share / screenshot
 * apps lose focus first). Print stylesheet hides all content.
 *
 * Honest limit: a phone's hardware screenshot button / external camera
 * cannot be blocked by any website. This stops in-browser saving,
 * copying, printing and casual screenshots.
 */
(function () {
  var toast = null;
  var toastTimer = null;

  function showToast() {
    if (!toast) {
      toast = document.createElement("div");
      toast.textContent = "Screenshot / copy protection is on · තිර පිටපත හා පිටපත් කිරීම ආරක්ෂා කර ඇත";
      toast.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;background:#e00000;color:#fff;font-family:Inter,Arial,sans-serif;font-size:14px;font-weight:700;padding:12px 20px;border-radius:999px;box-shadow:0 8px 30px rgba(0,0,0,.5);opacity:0;transition:opacity .25s;pointer-events:none;max-width:92vw;text-align:center";
      document.body.appendChild(toast);
    }
    toast.style.opacity = "1";
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toast) toast.style.opacity = "0"; }, 2200);
  }

  function trigger() {
    document.body.classList.add("screen-blur");
    showToast();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("").catch(function () {});
      }
    } catch (e) { /* clipboard API unavailable - ignore */ }
    setTimeout(function () { document.body.classList.remove("screen-blur"); }, 2500);
  }

  function isFormField(el) {
    return !!(el && el.closest && el.closest("input, textarea, select"));
  }

  document.addEventListener("contextmenu", function (e) {
    if (!isFormField(e.target)) e.preventDefault();
  });

  document.addEventListener("copy", function (e) {
    if (!isFormField(e.target)) e.preventDefault();
  });

  document.addEventListener("cut", function (e) {
    if (!isFormField(e.target)) e.preventDefault();
  });

  document.addEventListener("dragstart", function (e) {
    if (e.target && e.target.tagName === "IMG") e.preventDefault();
  });

  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if (e.key === "PrintScreen") { e.preventDefault(); trigger(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === "s" || k === "p")) { e.preventDefault(); trigger(); }
  });

  window.addEventListener("blur", function () { document.body.classList.add("screen-blur"); });
  window.addEventListener("focus", function () { document.body.classList.remove("screen-blur"); });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) document.body.classList.add("screen-blur");
    else document.body.classList.remove("screen-blur");
  });
})();
