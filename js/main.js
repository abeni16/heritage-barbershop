/* Heritage Barber Shop — interactions */
(() => {
  "use strict";

  const PHONE = "251911482467";             // booking line (WhatsApp / SMS / call)
  const OPEN_H = 7, CLOSE_H = 22;           // 7 AM – 10 PM, every day
  const SLOT_STEP = 30;                     // minutes
  const DAYS_AHEAD = 14;
  const T = window.I18N;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  let lang = "en";
  const state = { service: null, date: null, time: null };

  /* ---------- helpers ---------- */
  const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  const t = (key) => get(T[lang], key) ?? get(T.en, key) ?? "";
  // Current time in Addis Ababa (UTC+3), as a Date whose local fields read as Addis time
  const addisNow = () => { const n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() + 180) * 60000); };
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmt12 = (h, m) => `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
  // Ethiopian local clock: hour count restarts at 6 AM / 6 PM
  const localClock = (h, m) => {
    const L = T[lang].localTime; if (!L) return "";
    const eh = ((h - 6 + 24) % 12) || 12;
    const part = h >= 6 && h < 12 ? L.morning : h >= 12 && h < 18 ? L.day : L.night;
    return `${part} ${eh}:${pad(m)}`;
  };

  /* ---------- i18n ---------- */
  function applyLang(next, animate = true) {
    if (!T[next]) next = "en";
    const swap = () => {
      lang = next;
      document.documentElement.lang = next;
      document.title = t("meta.title");
      $('meta[name="description"]').setAttribute("content", t("meta.desc"));
      $$("[data-i18n]").forEach((el) => { const v = t(el.dataset.i18n); if (v) el.textContent = v; });
      $$("[data-i18n-html]").forEach((el) => { const v = t(el.dataset.i18nHtml); if (v) el.innerHTML = v; });
      $$("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
      $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === next)));
      movePill();
      buildDays(); buildSlots(); updateSummary(); updateStatus();
      try { localStorage.setItem("hb-lang", next); } catch (e) {}
      const url = new URL(location.href); url.searchParams.set("lang", next); history.replaceState(null, "", url);
      document.body.classList.remove("i18n-fade");
    };
    if (animate && !reduceMotion) { document.body.classList.add("i18n-fade"); setTimeout(swap, 220); } else swap();
  }
  function movePill() {
    const btn = $(`.lang button[data-lang="${lang}"]`), pill = $(".lang__pill");
    if (!btn || !pill) return;
    pill.style.width = btn.offsetWidth + "px";
    pill.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
  }
  $$(".lang button").forEach((b) => b.addEventListener("click", () => { if (b.dataset.lang !== lang) applyLang(b.dataset.lang); }));
  window.addEventListener("resize", movePill);

  /* ---------- open / closed status ---------- */
  function updateStatus() {
    const el = $("#status"); if (!el) return;
    const h = addisNow().getHours();
    const open = h >= OPEN_H && h < CLOSE_H;
    el.classList.toggle("is-open", open);
    $(".status__text", el).textContent = open ? t("status.open") : t("status.closed");
  }
  setInterval(updateStatus, 60000);

  /* ---------- preloader / intro ---------- */
  const startedAt = performance.now();
  function finishIntro() {
    const wait = Math.max(0, 1500 - (performance.now() - startedAt));
    setTimeout(() => {
      $("#preloader")?.classList.add("is-done");
      document.body.classList.remove("is-loading");
      setTimeout(() => document.body.classList.add("is-ready"), 250);
    }, reduceMotion ? 0 : wait);
  }
  document.body.classList.add("is-loading");
  if (document.readyState === "complete") finishIntro(); else window.addEventListener("load", finishIntro, { once: true });
  setTimeout(finishIntro, 3500); // safety net on slow networks

  /* ---------- header, progress, dock, active nav ---------- */
  const header = $("#header"), progress = $("#progress"), dock = $("#dock");
  let lastY = 0;
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle("is-scrolled", y > 30);
    header.classList.toggle("is-hidden", y > 500 && y > lastY && !document.body.classList.contains("menu-open"));
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    const bookRect = $("#book").getBoundingClientRect();
    const inBook = bookRect.top < innerHeight * .6 && bookRect.bottom > innerHeight * .4;
    dock?.classList.toggle("is-show", y > innerHeight * .6 && !inBook);
    lastY = y;
  }

  const navLinks = $$(".nav a");
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => sectionObs.observe(s));

  /* ---------- parallax ---------- */
  const parallaxEls = reduceMotion ? [] : $$("[data-parallax]");
  function parallax() {
    parallaxEls.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const speed = parseFloat(el.dataset.parallax);
      const offset = (r.top + r.height / 2 - innerHeight / 2) * -speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { onScroll(); parallax(); ticking = false; });
  }, { passive: true });
  onScroll(); parallax();

  /* ---------- reveal on scroll (with auto stagger) ---------- */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("is-in");
      revealObs.unobserve(el);
      setTimeout(() => el.style.removeProperty("--d"), 1600); // keep hover snappy afterwards
    });
  }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
  // siblings revealed together get a small cascading delay
  $$("[data-reveal], .reveal-img").forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute("data-reveal"));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
    if (el.classList.contains("reveal-img")) {
      // a fully clipped element never "intersects", so watch its container instead
      const o = new IntersectionObserver((en) => {
        if (!en[0].isIntersecting) return;
        el.classList.add("is-in"); o.disconnect();
      }, { threshold: 0.1 });
      o.observe(el.parentElement);
    } else revealObs.observe(el);
  });

  /* ---------- counters ---------- */
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, end = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0);
      const dur = reduceMotion ? 0 : 1800, t0 = performance.now();
      const tick = (now) => {
        const p = dur ? Math.min(1, (now - t0) / dur) : 1;
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = (end * eased).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      countObs.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => countObs.observe(el));

  /* ---------- lazy map ---------- */
  const mapFrame = $(".map iframe");
  if (mapFrame) {
    new IntersectionObserver((entries, o) => {
      if (entries[0].isIntersecting) { mapFrame.src = mapFrame.dataset.src; o.disconnect(); }
    }, { rootMargin: "400px" }).observe(mapFrame);
  }

  /* ---------- mobile menu ---------- */
  const burger = $("#burger"), menu = $("#mobile-menu");
  function toggleMenu(open) {
    const isOpen = open ?? !menu.classList.contains("is-open");
    menu.classList.toggle("is-open", isOpen);
    burger.setAttribute("aria-expanded", String(isOpen));
    menu.setAttribute("aria-hidden", String(!isOpen));
    document.body.classList.toggle("menu-open", isOpen);
  }
  burger.addEventListener("click", () => toggleMenu());
  $$("a", menu).forEach((a) => a.addEventListener("click", () => toggleMenu(false)));

  /* ---------- cursor, magnetic buttons, card tilt (desktop only) ---------- */
  if (finePointer && !reduceMotion) {
    const cursor = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring");
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`; cursor.classList.remove("is-hidden"); }, { passive: true });
    document.addEventListener("mouseleave", () => cursor.classList.add("is-hidden"));
    (function loop() { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`; requestAnimationFrame(loop); })();
    document.addEventListener("mouseover", (e) => cursor.classList.toggle("is-hover", !!e.target.closest("a, button, label, input, textarea")));

    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.25, y = (e.clientY - r.top - r.height / 2) * 0.35;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
    });

    $$(".card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        if (!card.classList.contains("is-in")) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", px * 100 + "%");
        card.style.setProperty("--my", py * 100 + "%");
        card.style.transform = `rotateX(${(0.5 - py) * 8}deg) rotateY(${(px - 0.5) * 10}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });

    // framed certificates: tilt with a moving glass reflection
    $$(".cert").forEach((cert) => {
      const frame = $(".cert__frame", cert);
      cert.addEventListener("mousemove", (e) => {
        const r = cert.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        frame.style.setProperty("--gx", px * 100 + "%");
        frame.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 9}deg) rotateY(${(px - 0.5) * 11}deg) scale(1.02)`;
      });
      cert.addEventListener("mouseleave", () => { frame.style.transform = ""; });
    });

    // hero photos drift with the pointer
    const layers = $$("[data-depth]");
    $(".hero").addEventListener("mousemove", (e) => {
      const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => { l.style.translate = `${(-dx * l.dataset.depth).toFixed(1)}px ${(-dy * l.dataset.depth).toFixed(1)}px`; });
    }, { passive: true });
  }

  /* ---------- gallery lightbox ---------- */
  const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $(".lightbox__cap");
  const bento = $(".bento"), shots = $$(".bento__item"), certs = $$(".cert");
  let lbGroup = shots, lbIndex = 0, lbFrom = null;
  function openLB(i, group = lbGroup) {
    lbGroup = group;
    lbIndex = (i + group.length) % group.length;
    const it = group[lbIndex], cap = it.dataset.cap;
    lbImg.src = it.dataset.full; lbImg.alt = $("img", it).alt;
    lbCap.innerHTML = "";
    if (cap) [["b", "t"], ["span", "d"]].forEach(([tag, key]) => { const n = document.createElement(tag); n.textContent = t(`${cap}.${key}`); lbCap.append(n); });
    const count = document.createElement("small"); count.textContent = `${lbIndex + 1} / ${group.length}`; lbCap.append(count);
    if (!lb.hidden) return;
    lbFrom = document.activeElement;
    lb.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add("is-open")));
    $(".lightbox__close").focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
  }
  function closeLB() { lb.classList.remove("is-open"); setTimeout(() => { lb.hidden = true; }, 350); document.body.style.overflow = ""; lbFrom?.focus({ preventScroll: true }); }
  shots.forEach((it) => it.addEventListener("click", () => { const vis = shots.filter((s) => !s.hidden); openLB(vis.indexOf(it), vis); }));
  const team = $$(".team__photo");
  team.forEach((it, i) => it.addEventListener("click", () => openLB(i, team)));
  certs.forEach((it, i) => it.addEventListener("click", () => openLB(i, certs)));

  /* gallery filter */
  const filterBtns = $$(".filters button");
  filterBtns.forEach((btn) => btn.addEventListener("click", () => {
    const cat = btn.dataset.filter;
    const run = () => {
      filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      shots.forEach((s) => { s.hidden = cat !== "all" && s.dataset.cat !== cat; s.classList.add("is-in"); });
      bento.dataset.view = cat;
    };
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(run); else run();
  }));
  shots.forEach((s, i) => { s.style.viewTransitionName = `shot-${i}`; });

  $(".lightbox__close").addEventListener("click", closeLB);
  $(".lightbox__prev").addEventListener("click", () => openLB(lbIndex - 1));
  $(".lightbox__next").addEventListener("click", () => openLB(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lightbox__fig")) closeLB(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!lb.hidden) closeLB(); if (menu.classList.contains("is-open")) toggleMenu(false); }
    if (lb.hidden) return;
    if (e.key === "ArrowLeft") openLB(lbIndex - 1);
    if (e.key === "ArrowRight") openLB(lbIndex + 1);
  });
  let touchX = 0;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) openLB(lbIndex + (dx < 0 ? 1 : -1)); });

  /* =========================================================
     Booking
     ========================================================= */
  const form = $("#booking"), daysEl = $("#days"), slotsEl = $("#slots"), errEl = $("#bookError");

  function firstBookableDay() {
    const now = addisNow();
    const lastSlot = (CLOSE_H * 60) - SLOT_STEP;
    if (now.getHours() * 60 + now.getMinutes() > lastSlot - 15) now.setDate(now.getDate() + 1);
    now.setHours(0, 0, 0, 0);
    return now;
  }

  function buildDays() {
    const start = firstBookableDay(), today = addisNow(); today.setHours(0, 0, 0, 0);
    const L = T[lang];
    daysEl.innerHTML = "";
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const diff = Math.round((d - today) / 86400000);
      const top = diff === 0 ? t("book.today") : diff === 1 ? t("book.tomorrow") : L.days[d.getDay()];
      const id = ymd(d);
      const label = document.createElement("label");
      label.className = "day";
      label.innerHTML = `<input type="radio" name="date" value="${id}"><span><small>${top}</small><b>${d.getDate()}</b><em>${L.months[d.getMonth()]}</em></span>`;
      const input = $("input", label);
      if (state.date === id) input.checked = true;
      input.addEventListener("change", () => { state.date = id; state.time = null; buildSlots(); updateSummary(); });
      daysEl.appendChild(label);
    }
    if (!state.date || !$(`input[value="${state.date}"]`, daysEl)) {
      const first = $("input", daysEl); first.checked = true; state.date = first.value;
    }
  }

  function buildSlots() {
    slotsEl.innerHTML = "";
    const now = addisNow();
    const isToday = state.date === ymd(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    let available = 0;
    for (let m = OPEN_H * 60; m < CLOSE_H * 60; m += SLOT_STEP) {
      const h = Math.floor(m / 60), mm = m % 60, val = `${pad(h)}:${pad(mm)}`;
      const disabled = isToday && m < nowMin + 15;
      if (!disabled) available++;
      const lc = localClock(h, mm);
      const label = document.createElement("label");
      label.className = "slot";
      label.innerHTML = `<input type="radio" name="time" value="${val}" ${disabled ? "disabled" : ""}><span>${fmt12(h, mm)}${lc ? `<small>${lc}</small>` : ""}</span>`;
      const input = $("input", label);
      if (state.time === val && !disabled) input.checked = true;
      input.addEventListener("change", () => { state.time = val; updateSummary(); clearError(); });
      slotsEl.appendChild(label);
    }
    if (!available) slotsEl.innerHTML = `<p class="slots__empty">${t("book.noSlots")}</p>`;
  }

  $$(".days__nav").forEach((b) => b.addEventListener("click", () => daysEl.scrollBy({ left: +b.dataset.dir * 260, behavior: "smooth" })));

  function dateLabel() {
    if (!state.date) return "";
    const [y, mo, d] = state.date.split("-").map(Number);
    const dt = new Date(y, mo - 1, d), L = T[lang];
    return `${L.daysLong[dt.getDay()]}, ${d} ${L.months[mo - 1]} ${y}`;
  }
  function timeLabel() {
    if (!state.time) return "";
    const [h, m] = state.time.split(":").map(Number), lc = localClock(h, m);
    return fmt12(h, m) + (lc ? ` (${lc})` : "");
  }
  function setSum(id, val) {
    const el = $(id), v = val || "—";
    if (el.textContent !== v) { el.textContent = v; el.classList.toggle("is-set", !!val); if (val) { el.classList.remove("is-set"); void el.offsetWidth; el.classList.add("is-set"); } }
  }
  function updateSummary() {
    setSum("#sumService", state.service ? t(`svc.${state.service}.t`) : "");
    setSum("#sumDate", dateLabel());
    setSum("#sumTime", timeLabel());
    updateProgress();
  }
  function updateProgress() {
    const F = form.elements;
    const done = [!!state.service, !!state.date, !!state.time, !!F.name.value.trim() && F.phone.value.replace(/\D/g, "").length >= 9];
    $$(".bprog i").forEach((el, i) => el.classList.toggle("is-done", done[i]));
    $$(".step", form).forEach((el, i) => el.classList.toggle("is-done", done[i]));
  }

  $$('input[name="service"]', form).forEach((inp) => inp.addEventListener("change", () => { state.service = inp.value; updateSummary(); clearError(); }));

  // "Book this" buttons on service cards
  $$("[data-pick]").forEach((btn) => btn.addEventListener("click", () => {
    const inp = $(`input[name="service"][value="${btn.dataset.pick}"]`, form);
    inp.checked = true; state.service = inp.value; updateSummary(); clearError();
    $("#book").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }));

  function showError(msg) {
    errEl.textContent = msg;
    const tk = $(".ticket"); tk.classList.remove("shake"); void tk.offsetWidth; tk.classList.add("shake");
  }
  function clearError() { errEl.textContent = ""; }

  function validate() {
    const F = form.elements, name = F.name.value.trim(), phone = F.phone.value.trim();
    F.name.classList.toggle("is-invalid", !name);
    F.phone.classList.toggle("is-invalid", phone.replace(/\D/g, "").length < 9);
    if (!state.service) { showError(t("book.errService")); $("#svcPick").scrollIntoView({ behavior: "smooth", block: "center" }); return null; }
    if (!state.date || !state.time) { showError(t("book.errTime")); slotsEl.scrollIntoView({ behavior: "smooth", block: "center" }); return null; }
    if (!name || phone.replace(/\D/g, "").length < 9) { showError(t("book.errDetails")); (name ? F.phone : F.name).focus(); return null; }
    clearError();
    const notes = F.notes.value.trim();
    return t("book.msg")
      .replace("{service}", t(`svc.${state.service}.t`))
      .replace("{date}", dateLabel())
      .replace("{time}", timeLabel())
      .replace("{name}", name)
      .replace("{phone}", phone)
      .replace("{notes}", notes ? t("book.msgNotes").replace("{notes}", notes) : "");
  }

  let toastTimer;
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.classList.add("is-show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-show"), 3800);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const msg = validate(); if (!msg) return;
    toast(t("book.sent"));
    window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  });
  $("#smsBtn").addEventListener("click", () => {
    const msg = validate(); if (!msg) return;
    toast(t("book.sentSms"));
    const sep = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "&" : "?";
    location.href = `sms:+${PHONE}${sep}body=${encodeURIComponent(msg)}`;
  });
  $$(".field input").forEach((i) => i.addEventListener("input", () => { i.classList.remove("is-invalid"); clearError(); updateProgress(); }));

  /* ---------- init ---------- */
  $("#year").textContent = new Date().getFullYear();
  const urlLang = new URLSearchParams(location.search).get("lang");
  let saved = null; try { saved = localStorage.getItem("hb-lang"); } catch (e) {}
  const browser = (navigator.language || "en").slice(0, 2);
  applyLang(urlLang || saved || (T[browser] ? browser : "en"), false);
  if (document.fonts?.ready) document.fonts.ready.then(movePill);
})();
