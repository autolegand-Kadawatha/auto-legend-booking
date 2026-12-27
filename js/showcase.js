/* Work showcase: photo + details cards on the customer page.
   Public visitors see the published list (defaults below + any items
   the shop has published). Admin Only (logged in) can add, edit, delete,
   and export the list. Storage: localStorage on the device that edits. */
(function () {
  "use strict";
  var KEY = "al_showcase_v1";
  var MAX_ITEMS = 12;
  var DEFAULTS = [
    { id: "d1", title: "Head unit + speaker upgrade", title_si: "හෙඩ් යුනිට් + ස්පීකර් උත්ශ්‍රේණිය",
      details: "Android head unit with rear-camera link, 6.5\" component speakers and sound-deadening in the doors.",
      details_si: "රියර් කැමරා සම්බන්ධතාවයක් සහිත Android හෙඩ් යුනිට්, 6.5\" ස්පීකර් සහ දොර ශබ්ද අවශෝෂණය.",
      photo: "assets/workshop-1.jpg" },
    { id: "d2", title: "Subwoofer + amplifier fit", title_si: "සබ්වූෆර් + ඇම්ප් සවි කිරීම",
      details: "Custom sub enclosure and 4-channel amp wired with clean power and earth. Tuned on the day.",
      details_si: "රුචිකත්වයට අනුව හැදූ සබ්බොක්ස් සහ 4-channel ඇම්ප්. එදිනම ට්‍යූන් කළා.",
      photo: "assets/workshop-3.jpg" },
    { id: "d3", title: "Full body colour change", title_si: "සම්පූර්ණ වාහන වර්ණ වෙනස් කිරීම",
      details: "Gloss wrap finish with protective coating. Ask us about window tint and body kits too.",
      details_si: "ග්ලොස් රැප් නිමාව ආරක්ෂක ආලේපනයක් සමඟ. වින්ඩෝ ටින්ට් සහ බොඩි කිට් ගැනත් අහන්න.",
      photo: "assets/showroom.jpg" }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lang() { return document.documentElement.lang === "si" ? "si" : "en"; }
  function pick(item, base) { return lang() === "si" && item[base + "_si"] ? item[base + "_si"] : item[base]; }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return DEFAULTS.slice();
  }
  function save(list) {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
  }

  /* ---------- public list ---------- */
  function renderPublic() {
    var box = $("showcaseList");
    if (!box) return;
    var list = load();
    if (!list.length) { box.innerHTML = ""; return; }
    box.innerHTML = list.map(function (it) {
      var msg = (pick(it, "title") || "") + " - AUTO LEGEND";
      var link = pageUrl();
      var waNum = (window.AL && AL.util && AL.util.phoneIntl) ? AL.util.phoneIntl(AL.shop.whatsapp) : "94765276052";
      var wa = "https://wa.me/" + waNum + "?text=" + encodeURIComponent(msg + "\n" + link);
      return '<article class="show-card">' +
        '<div class="show-photo"><img loading="lazy" alt="" src="' + esc(it.photo) + '"></div>' +
        '<div class="show-body"><h3>' + esc(pick(it, "title")) + '</h3>' +
        '<p>' + esc(pick(it, "details")) + '</p>' +
        '<a class="btn btn-green btn-sm show-wa" href="' + wa + '" target="_blank" rel="noopener">WhatsApp share</a></div>' +
        '</article>';
    }).join("");
  }
  function pageUrl() {
    var u = window.location.href.split("#")[0].split("?")[0].split("/admin")[0].replace(/index\.html$/, "");
    if (u.slice(-1) !== "/") u += "/";
    return u + "?book=1";
  }

  /* ---------- admin tools ---------- */
  var editingId = null;
  var pending = null; // compressed photo data URL

  function renderAdminList() {
    var box = $("showcaseAdminList");
    if (!box) return;
    var list = load();
    box.innerHTML = list.length ? list.map(function (it) {
      return '<div class="sc-row"><img alt="" src="' + esc(it.photo) + '">' +
        '<div class="sc-row-txt"><strong>' + esc(it.title) + '</strong><span>' + esc(it.details).slice(0, 90) + '</span></div>' +
        '<button type="button" class="btn btn-sm" data-sc-edit="' + esc(it.id) + '">Edit</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-sc-del="' + esc(it.id) + '">Delete</button></div>';
    }).join("") : '<p class="small muted">No showcase items yet.</p>';
  }

  function resetForm() {
    editingId = null; pending = null;
    $("scTitle").value = ""; $("scDetails").value = ""; $("scPhoto").value = "";
    $("scPreview").innerHTML = ""; $("scSave").textContent = "Add to showcase";
    $("scCancel").classList.add("hidden");
    $("scMsg").textContent = "";
  }

  function compress(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 900, s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.72));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }

  function bindAdmin() {
    if (!$("scSave")) return;
    $("scPhoto").addEventListener("change", function () {
      var f = this.files && this.files[0];
      if (!f) return;
      compress(f, function (data) {
        pending = data;
        $("scPreview").innerHTML = '<img alt="" src="' + data + '">';
      });
    });
    $("scSave").addEventListener("click", function () {
      var title = $("scTitle").value.trim(), details = $("scDetails").value.trim();
      if (!title || !details) { $("scMsg").textContent = "Title and details are required."; return; }
      var list = load();
      if (editingId) {
        list = list.map(function (it) {
          if (it.id !== editingId) return it;
          return { id: it.id, title: title, details: details, photo: pending || it.photo,
                   title_si: it.title_si, details_si: it.details_si };
        });
      } else {
        if (!pending) { $("scMsg").textContent = "Please choose a photo."; return; }
        if (list.length >= MAX_ITEMS) { $("scMsg").textContent = "Maximum " + MAX_ITEMS + " items."; return; }
        list.push({ id: "s" + Date.now(), title: title, details: details, photo: pending });
      }
      save(list); resetForm(); renderAdminList(); renderPublic();
      $("scMsg").textContent = "Saved on this device. Use Export to publish for customers.";
    });
    $("scCancel").addEventListener("click", resetForm);
    $("showcaseAdminList").addEventListener("click", function (e) {
      var t = e.target;
      if (t.getAttribute("data-sc-edit")) {
        var it = load().filter(function (x) { return x.id === t.getAttribute("data-sc-edit"); })[0];
        if (!it) return;
        editingId = it.id; pending = null;
        $("scTitle").value = it.title; $("scDetails").value = it.details;
        $("scPreview").innerHTML = '<img alt="" src="' + esc(it.photo) + '">';
        $("scSave").textContent = "Save changes"; $("scCancel").classList.remove("hidden");
        $("scTitle").scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (t.getAttribute("data-sc-del")) {
        if (!confirm("Delete this showcase item?")) return;
        save(load().filter(function (x) { return x.id !== t.getAttribute("data-sc-del"); }));
        if (editingId === t.getAttribute("data-sc-del")) resetForm();
        renderAdminList(); renderPublic();
      }
    });
    $("scExport").addEventListener("click", function () {
      var txt = "window.AL_SHOWCASE_PUBLISHED = " + JSON.stringify(load(), null, 2) + ";\n";
      var blob = new Blob([txt], { type: "text/javascript" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "showcase-published.js"; a.click();
      $("scMsg").textContent = "Downloaded. Ask the web developer to publish it to js/showcase-published.js.";
    });
    $("scReset").addEventListener("click", function () {
      if (!confirm("Reset to the default showcase items on this device?")) return;
      localStorage.removeItem(KEY); resetForm(); renderAdminList(); renderPublic();
    });
    renderAdminList();
  }

  // Only the published list (if any) + defaults are seen by customers.
  if (window.AL_SHOWCASE_PUBLISHED && !localStorage.getItem(KEY)) {
    DEFAULTS = window.AL_SHOWCASE_PUBLISHED;
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderPublic(); bindAdmin();
    document.querySelectorAll("[data-lang], .lang-btn, #langEn, #langSi, #genEn, #genSi").forEach(function (b) {
      b.addEventListener("click", function () { setTimeout(renderPublic, 0); });
    });
    window.addEventListener("storage", function () { renderPublic(); renderAdminList(); });
    var dash = $("dashView");
    if (dash) {
      new MutationObserver(function () { renderAdminList(); })
        .observe(dash, { attributes: true, attributeFilter: ["class"] });
    }
  });
})();
