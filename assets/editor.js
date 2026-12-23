(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const poster = $("#poster");
  const frame = $("#frame");
  const status = $("#status");

  const faNumber = value => new Intl.NumberFormat("fa-IR").format(value);
  const posterFormats = {
    feed: { width: 1080, height: 1350, label: "۱۰۸۰ × ۱۳۵۰" },
    story: { width: 1080, height: 1920, label: "۱۰۸۰ × ۱۹۲۰" },
    square: { width: 1080, height: 1080, label: "۱۰۸۰ × ۱۰۸۰" }
  };

  function setStatus(message, kind = "ok") {
    status.textContent = message;
    status.style.color = kind === "error" ? "#a34d3f" : "#327068";
  }

  function applyFormat(format) {
    const formatValue = posterFormats[format] ? format : "feed";
    poster.dataset.format = formatValue;
    poster.style.width = `${posterFormats[formatValue].width}px`;
    poster.style.height = `${posterFormats[formatValue].height}px`;
    frame.style.aspectRatio = `${posterFormats[formatValue].width} / ${posterFormats[formatValue].height}`;
    $("#previewDimensions").textContent = posterFormats[formatValue].label;
    requestAnimationFrame(scalePoster);
  }

  function scalePoster() {
    const rect = frame.getBoundingClientRect();
    if (!rect.width) return;
    const format = poster.dataset.format || "feed";
    const size = posterFormats[format];
    const scale = rect.width / size.width;
    poster.style.transform = `scale(${scale})`;
  }

  function toggleMobilePreview() {
    const app = $(".app");
    const showing = app.classList.toggle("show-preview");
    const button = $("#togglePreview");
    button.setAttribute("aria-pressed", String(showing));
    button.innerHTML = showing
      ? '<span aria-hidden="true">←</span> بازگشت به ویرایش'
      : '<span aria-hidden="true">◉</span> پیش‌نمایش';
    requestAnimationFrame(scalePoster);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindTextFields() {
    $$("[data-field]").forEach(input => {
      const update = () => {
        const key = input.dataset.field;
        if (!input.hidden && key) {
          updatePosterField(key, input.value);
        }
      };
      input.addEventListener("input", update);
      input.addEventListener("change", update);
    });
  }

  function updatePosterField(key, value) {
    if (key === "parking") return;
    if (key === "parkingStatus") {
      updateParking();
      return;
    }
    if (key === "parkingType") {
      $("#parkingTypeOutput").textContent = value;
      return;
    }
    const targets = $$(`[data-bind="${key}"]`);
    if (!targets.length) return;
    targets.forEach(target => {
      target.textContent = value;
    });
  }

  function updateParking() {
    const statusValue = $("#parkingStatus").value;
    const parkingTarget = $('[data-bind="parking"]');
    if (parkingTarget) parkingTarget.textContent = statusValue;
  }

  function updatePrice() {
    const deal = $("#deal").value;
    const saleDeals = ["فروش", "خرید", "پیش‌فروش"];
    const rentDeals = ["رهن کامل", "اجاره", "رهن و اجاره"];
    $("#salePriceFields").hidden = !saleDeals.includes(deal);
    $("#rentPriceFields").hidden = !rentDeals.includes(deal);
    $("#partnershipPriceFields").hidden = deal !== "مشارکت";
    $("#manualPriceField").hidden = !["معاوضه", "سایر موارد"].includes(deal);

    let priceText = "";
    let perMeterText = "";
    if (saleDeals.includes(deal)) {
      const totalInput = $("#totalPrice").value;
      const meterInput = $("#pricePerMeter").value;
      const totalUnit = totalInput ? PropertyPricing.detectUnit(totalInput, "billion") : "billion";
      const meterUnit = meterInput ? PropertyPricing.detectUnit(meterInput, "million") : "million";
      $("#totalPriceUnit").value = totalUnit;
      $("#pricePerMeterUnit").value = meterUnit;
      $("#totalPriceSummary").textContent = totalInput
        ? `معادل: ${PropertyPricing.readableToman(totalInput, totalUnit)}`
        : "واحد فعلی: تومان";
      $("#pricePerMeterSummary").textContent = meterInput
        ? `معادل: ${PropertyPricing.readableToman(meterInput, meterUnit)}`
        : "واحد فعلی: تومان";

      const totalValue = totalInput ? PropertyPricing.parse(totalInput) : 0;
      const meterValue = meterInput ? PropertyPricing.parse(meterInput) : 0;
      if (totalValue) {
        const unitName = totalUnit === "billion" ? "میلیارد" : totalUnit === "million" ? "میلیون" : totalUnit === "trillion" ? "تریلیون" : totalUnit === "thousand" ? "هزار" : "";
        priceText = `${faNumber(totalValue)} ${unitName} تومان`;
      }
      if (meterValue) {
        const unitName = meterUnit === "billion" ? "میلیارد" : meterUnit === "million" ? "میلیون" : meterUnit === "trillion" ? "تریلیون" : meterUnit === "thousand" ? "هزار" : "";
        perMeterText = `${faNumber(meterValue)} ${unitName} تومان / متر مربع`;
      }

      const area = PropertyPricing.parse($("#area").value);
      if (!meterValue && area && totalValue) {
        const totalToman = PropertyPricing.toToman(totalInput, totalUnit);
        const perMeterToman = totalToman / area;
        perMeterText = perMeterToman
          ? `${PropertyPricing.readableToman(perMeterToman, "toman")} / متر مربع`
          : "";
      } else if (!totalValue && meterValue && area) {
        const meterToman = PropertyPricing.toToman(meterInput, meterUnit);
        priceText = `${PropertyPricing.readableToman(meterToman * area, "toman")}`;
      }
    } else if (rentDeals.includes(deal)) {
      const deposit = $("#depositAmount").value;
      const rent = $("#monthlyRent").value;
      const depositUnit = $("#depositUnit").value;
      const rentUnit = $("#monthlyRentUnit").value;
      $("#depositSummary").textContent = deposit ? `معادل: ${PropertyPricing.readableToman(deposit, depositUnit)}` : "واحد فعلی: تومان";
      $("#monthlyRentSummary").textContent = rent ? `معادل: ${PropertyPricing.readableToman(rent, rentUnit)}` : "واحد فعلی: تومان";
      const rentValue = PropertyPricing.parse(rent);
      if (deal === "رهن کامل" || (rentValue === 0 && deposit)) {
        priceText = deposit ? `رهن کامل — ${PropertyPricing.readableToman(deposit, depositUnit)}` : "رهن کامل";
      } else if (deal === "اجاره") {
        priceText = rent ? `اجاره ماهانه — ${PropertyPricing.readableToman(rent, rentUnit)}` : "اجاره";
      } else {
        priceText = [deposit ? `ودیعه ${PropertyPricing.readableToman(deposit, depositUnit)}` : "", rent ? `اجاره ${PropertyPricing.readableToman(rent, rentUnit)}` : ""].filter(Boolean).join("  |  ");
      }
    } else if (deal === "مشارکت") {
      const value = $("#partnershipValue").value;
      const unit = $("#partnershipUnit").value;
      const terms = $("#partnershipTerms").value.trim();
      $("#partnershipSummary").textContent = value ? `معادل: ${PropertyPricing.readableToman(value, unit)}` : "واحد فعلی: تومان";
      priceText = value ? `مشارکت — ${PropertyPricing.readableToman(value, unit)}` : "مشارکت";
      perMeterText = terms ? `شرایط: ${terms}` : "";
    } else {
      priceText = $("#price").value || "قیمت را وارد کنید";
    }

    $('[data-bind="deal"]').textContent = deal;
    $('[data-bind="price"]').textContent = priceText || "قیمت را وارد کنید";
    const perMeterOutput = $("#pricePerMeterOutput");
    perMeterOutput.textContent = perMeterText;
    perMeterOutput.style.display = perMeterText ? "block" : "none";
  }

  function updateCaption() {
    const deal = $("#deal").value;
    const title = $("#listingTitle").value || "ملک جدید";
    const location = $("#location").value || "";
    const code = $("#code").value || "";
    const phone1 = $("#phone1").value || "";
    const phone2 = $("#phone2").value || "";
    const area = $("#area").value || "";
    const rooms = $("#rooms").value || "";
    const phones = [phone1, phone2].filter(Boolean).join(" — ");
    const caption = `🏡 ${title}\n${deal ? `وضعیت: ${deal}` : ""}\n📍 ${location}\n${area ? `🧱 متراژ: ${area} متر مربع\n` : ""}${rooms ? `🛏 تعداد اتاق: ${rooms}\n` : ""}${code ? `کد فایل: ${code}\n` : ""}\nبرای بازدید و اطلاعات بیشتر تماس بگیرید.\n${phones ? `📞 ${phones}` : ""}\n\n${$("#brandName").value || ""}\n#املاک #خرید_ملک #فروش_ملک #مشاور_املاک #ملک`;
    $("#socialCaption").value = caption.trim();
    $("#captionPreview").textContent = `${deal} · ${area ? `${area} متر` : "متراژ وارد نشده"} · کد ${code || "بدون کد"}`;
  }

  function bindAllUpdates() {
    bindTextFields();
    $("#deal").addEventListener("change", () => { updatePrice(); updateCaption(); });
    $$("[data-field]").forEach(input => input.addEventListener("input", () => {
      updatePrice();
      updateCaption();
    }));
    $("#parkingStatus").addEventListener("change", updateParking);
    $("#parkingType").addEventListener("change", () => $("#parkingTypeOutput").textContent = $("#parkingType").value);
  }

  function bindColors() {
    $$("[data-color]").forEach(input => input.addEventListener("input", () => {
      document.documentElement.style.setProperty(`--${input.dataset.color}`, input.value);
      if (input.dataset.color === "paper") document.documentElement.style.setProperty("--paper", input.value);
    }));
  }

  function bindTemplates() {
    $$("[data-template-choice]").forEach(button => button.addEventListener("click", () => {
      $$("[data-template-choice]").forEach(item => item.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      poster.dataset.template = button.dataset.templateChoice;
    }));
  }

  function bindFormat() {
    $("#outputFormat").addEventListener("change", event => applyFormat(event.target.value));
  }

  function bindSocialOptions() {
    $$("[data-social]").forEach(button => button.addEventListener("click", () => {
      $$("[data-social]").forEach(item => {
        item.classList.remove("is-active");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      const mode = button.dataset.social;
      const format = mode === "story" || mode === "reel" ? "story" : mode === "channel" ? "feed" : "square";
      $("#outputFormat").value = format;
      applyFormat(format);
      $("#makeSocialOutput").textContent = mode === "reel" ? "ساخت ویدیو ریلز" : mode === "story" ? "ساخت استوری PNG" : mode === "channel" ? "ساخت خروجی کانال" : "ساخت پست PNG";
    }));
  }

  function readImageFile(file, callback) {
    if (!file || !file.type.startsWith("image/")) {
      setStatus("فایل انتخاب‌شده تصویر نیست.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => callback(reader.result);
    reader.readAsDataURL(file);
  }

  function svgSample(label, colors) {
    const safeLabel = label.replace(/[&<>"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="675"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient></defs><rect width="900" height="675" fill="url(#g)"/><rect x="62" y="70" width="776" height="535" rx="28" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".55" stroke-width="10"/><rect x="110" y="130" width="680" height="390" rx="18" fill="#dfe8e4" fill-opacity=".55"/><rect x="110" y="130" width="680" height="80" fill="#fff" fill-opacity=".12"/><rect x="180" y="210" width="540" height="310" rx="12" fill="#fcfbf7" fill-opacity=".72"/><circle cx="675" cy="225" r="75" fill="#f4b56f" fill-opacity=".45"/><text x="450" y="590" text-anchor="middle" fill="#fff" font-family="Tahoma,Arial" font-size="38" font-weight="700">${safeLabel}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function bindPhotos() {
    let activeSlot = "photo1";
    const dialog = $("#photoSourceDialog");
    const slotNames = { photo1: "عکس بزرگ اصلی", photo2: "عکس فرعی ۱", photo3: "عکس فرعی ۲" };

    $$("[data-photo-slot]").forEach(button => button.addEventListener("click", () => {
      activeSlot = button.dataset.photoSlot;
      $("#photoDialogSlot").textContent = slotNames[activeSlot];
      $("#samplePhotoChoices").hidden = true;
      $("#photoFromSamples").setAttribute("aria-expanded", "false");
      dialog.showModal();
    }));
    $("#photoDialogClose").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    $("#photoFromGallery").addEventListener("click", () => {
      const input = $(`#${activeSlot}`);
      input.removeAttribute("capture");
      input.click();
    });
    $("#photoFromCamera").addEventListener("click", () => {
      const input = $(`#${activeSlot}`);
      input.setAttribute("capture", "environment");
      input.click();
    });
    $("#photoFromSamples").addEventListener("click", event => {
      const panel = $("#samplePhotoChoices");
      panel.hidden = !panel.hidden;
      event.currentTarget.setAttribute("aria-expanded", String(!panel.hidden));
    });

    const samples = [
      ["living-room", "پذیرایی روشن", ["#b9cec7", "#5f8178"]],
      ["kitchen", "آشپزخانهٔ مدرن", ["#b7cbd3", "#547183"]],
      ["bedroom", "اتاق خواب", ["#d3c2a8", "#7e725e"]],
      ["exterior", "نمای ساختمان", ["#9bb4c3", "#3e6074"]]
    ];
    $$(".sample-tile").forEach((tile, index) => {
      const data = samples[index];
      const src = svgSample(data[1], data[2]);
      $("img", tile).src = src;
      tile.addEventListener("click", () => applyPhoto(activeSlot, src, data[1]));
    });

    $$(".photo-file-input").forEach(input => input.addEventListener("change", () => {
      readImageFile(input.files[0], src => applyPhoto(input.id, src, input.files[0].name));
    }));

    function applyPhoto(slot, src, name) {
      const photoBox = $(`#photoBox${slot.replace("photo", "")}`);
      const img = $("img", photoBox);
      img.src = src;
      photoBox.classList.add("has-image");
      const thumb = $(`[data-photo-thumb="${slot}"]`);
      thumb.src = src;
      thumb.hidden = false;
      $(`[data-photo-status="${slot}"]`).textContent = name || "تصویر انتخاب شد";
      if (dialog.open) dialog.close();
      setStatus("عکس انتخاب شد.");
    }
  }

  function bindLogo() {
    $("#chooseLogo").addEventListener("click", () => $("#logoFile").click());
    $("#logoFile").addEventListener("change", event => {
      readImageFile(event.target.files[0], src => {
        $("#brandLogo").src = src;
        setStatus("لوگوی دفتر جایگزین شد.");
      });
    });
  }

  function loadHtml2Canvas() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
      script.onload = () => resolve(window.html2canvas);
      script.onerror = () => reject(new Error("کتابخانهٔ ساخت تصویر بارگذاری نشد."));
      document.head.appendChild(script);
    });
  }

  async function renderPoster() {
    await document.fonts.ready;
    const html2canvas = await loadHtml2Canvas();
    poster.style.transform = "none";
    const canvas = await html2canvas(poster, {
      scale: 1,
      width: poster.offsetWidth,
      height: poster.offsetHeight,
      backgroundColor: null,
      useCORS: true,
      logging: false
    });
    scalePoster();
    return canvas;
  }

  function downloadCanvas(canvas, name) {
    canvas.toBlob(blob => {
      if (!blob) return setStatus("ساخت خروجی ناموفق بود.", "error");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }

  async function downloadPoster() {
    setStatus("در حال ساخت تصویر...");
    try {
      const canvas = await renderPoster();
      const format = poster.dataset.format || "feed";
      downloadCanvas(canvas, `listing-${$("#code").value || "file"}-${format}.png`);
      setStatus("تصویر PNG آماده شد.");
    } catch (error) {
      setStatus(error.message || "ساخت تصویر ممکن نشد.", "error");
    }
  }

  async function makeReel() {
    setStatus("در حال ساخت ویدیو ریلز...");
    const progress = $("#videoProgress");
    const bar = $("b", progress);
    progress.style.display = "block";
    bar.style.width = "0";
    try {
      const posterCanvas = await renderPoster();
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 7000000 });
      const chunks = [];
      recorder.ondataavailable = event => event.data.size && chunks.push(event.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `listing-${$("#code").value || "file"}-reel.webm`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        progress.style.display = "none";
        setStatus("ویدیو ریلز آماده شد.");
      };
      recorder.start();
      const duration = 6000;
      const start = performance.now();
      await new Promise(resolve => {
        function draw(now) {
          const elapsed = now - start;
          const t = Math.min(elapsed / duration, 1);
          ctx.fillStyle = "#184880";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const scale = 0.92 + t * 0.08;
          const targetW = posterCanvas.width * scale;
          const targetH = posterCanvas.height * scale;
          const x = (canvas.width - targetW) / 2;
          const y = (canvas.height - targetH) / 2;
          ctx.drawImage(posterCanvas, x, y, targetW, targetH);
          bar.style.width = `${Math.round(t * 100)}%`;
          if (t < 1) requestAnimationFrame(draw);
          else resolve();
        }
        requestAnimationFrame(draw);
      });
      recorder.stop();
    } catch (error) {
      progress.style.display = "none";
      setStatus(error.message || "ساخت ویدیو ممکن نشد.", "error");
    }
  }

  function bindActions() {
    $("#download").addEventListener("click", downloadPoster);
    $("#makeSocialOutput").addEventListener("click", async () => {
      const mode = $(".social-card.is-active").dataset.social;
      if (mode === "reel") await makeReel();
      else await downloadPoster();
    });
    $("#copyCaption").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText($("#socialCaption").value);
        setStatus("کپشن کپی شد.");
      } catch {
        $("#socialCaption").select();
        document.execCommand("copy");
        setStatus("کپشن کپی شد.");
      }
    });
    $("#reset").addEventListener("click", () => window.location.reload());
    $("#togglePreview").addEventListener("click", toggleMobilePreview);
  }

  function init() {
    applyFormat("feed");
    bindAllUpdates();
    bindColors();
    bindTemplates();
    bindFormat();
    bindSocialOptions();
    bindPhotos();
    bindLogo();
    bindActions();
    updateParking();
    updatePrice();
    updateCaption();
    window.addEventListener("resize", scalePoster);
  }

  init();
})();
