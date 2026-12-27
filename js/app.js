/* AUTO LEGEND booking - public form logic */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $("bookingForm");
  var errorBox = $("errorBox");
  var submitBtn = $("submitBtn");
  var MAX_PHOTOS = 5;
  var t = function (key, params) { return window.ALI18N ? ALI18N.t(key, params) : key; };

  /* ---------- Sri Lanka clock (Asia/Colombo) ---------- */
  var clockEl = $("slTimePublic");
  function tickClock() {
    if (!clockEl) return;
    clockEl.textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    }).format(new Date());
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- demo notice ---------- */
  if (window.AL && AL.isDemo) $("demoNote").style.display = "block";

  /* ---------- date min = today (Sri Lanka) ---------- */
  var dateInput = $("preferredDate");
  if (window.AL) dateInput.min = AL.util.slDateString(new Date());

  /* ---------- time slots 9:00 AM - 6:30 PM ---------- */
  var timeSelect = $("preferredTime");
  (function fillSlots() {
    for (var mins = 9 * 60; mins <= 18 * 60 + 30; mins += 30) {
      var h24 = Math.floor(mins / 60), m = mins % 60;
      var suffix = h24 >= 12 ? "PM" : "AM";
      var h12 = h24 > 12 ? h24 - 12 : h24;
      var label = String(h12).padStart(2, "0") + ":" + String(m).padStart(2, "0") + " " + suffix;
      var opt = document.createElement("option");
      opt.value = label; opt.textContent = label;
      timeSelect.appendChild(opt);
    }
  })();

  /* ---------- brand "Other" free-text toggle ---------- */
  var brandSelect = $("vehicleBrand");
  var otherBrandField = $("otherBrandField");
  function toggleOtherBrand() {
    otherBrandField.style.display = brandSelect.value === "Other" ? "" : "none";
  }
  brandSelect.addEventListener("change", toggleOtherBrand);
  toggleOtherBrand();

  /* ---------- photos: compress, preview, remove ---------- */
  var photoInput = $("photoInput");
  var photoPreview = $("photoPreview");
  var photoCount = $("photoCount");
  var dropzone = $("dropzone");
  var photos = []; // {blob, dataUrl, name}

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1280;
        var w = img.naturalWidth, h = img.naturalHeight;
        var scale = Math.min(1, max / Math.max(w, h));
        var cw = Math.round(w * scale), ch = Math.round(h * scale);
        var canvas = document.createElement("canvas");
        canvas.width = cw; canvas.height = ch;
        canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          if (!blob) { reject(new Error(t("errReadPhoto", { name: file.name }))); return; }
          var reader = new FileReader();
          reader.onload = function () { resolve({ blob: blob, dataUrl: reader.result, name: file.name }); };
          reader.onerror = function () { reject(new Error(t("errReadPhoto", { name: file.name }))); };
          reader.readAsDataURL(blob);
        }, "image/jpeg", 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error(t("errOpenPhoto", { name: file.name }))); };
      img.src = url;
    });
  }

  function renderPhotos() {
    photoPreview.innerHTML = "";
    photos.forEach(function (p, idx) {
      var div = document.createElement("div");
      div.className = "thumb";
      var im = document.createElement("img");
      im.src = p.dataUrl; im.alt = "Vehicle photo " + (idx + 1);
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "rm"; btn.textContent = "×";
      btn.setAttribute("aria-label", "Remove photo");
      btn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        photos.splice(idx, 1); renderPhotos();
      });
      div.appendChild(im); div.appendChild(btn);
      photoPreview.appendChild(div);
    });
    photoCount.textContent = photos.length
      ? t("photosAttached", { n: photos.length })
      : "";
  }

  async function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    var images = files.filter(function (f) {
      return f.type.indexOf("image/") === 0 || /\.(heic|heif)$/i.test(f.name);
    });
    if (files.length && !images.length) { showError(t("errPhotosOnly")); return; }
    if (photos.length + images.length > MAX_PHOTOS) {
      showError(t("errMaxPhotos", { max: MAX_PHOTOS }));
      images = images.slice(0, MAX_PHOTOS - photos.length);
    }
    for (var i = 0; i < images.length; i++) {
      try { photos.push(await compressImage(images[i])); }
      catch (e) { showError(e.message); }
    }
    renderPhotos();
  }

  photoInput.addEventListener("change", function () { addFiles(photoInput.files); photoInput.value = ""; });
  ["dragenter", "dragover"].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add("drag"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.remove("drag"); });
  });
  dropzone.addEventListener("drop", function (e) { addFiles(e.dataTransfer.files); });
  /* ---------- bill photos (warranty claims) ---------- */
  var billPhotoInput = $("billPhotoInput");
  var billPhotoPreview = $("billPhotoPreview");
  var billPhotoCount = $("billPhotoCount");
  var billDropzone = $("billDropzone");
  var billPhotos = [];
  var MAX_BILL_PHOTOS = 3;

  function renderBillPhotos() {
    billPhotoPreview.innerHTML = "";
    billPhotos.forEach(function (p, idx) {
      var div = document.createElement("div");
      div.className = "thumb";
      var im = document.createElement("img");
      im.src = p.dataUrl; im.alt = "Bill photo " + (idx + 1);
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "rm"; btn.textContent = "×";
      btn.setAttribute("aria-label", "Remove bill photo");
      btn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        billPhotos.splice(idx, 1); renderBillPhotos();
      });
      div.appendChild(im); div.appendChild(btn);
      billPhotoPreview.appendChild(div);
    });
    billPhotoCount.textContent = billPhotos.length
      ? t("billAttached", { n: billPhotos.length })
      : "";
  }

  async function addBillFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    var images = files.filter(function (f) {
      return f.type.indexOf("image/") === 0 || /\.(heic|heif)$/i.test(f.name);
    });
    if (files.length && !images.length) { showError(t("errPhotosOnly")); return; }
    if (billPhotos.length + images.length > MAX_BILL_PHOTOS) {
      showError(t("errMaxBill", { max: MAX_BILL_PHOTOS }));
      images = images.slice(0, MAX_BILL_PHOTOS - billPhotos.length);
    }
    for (var i = 0; i < images.length; i++) {
      try { billPhotos.push(await compressImage(images[i])); }
      catch (e) { showError(e.message); }
    }
    renderBillPhotos();
  }

  billPhotoInput.addEventListener("change", function () { addBillFiles(billPhotoInput.files); billPhotoInput.value = ""; });
  ["dragenter", "dragover"].forEach(function (ev) {
    billDropzone.addEventListener(ev, function (e) { e.preventDefault(); billDropzone.classList.add("drag"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    billDropzone.addEventListener(ev, function (e) { e.preventDefault(); billDropzone.classList.remove("drag"); });
  });
  billDropzone.addEventListener("drop", function (e) { addBillFiles(e.dataTransfer.files); });


  /* ---------- request type toggle (new work / warranty claim) ---------- */
  var warrantyPanel = $("warrantyPanel");
  function currentRequestType() {
    var sel = document.querySelector('input[name="request_type"]:checked');
    return sel ? sel.value : "new_work";
  }
  function syncRequestType() {
    warrantyPanel.hidden = currentRequestType() !== "warranty_claim";
  }
  document.querySelectorAll('input[name="request_type"]').forEach(function (r) {
    r.addEventListener("change", syncRequestType);
  });
  syncRequestType();


  /* ---------- submit ---------- */
  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.add("show");
    errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function hideError() { errorBox.classList.remove("show"); errorBox.textContent = ""; }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideError();
    var name = $("customerName").value.trim();
    var phone = $("phone").value.trim();
    var brandRaw = $("vehicleBrand").value;
    var brand = brandRaw === "Other" ? $("otherBrand").value.trim() : brandRaw;
    var model = $("vehicleModel").value.trim();
    var year = $("vehicleYear").value.trim();
    var plate = $("plateNumber").value.trim().toUpperCase();
    var date = $("preferredDate").value;
    var time = $("preferredTime").value;
    var details = $("workDetails").value.trim();
    var requestType = currentRequestType();
    var isWarranty = requestType === "warranty_claim";
    var complaint = isWarranty ? $("complaint").value.trim() : "";
    var services = Array.prototype.map.call(
      document.querySelectorAll("#servicesGroup input:checked"),
      function (c) { return c.value; }
    );

    var phoneDigits = phone.replace(/\D/g, "");
    if (!name) { showError(t("errName")); $("customerName").focus(); return; }
    if (phoneDigits.length < 9 || phoneDigits.length > 12) { showError(t("errPhone")); $("phone").focus(); return; }
    if (!brand) { showError(t("errBrand")); $("vehicleBrand").focus(); return; }
    if (!model) { showError(t("errModel")); $("vehicleModel").focus(); return; }
    if (year && (!/^\d{4}$/.test(year) || +year < 1980 || +year > 2100)) { showError(t("errYear")); $("vehicleYear").focus(); return; }
    if (!date) { showError(t("errDate")); $("preferredDate").focus(); return; }
    if (!services.length) { showError(t("errServices")); return; }
    if (!details) { showError(t("errDetails")); $("workDetails").focus(); return; }
    if (isWarranty && !complaint) { showError(t("errComplaint")); $("complaint").focus(); return; }

    var meta = {
      reference: AL.util.genReference(),
      customer_name: name,
      phone: phone,
      vehicle_brand: brand,
      vehicle_model: model,
      vehicle_year: year || null,
      plate_number: plate || null,
      preferred_date: date,
      preferred_time: time,
      services: services,
      work_details: details,
      request_type: requestType,
      complaint: complaint || null
    };

    submitBtn.disabled = true;
    var oldText = submitBtn.textContent;
    submitBtn.textContent = t("sending");
    var waWin = null;
    try {
      waWin = window.open("", "_blank"); /* hold the popup slot while saving (DB upload can take a few seconds) */
    } catch (e) { /* popup blocked: the success-screen WhatsApp button below is the fallback */ }
    try {
      var booking = await AL.createBooking(meta, photos, isWarranty ? billPhotos : []);
      var siteBase = (window.location.origin + window.location.pathname).replace(/index\.html$/, "");
      if (siteBase.slice(-1) !== "/") siteBase += "/";
      var waMsg = t("waBookingMsg", {
        ref: booking.reference,
        adminLink: siteBase + "admin/?id=" + encodeURIComponent(booking.reference),
        type: booking.request_type === "warranty_claim" ? t("typeWarranty") : t("typeNewWork"),
        name: booking.customer_name, phone: booking.phone,
        vehicle: [booking.vehicle_brand, booking.vehicle_model, booking.vehicle_year].filter(Boolean).join(" "),
        plate: booking.plate_number || "-",
        date: booking.preferred_date, time: booking.preferred_time,
        services: (booking.services || []).join(", "), work: booking.work_details,
        complaint: booking.complaint || "-",
        vehiclePhotos: photos.length,
        billPhotos: isWarranty ? billPhotos.length : 0
      });
      var waBookingUrl = AL.util.waLink(AL.shop.whatsapp, waMsg);
      if (waWin && !waWin.closed) { waWin.location.href = waBookingUrl; }
      else { window.open(waBookingUrl, "_blank"); }
      $("sumRef").textContent = booking.reference;
      $("sumType").textContent = booking.request_type === "warranty_claim" ? t("typeWarranty") : t("typeNewWork");
      $("sumName").textContent = booking.customer_name;
      $("sumVehicle").textContent = [booking.vehicle_brand, booking.vehicle_model, booking.vehicle_year].filter(Boolean).join(" ") + (booking.plate_number ? " (" + booking.plate_number + ")" : "");
      $("sumWhen").textContent = booking.preferred_date + " · " +
        (booking.preferred_time === "Call to confirm" ? t("callToConfirmShort") : booking.preferred_time);
      $("sumServices").textContent = (booking.services || []).join(", ");
      $("waShopBtn").href = AL.util.waLink(AL.shop.whatsapp,
        t("waShopMsg", { ref: booking.reference, name: booking.customer_name, vehicle: [booking.vehicle_brand, booking.vehicle_model].filter(Boolean).join(" "), date: booking.preferred_date, time: booking.preferred_time, type: booking.request_type === "warranty_claim" ? t("typeWarranty") : t("typeNewWork") }));
      if (waBookingUrl) {
        $("waShopBtn").href = waBookingUrl;
        $("successSub").textContent = t("successSubWa");
      }

      form.style.display = "none";
      var success = $("successView");
      success.classList.add("show");
      success.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      if (waWin && !waWin.closed) { try { waWin.close(); } catch (e) {} }
      showError(err.message || t("errSend"));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = oldText;
    }
  });

  $("newBookingBtn").addEventListener("click", function () {
    form.reset();
    toggleOtherBrand();
    syncRequestType();
    photos = []; renderPhotos();
    billPhotos = []; renderBillPhotos();
    if (window.AL) $("preferredDate").min = AL.util.slDateString(new Date());
    $("successView").classList.remove("show");
    form.style.display = "";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.querySelectorAll(".admin-only-trigger").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sec = $("adminSection");
      if (!sec) return;
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () {
        var pw = $("loginPassword");
        var loginView = $("loginView");
        if (pw && loginView && !loginView.classList.contains("hidden")) {
          try { pw.focus({ preventScroll: true }); } catch (e) { pw.focus(); }
        }
      }, 450);
    });
  });

  document.querySelectorAll(".share-wa-btn").forEach(function (a) {
    var custBase = (window.location.origin + window.location.pathname).replace(/index\.html$/, "");
    if (custBase.slice(-1) !== "/") custBase += "/";
    a.href = AL.util.waLink(AL.shop.whatsapp || AL.shop.phoneIntl, t("shareMsg") + " " + custBase);
    a.target = "_blank"; a.rel = "noopener";
  });

  renderPhotos();
  renderBillPhotos();
  document.addEventListener("al-lang-changed", function () { renderPhotos(); renderBillPhotos(); });
})();
