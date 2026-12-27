/* AUTO LEGEND booking - public form logic */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $("bookingForm");
  var errorBox = $("errorBox");
  var submitBtn = $("submitBtn");
  var MAX_PHOTOS = 5;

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
          if (!blob) { reject(new Error("Could not read photo: " + file.name)); return; }
          var reader = new FileReader();
          reader.onload = function () { resolve({ blob: blob, dataUrl: reader.result, name: file.name }); };
          reader.onerror = function () { reject(new Error("Could not read photo: " + file.name)); };
          reader.readAsDataURL(blob);
        }, "image/jpeg", 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Could not open photo: " + file.name)); };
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
      ? photos.length + " photo(s) attached — tap Send booking to finish."
      : "";
  }

  async function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    var images = files.filter(function (f) {
      return f.type.indexOf("image/") === 0 || /\.(heic|heif)$/i.test(f.name);
    });
    if (files.length && !images.length) { showError("You can upload photos only."); return; }
    if (photos.length + images.length > MAX_PHOTOS) {
      showError("Maximum " + MAX_PHOTOS + " photos. Remove a photo first.");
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
    var services = Array.prototype.map.call(
      document.querySelectorAll("#servicesGroup input:checked"),
      function (c) { return c.value; }
    );

    var phoneDigits = phone.replace(/\D/g, "");
    if (!name) { showError("Please enter your full name."); $("customerName").focus(); return; }
    if (phoneDigits.length < 9 || phoneDigits.length > 12) { showError("Please enter a valid mobile / WhatsApp number (e.g. 071 123 4567)."); $("phone").focus(); return; }
    if (!brand) { showError("Please select your vehicle brand."); $("vehicleBrand").focus(); return; }
    if (!model) { showError("Please enter the vehicle model (e.g. Aqua, Vezel, Premio)."); $("vehicleModel").focus(); return; }
    if (year && (!/^\d{4}$/.test(year) || +year < 1980 || +year > 2100)) { showError("Please enter a valid year (e.g. 2018), or leave it blank."); $("vehicleYear").focus(); return; }
    if (!date) { showError("Please pick the date you can come."); $("preferredDate").focus(); return; }
    if (!services.length) { showError("Please select the work you need (at least one)."); return; }
    if (!details) { showError("Please tell us about the work you need."); $("workDetails").focus(); return; }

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
      work_details: details
    };

    submitBtn.disabled = true;
    var oldText = submitBtn.textContent;
    submitBtn.textContent = "Sending...";
    try {
      var booking = await AL.createBooking(meta, photos);
      $("sumRef").textContent = booking.reference;
      $("sumName").textContent = booking.customer_name;
      $("sumVehicle").textContent = [booking.vehicle_brand, booking.vehicle_model, booking.vehicle_year].filter(Boolean).join(" ") + (booking.plate_number ? " (" + booking.plate_number + ")" : "");
      $("sumWhen").textContent = booking.preferred_date + " · " +
        (booking.preferred_time === "Call to confirm" ? "We will call to confirm" : booking.preferred_time);
      $("sumServices").textContent = (booking.services || []).join(", ");
      $("waShopBtn").href = AL.util.waLink(AL.shop.whatsapp,
        "Hello AUTO LEGEND, I just sent a booking (" + booking.reference + "). " +
        "Name: " + booking.customer_name + ", Vehicle: " + [booking.vehicle_brand, booking.vehicle_model].filter(Boolean).join(" ") +
        ", Preferred: " + booking.preferred_date + " " + booking.preferred_time + ".");

      form.style.display = "none";
      var success = $("successView");
      success.classList.add("show");
      success.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      showError(err.message || "Could not send your booking. Please try again.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = oldText;
    }
  });

  $("newBookingBtn").addEventListener("click", function () {
    form.reset();
    toggleOtherBrand();
    photos = []; renderPhotos();
    if (window.AL) $("preferredDate").min = AL.util.slDateString(new Date());
    $("successView").classList.remove("show");
    form.style.display = "";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  renderPhotos();
})();
