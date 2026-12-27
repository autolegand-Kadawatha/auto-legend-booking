/* AUTO LEGEND booking - hidden admin panel logic
   Access: /admin/  (not linked from the public site, noindex) */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var loginView = $("loginView"), dashView = $("dashView");
  var loginForm = $("loginForm"), loginError = $("loginError"), loginBtn = $("loginBtn");
  var bookingsList = $("bookingsList"), emptyState = $("emptyState");
  var dashError = $("dashError");
  var bookings = [];
  var wantedId = "";
  try { wantedId = new URLSearchParams(window.location.search).get("id") || ""; } catch (e) { wantedId = ""; }
  var wantedFocusDone = false;

  var STATUS_LABEL = { new: "New", called: "Called", confirmed: "Confirmed", done: "Done", cancelled: "Cancelled" };
  var TYPE_LABEL = { new_work: "New work", warranty_claim: "Warranty claim" };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- Sri Lanka clock (Asia/Colombo) ---------- */
  var clockEl = $("slClock"), dateEl = $("slDate");
  function tickClock() {
    var now = new Date();
    clockEl.textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    }).format(now);
    dateEl.textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo", weekday: "long", day: "numeric", month: "long", year: "numeric"
    }).format(now);
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- mode UI ---------- */
  if (!AL.isDemo) {
    $("emailField").style.display = "";
    $("loginEmail").required = true;
  } else {
    $("loginHint").textContent = "Demo mode: enter the temporary password given to the shop owner.";
    $("modeNote").textContent = AL.isWhatsApp
      ? "Bookings arrive on the shop WhatsApp. Open the Admin link in the WhatsApp message to jump to that booking (?id=). This panel lists bookings saved on this device (or in the database, once Supabase is connected)."
      : "Demo mode: bookings are saved only in this browser. Connect Supabase for live use (see README).";
  }

  function showLogin(msg) {
    dashView.classList.add("hidden");
    loginView.classList.remove("hidden");
    $("loginPassword").value = "";
    if (msg) { loginError.textContent = msg; loginError.classList.add("show"); }
  }
  function showDash() {
    loginView.classList.add("hidden");
    dashView.classList.remove("hidden");
    loadBookings();
    armIdleLock();
  }

  loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    loginError.classList.remove("show"); loginError.textContent = "";
    var email = $("loginEmail").value.trim();
    var pass = $("loginPassword").value;
    if (!AL.isDemo && !email) { loginError.textContent = "Please enter the admin email."; loginError.classList.add("show"); return; }
    if (!pass) { loginError.textContent = "Please enter the password."; loginError.classList.add("show"); return; }
    loginBtn.disabled = true; loginBtn.textContent = "Checking...";
    try {
      await AL.adminLogin(email, pass);
      showDash();
    } catch (err) {
      loginError.textContent = err.message || "Login failed.";
      loginError.classList.add("show");
    } finally {
      loginBtn.disabled = false; loginBtn.textContent = "Login";
    }
  });

  $("logoutBtn").addEventListener("click", function () {
    AL.adminLogout();
    bookings = [];
    showLogin();
  });

  /* ---------- data ---------- */
  function showDashError(msg) {
    dashError.textContent = msg;
    dashError.classList.add("show");
  }
  async function loadBookings() {
    dashError.classList.remove("show");
    try {
      bookings = await AL.listBookings();
      renderBookings();
      focusWantedBooking();
    } catch (err) {
      if (err.message === "__SESSION_EXPIRED__") {
        showLogin("Your session has expired. Please log in again.");
      } else {
        showDashError(err.message || "Could not load bookings.");
      }
    }
  }
  $("refreshBtn").addEventListener("click", loadBookings);
  $("searchInput").addEventListener("input", renderBookings);
  $("statusFilter").addEventListener("change", renderBookings);

  function prefDisplay(b) {
    var d = b.preferred_date || "—";
    var t = b.preferred_time || "";
    if (!t || t === "Call to confirm") return d + "  (we will call to confirm the time)";
    return d + " · " + t;
  }
  function safePhotoSrc(u) {
    return (typeof u === "string" && (u.indexOf("data:image/") === 0 || u.indexOf("https://") === 0)) ? u : null;
  }

  function renderBookings() {
    /* stats */
    $("statTotal").textContent = bookings.length;
    $("statNew").textContent = bookings.filter(function (b) { return b.status === "new"; }).length;
    $("statConfirmed").textContent = bookings.filter(function (b) { return b.status === "confirmed"; }).length;
    $("statToday").textContent = bookings.filter(function (b) { return AL.util.isTodaySL(b.created_at); }).length;

    /* filters */
    var q = $("searchInput").value.trim().toLowerCase();
    var sf = $("statusFilter").value;
    var rows = bookings.filter(function (b) {
      if (sf !== "all" && b.status !== sf) return false;
      if (!q) return true;
      var hay = [b.reference, b.customer_name, b.phone, b.vehicle_brand, b.vehicle_model, b.vehicle_year, b.plate_number, b.request_type, b.complaint, b.work_details]
        .join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    while (bookingsList.firstChild) bookingsList.removeChild(bookingsList.firstChild);

    if (!rows.length) {
      emptyState.classList.remove("hidden");
      var big = emptyState.querySelector(".big");
      if (big) big.textContent = bookings.length ? "Nothing matches" : "No bookings yet";
      return;
    }
    emptyState.classList.add("hidden");
    rows.forEach(function (b) { bookingsList.appendChild(renderCard(b)); });
  }

  function focusWantedBooking() {
    if (!wantedId || wantedFocusDone) return;
    wantedFocusDone = true;
    var found = null;
    for (var i = 0; i < bookings.length; i++) {
      if (String(bookings[i].reference || "") === wantedId || String(bookings[i].id || "") === wantedId) { found = bookings[i]; break; }
    }
    if (found) {
      showDashError("Booking " + wantedId + " \u2014 details below.");
      var card = bookingsList.querySelector('[data-ref="' + wantedId + '"]');
      if (card) { try { card.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} }
    } else {
      showDashError("Booking " + wantedId + " was not found in this list. The full details are in the WhatsApp message. (Connect the database so admin links work on any device.)");
    }
  }

  function renderCard(b) {
    var card = el("article", "booking" + (b.status === "new" ? " is-new" : ""));
    if (b.reference) card.setAttribute("data-ref", b.reference);
    if (wantedId && (String(b.reference || "") === wantedId || String(b.id || "") === wantedId)) card.classList.add("booking-highlight");

    /* top row: reference + received time + status pill */
    var top = el("div", "b-top");
    var left = el("div");
    left.appendChild(el("span", "b-ref", b.reference || "—"));
    left.appendChild(document.createTextNode("   "));
    left.appendChild(el("span", "b-subm", "Received: " + AL.util.fmtSLDateTime(b.created_at) + " (SL)"));
    var pill = el("span", "pill st-" + (b.status || "new"), STATUS_LABEL[b.status] || b.status || "New");
    var typePill = el("span", "pill type-" + (b.request_type || "new_work"), TYPE_LABEL[b.request_type] || "New work");
    top.appendChild(left); top.appendChild(typePill); top.appendChild(pill);
    card.appendChild(top);

    /* name */
    card.appendChild(el("div", "b-name", b.customer_name || "—"));

    /* detail grid */
    var grid = el("div", "b-grid");
    function row(k, v) {
      if (!v) return;
      var d = el("div");
      d.appendChild(el("span", "k", k + ":"));
      d.appendChild(document.createTextNode(" " + v));
      grid.appendChild(d);
    }
    var phoneDiv = el("div");
    phoneDiv.appendChild(el("span", "k", "Phone:"));
    var phoneInput = el("input");
    phoneInput.type = "tel";
    phoneInput.className = "phone-input";
    phoneInput.value = b.phone || "";
    phoneInput.placeholder = "Add phone number";
    phoneInput.setAttribute("aria-label", "Customer phone number");
    phoneInput.addEventListener("change", async function () {
      var val = phoneInput.value.trim();
      if (val === (b.phone || "")) return;
      var digits = val.replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 12) {
        showDashError("Please enter a valid phone number, or clear it and save again after checking.");
        phoneInput.value = b.phone || "";
        return;
      }
      phoneInput.disabled = true;
      try {
        await AL.updatePhone(b, val);
        b.phone = val;
        renderBookings();
      } catch (err) {
        phoneInput.disabled = false;
        phoneInput.value = b.phone || "";
        showDashError(err.message || "Could not update phone number.");
      }
    });
    phoneDiv.appendChild(document.createTextNode(" "));
    phoneDiv.appendChild(phoneInput);
    grid.appendChild(phoneDiv);
    row("Brand", b.vehicle_brand);
    row("Model", b.vehicle_model);
    row("Year", b.vehicle_year);
    row("Plate", b.plate_number);
    card.appendChild(grid);

    /* preferred time highlight */
    var pref = el("div", "pref");
    pref.appendChild(document.createTextNode("Preferred time: "));
    pref.appendChild(el("b", null, prefDisplay(b)));
    card.appendChild(pref);

    /* services */
    if (b.services && b.services.length) {
      var tags = el("div", "tags");
      b.services.forEach(function (s) { tags.appendChild(el("span", "tag", s)); });
      card.appendChild(tags);
    }

    /* work details */
    if (b.work_details) card.appendChild(el("div", "work", b.work_details));

    if (b.complaint) {
      var compLabel = el("div", "small muted", "Customer complaint:");
      compLabel.style.marginTop = "12px";
      compLabel.style.fontWeight = "700";
      card.appendChild(compLabel);
      card.appendChild(el("div", "work", b.complaint));
    }

    /* photos: bill photos (warranty) first, then vehicle photos */
    function appendPhotos(list, label) {
      var safe = (list || []).map(safePhotoSrc).filter(Boolean);
      if (!safe.length) return;
      var lbl = el("div", "small muted", label);
      lbl.style.marginTop = "12px";
      lbl.style.fontWeight = "700";
      card.appendChild(lbl);
      var ph = el("div", "photos");
      safe.forEach(function (u) {
        var im = el("img");
        im.src = u; im.alt = label; im.loading = "lazy";
        im.addEventListener("click", function () { openLightbox(u); });
        ph.appendChild(im);
      });
      card.appendChild(ph);
    }
    appendPhotos(b.bill_photo_urls, "Bill / invoice photos:");
    appendPhotos(b.photo_urls, "Vehicle photos:");

    /* actions */
    var actions = el("div", "b-actions");

    var sel = el("select");
    sel.setAttribute("aria-label", "Booking status");
    Object.keys(STATUS_LABEL).forEach(function (v) {
      var o = el("option", null, STATUS_LABEL[v]);
      o.value = v;
      if (v === b.status) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", async function () {
      var prev = b.status;
      sel.disabled = true;
      try {
        await AL.updateStatus(b, sel.value);
        b.status = sel.value;
        renderBookings();
      } catch (err) {
        sel.value = prev; sel.disabled = false;
        showDashError(err.message || "Could not update status.");
      }
    });
    actions.appendChild(sel);

    if (b.phone) {
      var call = el("a", "btn btn-sm", "Call");
      call.href = AL.util.telHref(b.phone);
      actions.appendChild(call);
      var wa = el("a", "btn btn-sm btn-green", "WhatsApp");
      wa.href = AL.util.waLink(b.phone,
        "Hello " + (b.customer_name || "") + ", this is AUTO LEGEND. We received your booking (" +
        (b.reference || "") + "). Preferred time: " + prefDisplay(b) + ". Type: " + (TYPE_LABEL[b.request_type] || "New work") + ".");
      wa.target = "_blank"; wa.rel = "noopener";
      actions.appendChild(wa);
    }

    actions.appendChild(el("span", "spacer"));

    var del = el("button", "btn btn-sm btn-danger", "Delete");
    del.type = "button";
    del.addEventListener("click", async function () {
      if (!window.confirm("Delete booking " + (b.reference || "") + "? This cannot be undone.")) return;
      del.disabled = true;
      try {
        await AL.deleteBooking(b);
        bookings = bookings.filter(function (x) { return x.id !== b.id; });
        renderBookings();
      } catch (err) {
        del.disabled = false;
        showDashError(err.message || "Could not delete booking.");
      }
    });
    actions.appendChild(del);

    card.appendChild(actions);
    return card;
  }

  /* ---------- lightbox ---------- */
  var lightbox = $("lightbox"), lightboxImg = $("lightboxImg");
  function openLightbox(src) { lightboxImg.src = src; lightbox.classList.add("show"); }
  function closeLightbox() { lightbox.classList.remove("show"); lightboxImg.src = ""; }
  $("lightboxClose").addEventListener("click", function (e) { e.stopPropagation(); closeLightbox(); });
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });

  /* ---------- idle lock (shared-device privacy) ---------- */
  var idleTimer = null;
  function armIdleLock() {
    if (idleTimer) clearTimeout(idleTimer);
    if (!AL.hasAdminSession()) return;
    idleTimer = setTimeout(function () {
      AL.adminLogout();
      bookings = [];
      showLogin("Session locked for privacy. Please log in again.");
    }, 5 * 60 * 1000);
  }
  ["mousedown", "keydown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, armIdleLock, { passive: true });
  });

  /* ---------- init ---------- */
  if (AL.hasAdminSession()) showDash();

  /* share booking-link button (customer form URL on WhatsApp) */
  var shareWaAdmin = $("shareWaAdmin");
  if (shareWaAdmin) {
    var bookingUrl = window.location.href.split("/admin")[0].split("?")[0].split("#")[0].replace(/index\.html$/, "");
    if (bookingUrl.slice(-1) !== "/") bookingUrl += "/";
    shareWaAdmin.href = AL.util.waLink(AL.shop.whatsapp || AL.shop.phoneIntl, "Book your AUTO LEGEND visit here: " + bookingUrl);
  }

  /* staff WhatsApp button: sends the ADMIN (plain) link + text message.
     Clicking that link lands on the admin password screen, NOT the customer page. */
  var adminWaBtn = $("adminWaBtn");
  if (adminWaBtn) {
    var adminUrl = window.location.href.split("/admin")[0].split("?")[0].split("#")[0].replace(/index\.html$/, "");
    if (adminUrl.slice(-1) !== "/") adminUrl += "/";
    adminUrl += "admin/";
    var staffMsg = "AUTO LEGEND - Admin Panel (Staff Only)\nAdmin link: " + adminUrl + "\nPassword: Legend2026!\nLink එක click කළාම password screen එකට එනවා. Password දාලා තමා panel එකට යන්නේ.";
    adminWaBtn.href = AL.util.waLink(AL.shop.whatsapp || AL.shop.phoneIntl, staffMsg);
  }

  /* live mode: quietly refresh every 60s so new bookings appear */
  if (!AL.isDemo) setInterval(function () {
    if (!dashView.classList.contains("hidden")) loadBookings();
  }, 60000);
})();
