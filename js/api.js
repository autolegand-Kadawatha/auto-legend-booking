/* AUTO LEGEND booking - data layer (shared by public form + admin)
 *
 * Two modes, decided by js/config.js:
 *  - Supabase connected (live): bookings + photos stored in Supabase
 *    (free tier, no server). Admin login uses Supabase Auth.
 *  - WhatsApp mode (final GitHub-only): submissionMode "whatsapp" and
 *    no Supabase keys. The form opens WhatsApp to the shop with the
 *    booking message; a copy is also kept in this browser localStorage
 *    so the admin panel can show same-device submissions and tests.
 */
(function () {
  var cfg = window.AL_CONFIG || {};
  var shop = cfg.shop || {};
  var SB = (cfg.supabaseUrl || "").replace(/\/$/, "");
  var hasSupabase = !!(SB && cfg.supabaseAnonKey);
  var isDemo = !hasSupabase;
  var isWhatsApp = !hasSupabase && cfg.submissionMode === "whatsapp";

  var LS_KEY = "al_bookings_v1";
  var SS_TOKEN = "al_sb_access";
  var SS_DEMO = "al_admin_demo";

  /* ---------------- helpers ---------------- */
  function utilPhoneIntl(phone) {
    var d = String(phone || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.indexOf("94") === 0) return d;                 // already 94xxxxxxxxx
    if (d.charAt(0) === "0") return "94" + d.slice(1);     // 07x -> 947x
    return d;
  }
  function fmtSLDateTime(iso) {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Colombo", day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true
      }).format(new Date(iso));
    } catch (e) { return iso || ""; }
  }
  function slDateString(dateObj) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(dateObj);
  }
  function isTodaySL(iso) { return slDateString(new Date(iso)) === slDateString(new Date()); }
  function genReference() {
    var p = Date.now().toString(36).toUpperCase().slice(-4);
    var r = Math.random().toString(36).slice(2, 5).toUpperCase();
    return "AL-" + p + r;
  }
  async function sha256Hex(text) {
    if (!window.crypto || !crypto.subtle) throw new Error("A secure (HTTPS) connection is needed to check the password.");
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  /* ---------------- demo (localStorage) ---------------- */
  function demoAll() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch (e) { return []; }
  }
  function demoSave(list) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(list)); }
    catch (e) { throw new Error("Demo mode storage is full. Try fewer or smaller photos (this will not happen once Supabase is connected)."); }
  }

  /* ---------------- supabase ---------------- */
  function sbToken() { return sessionStorage.getItem(SS_TOKEN) || cfg.supabaseAnonKey; }
  function sbHeaders(extra) {
    var h = { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + sbToken() };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  async function sbUploadPhoto(reference, i, blob) {
    var rnd = Math.random().toString(36).slice(2, 8);
    var path = reference + "/" + Date.now() + "-" + i + "-" + rnd + ".jpg";
    var res = await fetch(SB + "/storage/v1/object/vehicle-photos/" + path, {
      method: "POST",
      headers: sbHeaders({ "Content-Type": "image/jpeg", "x-upsert": "false" }),
      body: blob
    });
    if (!res.ok) throw new Error("Photo upload failed (status " + res.status + ").");
    return SB + "/storage/v1/object/public/vehicle-photos/" + path;
  }

  /* ---------------- public API ---------------- */
  async function createBooking(meta, photos, billPhotos) {
    photos = photos || [];
    billPhotos = billPhotos || [];
    if (isDemo) {
      var b = Object.assign({}, meta, {
        id: meta.reference + "-" + Date.now(),
        photo_urls: photos.map(function (p) { return p.dataUrl; }).filter(Boolean),
        bill_photo_urls: billPhotos.map(function (p) { return p.dataUrl; }).filter(Boolean),
        status: "new",
        created_at: new Date().toISOString()
      });
      var list = demoAll(); list.unshift(b); demoSave(list);
      return b;
    }
    var urls = [];
    for (var i = 0; i < photos.length; i++) urls.push(await sbUploadPhoto(meta.reference, i, photos[i].blob));
    var billUrls = [];
    for (var j = 0; j < billPhotos.length; j++) billUrls.push(await sbUploadPhoto(meta.reference, "bill" + j, billPhotos[j].blob));
    var row = Object.assign({}, meta, { photo_urls: urls, bill_photo_urls: billUrls, status: "new" });
    var res = await fetch(SB + "/rest/v1/bookings", {
      method: "POST",
      headers: sbHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(row)
    });
    if (!res.ok) throw new Error("Could not save your booking (status " + res.status + ").");
    var data = await res.json().catch(function () { return null; });
    if (data && data[0]) return data[0];
    return Object.assign({}, row, { created_at: new Date().toISOString() });
  }

  function hasAdminSession() {
    return isDemo ? sessionStorage.getItem(SS_DEMO) === "1" : !!sessionStorage.getItem(SS_TOKEN);
  }
  async function adminLogin(email, password) {
    if (isDemo) {
      var h = await sha256Hex(password || "");
      if (h === (cfg.demoPasswordHash || "").toLowerCase()) {
        sessionStorage.setItem(SS_DEMO, "1"); return true;
      }
      throw new Error("Incorrect password. Please try again.");
    }
    var res = await fetch(SB + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.msg || "Login failed. Please check your email and password.");
    }
    sessionStorage.setItem(SS_TOKEN, data.access_token);
    return true;
  }
  function adminLogout() {
    sessionStorage.removeItem(SS_TOKEN);
    sessionStorage.removeItem(SS_DEMO);
  }

  async function listBookings() {
    if (isDemo) {
      return demoAll().slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
    }
    var res = await fetch(SB + "/rest/v1/bookings?select=*&order=created_at.desc", { headers: sbHeaders() });
    if (res.status === 401) { adminLogout(); throw new Error("__SESSION_EXPIRED__"); }
    if (!res.ok) throw new Error("Could not load bookings (status " + res.status + ").");
    return await res.json();
  }

  async function updateStatus(booking, status) {
    if (isDemo) {
      var list = demoAll();
      for (var i = 0; i < list.length; i++) if (list[i].id === booking.id) list[i].status = status;
      demoSave(list); return;
    }
    var res = await fetch(SB + "/rest/v1/bookings?id=eq." + encodeURIComponent(booking.id), {
      method: "PATCH",
      headers: sbHeaders({ "Content-Type": "application/json", Prefer: "return=minimal" }),
      body: JSON.stringify({ status: status })
    });
    if (!res.ok) throw new Error("Could not update status (status " + res.status + ").");
  }

  async function updatePhone(booking, phone) {
    if (isDemo) {
      var list = demoAll();
      for (var i = 0; i < list.length; i++) if (list[i].id === booking.id) list[i].phone = phone;
      demoSave(list); return;
    }
    var res = await fetch(SB + "/rest/v1/bookings?id=eq." + encodeURIComponent(booking.id), {
      method: "PATCH",
      headers: sbHeaders({ "Content-Type": "application/json", Prefer: "return=minimal" }),
      body: JSON.stringify({ phone: phone })
    });
    if (!res.ok) throw new Error("Could not update phone number (status " + res.status + ").");
  }

  async function deleteBooking(booking) {
    if (isDemo) {
      demoSave(demoAll().filter(function (b) { return b.id !== booking.id; })); return;
    }
    var res = await fetch(SB + "/rest/v1/bookings?id=eq." + encodeURIComponent(booking.id), {
      method: "DELETE", headers: sbHeaders()
    });
    if (!res.ok) throw new Error("Could not delete booking (status " + res.status + ").");
  }

  window.AL = {
    cfg: cfg, shop: shop, isDemo: isDemo, isWhatsApp: isWhatsApp,
    createBooking: createBooking,
    hasAdminSession: hasAdminSession,
    adminLogin: adminLogin,
    adminLogout: adminLogout,
    listBookings: listBookings,
    updateStatus: updateStatus,
    updatePhone: updatePhone,
    deleteBooking: deleteBooking,
    util: {
      phoneIntl: utilPhoneIntl,
      telHref: function (p) { return "tel:+" + utilPhoneIntl(p); },
      waLink: function (p, text) {
        var u = "https://wa.me/" + utilPhoneIntl(p);
        return text ? u + "?text=" + encodeURIComponent(text) : u;
      },
      fmtSLDateTime: fmtSLDateTime,
      slDateString: slDateString,
      isTodaySL: isTodaySL,
      genReference: genReference,
      sha256Hex: sha256Hex
    }
  };
})();
