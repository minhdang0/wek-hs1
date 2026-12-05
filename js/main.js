// Thiệp cưới wek-hs1
// Toàn bộ dữ liệu nằm ở assets/data/wedding.json (khuôn mẫu chung trong SKILL.md).
// Không ghi tên, ngày, địa chỉ, ảnh... vào file này — chỉ sửa file JSON.

(function () {
  "use strict";

  let weddingData = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = () => typeof window.gsap !== "undefined";

  /* ---------- Chiều cao màn hình ổn định trên mobile ---------- */
  (function setAppHeight() {
    let lastW = 0;
    const apply = () => {
      if (innerWidth === lastW) return;
      lastW = innerWidth;
      document.documentElement.style.setProperty("--app-h", innerHeight + "px");
    };
    apply();
    addEventListener("resize", apply);
    addEventListener("orientationchange", () => {
      lastW = 0;
      setTimeout(apply, 300);
    });
  })();

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);

  /* =========================================================
     NẠP DỮ LIỆU
     ========================================================= */
  async function loadWeddingData() {
    const res = await fetch("./assets/data/wedding.json");
    if (!res.ok) throw new Error("Máy chủ trả về mã lỗi " + res.status + ".");
    weddingData = await res.json();

    const ev = weddingData.event;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ev.date || "");
    if (!m) throw new Error("event.date không hợp lệ (cần YYYY-MM-DD).");
    const [, y, mo, d] = m;
    const pad = (n) => String(n).padStart(2, "0");

    const weekday = new Date(`${ev.date}T12:00:00+07:00`)
      .toLocaleDateString("vi-VN", { weekday: "long", timeZone: "Asia/Ho_Chi_Minh" })
      .replace(/(^|\s)\S/g, (c) => c.toUpperCase());

    ev.weekday = weekday;
    ev.day = pad(Number(d));
    ev.month = "Tháng " + Number(mo);
    ev.year = y;
    ev.dateHuman = `${Number(d)} tháng ${Number(mo)}, ${y}`;
    weddingData.couple.dateDisplay = `${pad(d)} · ${pad(mo)} · ${y}`;
    weddingData.couple.dateCompact = `${pad(d)}.${pad(mo)}.${y}`;

    const values = {
      groom: weddingData.couple.groom.name,
      bride: weddingData.couple.bride.name,
      dateCompact: weddingData.couple.dateCompact,
      dateHuman: ev.dateHuman,
      venue: ev.venue || "",
      city: ev.city || "",
    };
    const render = (t) =>
      String(t || "").replace(/\{(\w+)\}/g, (all, k) => (k in values ? values[k] : all));
    weddingData.site.title = render(weddingData.site.title);
    weddingData.site.description = render(weddingData.site.description);
  }

  function getValue(path) {
    return path.split(".").reduce((v, k) => (v == null ? undefined : v[k]), weddingData);
  }

  /* =========================================================
     GẮN DỮ LIỆU VÀO HTML
     ========================================================= */
  function bindData() {
    $$("[data-wedding]").forEach((el) => {
      const v = getValue(el.dataset.wedding);
      if (typeof v === "string" || typeof v === "number") el.textContent = v;
      else console.error("Không tìm thấy dữ liệu:", el.dataset.wedding);
    });
    $$("[data-wedding-content]").forEach((el) => {
      const v = getValue(el.dataset.weddingContent);
      if (typeof v === "string") el.setAttribute("content", v);
    });
    $$("[data-wedding-src]").forEach((el) => {
      const v = getValue(el.dataset.weddingSrc);
      if (typeof v === "string" && v) el.src = v;
      else console.error("Đường dẫn ảnh/âm thanh không hợp lệ:", el.dataset.weddingSrc);
    });
    $$("[data-wedding-alt]").forEach((el) => {
      const v = getValue(el.dataset.weddingAlt);
      if (typeof v === "string") el.alt = v;
    });
    $$("[data-wedding-lines]").forEach((el) => {
      const lines = getValue(el.dataset.weddingLines);
      if (!Array.isArray(lines)) return;
      el.replaceChildren();
      lines.forEach((line, i) => {
        if (i) el.appendChild(document.createElement("br"));
        el.appendChild(document.createTextNode(line));
      });
    });
    $$("[data-wedding-schedule]").forEach((el) => {
      const item = weddingData.event.schedule[Number(el.dataset.weddingSchedule)];
      if (item) el.textContent = item.time;
    });

    // Tên khách mời từ link ?to=Tên
    const guest = new URLSearchParams(location.search).get("to");
    if (guest) $("#gate-guest").textContent = guest.replace(/[<>]/g, "").slice(0, 60);
  }

  /* =========================================================
     DỰNG CÁC PHẦN ĐỘNG
     ========================================================= */
  const el = (tag, cls, attrs = {}) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    Object.entries(attrs).forEach(([k, v]) => (n[k] = v));
    return n;
  };

  function buildHero() {
    const wrap = $("#hero-slides");
    const slides = weddingData.images.heroSlides || [];
    slides.forEach((s, i) => {
      const fig = el("figure", "hero-slide" + (i === 0 ? " is-active" : ""));
      const img = el("img", "", { src: s.src, alt: s.alt || "" });
      if (i === 0) img.fetchPriority = "high";
      fig.appendChild(img);
      wrap.appendChild(fig);
    });
  }

  function startHeroSlideshow() {
    const slides = $$(".hero-slide");
    if (slides.length < 2) return;
    let i = 0;
    setInterval(() => {
      slides[i].classList.remove("is-active");
      i = (i + 1) % slides.length;
      slides[i].classList.add("is-active");
    }, 5200);
  }

  function buildSchedule() {
    const box = $("#schedule");
    weddingData.event.schedule.slice(1).forEach((s) => {
      const item = el("div", "schedule-item");
      item.append(el("p", "label", { textContent: s.label }), el("p", "schedule-time", { textContent: s.time }));
      box.appendChild(item);
    });
  }

  function buildVenue() {
    const loc = (weddingData.locations || [])[0];
    if (!loc) return;
    $("#venue-name").textContent = loc.label;
    $("#venue-addr").textContent = loc.address;
    const q = encodeURIComponent(loc.address);
    $("#venue-map").src = `https://www.google.com/maps?q=${q}&output=embed`;
    $("#venue-link").href = loc.mapUrl || `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  /* =========================================================
     CỔNG — phong bì: con dấu sáp tan, 4 vạt giấy lần lượt mở ra
     ========================================================= */
  function setupGate(onReveal, onDone) {
    const gate = $("#gate");
    const seal = $("#gate-seal");
    let opened = false;

    function finish() {
      gate.remove();
      document.body.classList.remove("is-locked");
      onDone();
    }

    function open() {
      if (opened) return;
      opened = true;
      gate.classList.add("is-opening");

      const unlock = $("#unlock-sound");
      if (unlock) {
        unlock.currentTime = 0;
        unlock.play().catch(() => {});
      }
      setTimeout(() => playMusic(), 1000);

      if (!hasGsap() || reduceMotion) {
        gate.classList.add("is-unfolding");
        setTimeout(onReveal, 600);
        setTimeout(finish, reduceMotion ? 50 : 1900);
        return;
      }

      const flapOpen = (sel, props, at) =>
        tl
          .to(sel, { ...props, duration: 1.25, ease: "power2.inOut" }, at)
          .to(sel, { opacity: 0, duration: 0.45, ease: "power1.in" }, at + 0.75);

      const tl = gsap.timeline({ onComplete: finish });
      // con dấu sáng lên, nhấn xuống rồi bật tan
      tl.to(".wax-glow", { opacity: 1, scale: 1.8, duration: 0.5, ease: "power2.out" })
        .to(".wax-body", { scale: 0.92, duration: 0.18, ease: "power2.in" }, 0)
        .to(".wax-body", { scale: 1.1, duration: 0.25, ease: "power2.out" }, 0.18)
        .to(seal, { scale: 0.2, opacity: 0, rotate: -40, duration: 0.45, ease: "back.in(1.8)" }, 0.45)
        .to([".env-text", ".gate-hint"], { opacity: 0, y: (i) => (i === 0 ? -10 : 10), duration: 0.5, ease: "power2.in" }, 0.35)
        .add(onReveal, 1.2);

      // vạt trên mở trước, rồi vạt dưới, cuối cùng hai vạt bên
      flapOpen(".flap--top", { rotateX: 165 }, 0.85);
      flapOpen(".flap--bottom", { rotateX: -165 }, 1.15);
      flapOpen(".flap--left", { rotateY: -165 }, 1.45);
      flapOpen(".flap--right", { rotateY: 165 }, 1.55);
    }

    seal.addEventListener("click", open);

    if (hasGsap() && !reduceMotion) {
      gsap.from(".flap--top", { yPercent: -4, duration: 1.3, ease: "power3.out" });
      gsap.from(".flap--bottom", { yPercent: 4, duration: 1.3, ease: "power3.out" });
      gsap.from(seal, { scale: 0.4, opacity: 0, duration: 0.9, delay: 0.7, ease: "back.out(1.8)" });
      gsap.from(".env-text", { opacity: 0, y: 14, duration: 1, delay: 0.9, stagger: 0.15, ease: "power3.out" });
    }
  }

  /* =========================================================
     NHẠC
     ========================================================= */
  const music = () => $("#bg-music");
  const musicBtn = () => $("#music-toggle");

  function syncMusicButton() {
    const on = !music().paused;
    musicBtn().setAttribute("aria-pressed", String(on));
    musicBtn().setAttribute("aria-label", on ? "Tắt nhạc" : "Bật nhạc");
  }

  function playMusic() {
    const a = music();
    if (!a || !a.src) return;
    a.play().catch(() => {});
  }

  function setupMusic() {
    const a = music();
    a.addEventListener("play", syncMusicButton);
    a.addEventListener("pause", syncMusicButton);
    musicBtn().addEventListener("click", () => (a.paused ? playMusic() : a.pause()));
  }

  /* =========================================================
     ALBUM — dải ảnh dọc chạy vòng; ảnh ở giữa dải thành ảnh nền
     Chuyển động: GSAP ticker + làm mượt theo hàm mũ,
     ảnh nền chuyển cảnh bằng GSAP.
     ========================================================= */
  function setupReel() {
    const photos = (weddingData.images.gallery || []).filter(Boolean);
    const n = photos.length;
    if (!n) return;

    const reel = $("#reel");
    const strip = $("#reel-strip");
    const track = $("#reel-track");
    const bg = $("#reel-bg");
    const pad = (v) => String(v).padStart(2, "0");
    const G = hasGsap() ? gsap : null;

    // Ngày kiểu "19 / DEC / 26"
    const [y, m] = weddingData.event.date.split("-");
    const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    $("#reel-month").textContent = MONTHS[Number(m) - 1];
    $("#reel-year").textContent = y.slice(2);
    $("#reel-total").textContent = pad(n);

    const bgImgs = photos.map((src, i) =>
      bg.appendChild(el("img", "", { src, alt: "", loading: i < 2 ? "eager" : "lazy", decoding: "async" })),
    );
    const items = photos.map((src, i) => {
      const item = el("div", "reel-item");
      const inner = el("div", "reel-item-inner");
      inner.appendChild(el("img", "", { src, alt: "Ảnh cưới " + (i + 1), loading: "lazy", draggable: false }));
      item.appendChild(inner);
      track.appendChild(item);
      return item;
    });
    const setY = items.map((it) => (G ? G.quickSetter(it, "y", "px") : (v) => (it.style.transform = `translate3d(0,${v}px,0)`)));

    let itemH = 180;
    let pos = 0; // vị trí đang hiển thị (đơn vị: ảnh)
    let goal = 0; // vị trí cần tới — pos đuổi theo goal thật mượt
    let active = -1;
    let dragging = false;
    let pausedUntil = 0;
    let visible = false;
    let wheelTimer = null;
    const AUTO_SPEED = reduceMotion ? 0 : 0.14; // ảnh / giây
    const FOLLOW = reduceMotion ? 60 : 9; // độ "bám" của pos theo goal

    const mod = (v) => ((v % n) + n) % n;
    const wrapD = (d) => {
      d = mod(d);
      return d >= n / 2 ? d - n : d;
    };

    function measure() {
      itemH = Math.round(strip.clientWidth * 1.42);
      strip.style.setProperty("--reel-item-h", itemH + "px");
      items.forEach((it) => (it.style.height = itemH + "px"));
    }

    function showBg(i, prev) {
      const img = bgImgs[i];
      img.loading = "eager";
      bgImgs[mod(i + 1)].loading = "eager";
      bgImgs[mod(i - 1)].loading = "eager";
      if (G) {
        G.killTweensOf(img);
        G.set(img, { zIndex: 2 });
        G.fromTo(img, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.1, ease: "power2.out" });
        G.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 9, ease: "none" });
        if (prev >= 0) {
          const old = bgImgs[prev];
          G.set(old, { zIndex: 1 });
          G.to(old, { autoAlpha: 0, duration: 1.1, delay: 0.15, ease: "power1.inOut" });
        }
      } else {
        img.style.opacity = "1";
        img.style.visibility = "visible";
        if (prev >= 0) bgImgs[prev].style.opacity = "0";
      }
    }

    function setActive(i) {
      if (i === active) return;
      const prev = active;
      if (prev >= 0) items[prev].classList.remove("is-active", "glow-1");
      active = i;
      items[i].classList.add("is-active", "glow-1");
      $("#reel-index").textContent = pad(i + 1);
      showBg(i, prev);
    }

    function render() {
      const center = strip.clientHeight / 2 - itemH / 2;
      for (let i = 0; i < n; i++) setY[i](center + wrapD(i - pos) * itemH);
      setActive(mod(Math.round(pos)));
    }

    function update(dtSec) {
      if (!dragging && performance.now() > pausedUntil) goal += AUTO_SPEED * dtSec;
      pos += (goal - pos) * (1 - Math.exp(-dtSec * FOLLOW));
      render();
    }

    // Vòng lặp: dùng gsap.ticker (đồng bộ với các tween khác), chỉ chạy khi album trong tầm nhìn
    const onTick = (time, deltaMs) => update(Math.min(0.05, deltaMs / 1000));
    let rafId = 0;
    let lastT = 0;
    const rafLoop = (t) => {
      update(Math.min(0.05, (t - lastT) / 1000 || 0));
      lastT = t;
      rafId = requestAnimationFrame(rafLoop);
    };
    function start() {
      if (G) G.ticker.add(onTick);
      else rafId = requestAnimationFrame((t) => ((lastT = t), rafLoop(t)));
    }
    function stop() {
      if (G) G.ticker.remove(onTick);
      else cancelAnimationFrame(rafId);
    }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting === visible) return;
      visible = e.isIntersecting;
      visible ? start() : stop();
    }).observe(reel);

    const pause = () => (pausedUntil = performance.now() + 3500);

    // Kéo dải ảnh
    let startY = 0;
    let startGoal = 0;
    let lastY = 0;
    let lastMoveT = 0;
    let vel = 0;
    let moved = false;
    strip.addEventListener("pointerdown", (e) => {
      dragging = true;
      moved = false;
      vel = 0;
      startY = lastY = e.clientY;
      startGoal = goal = pos; // bắt ngay tại chỗ đang hiển thị
      lastMoveT = performance.now();
      strip.setPointerCapture(e.pointerId);
    });
    strip.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const now = performance.now();
      if (Math.abs(e.clientY - startY) > 5) moved = true;
      goal = startGoal - (e.clientY - startY) / itemH;
      const v = (-(e.clientY - lastY) / itemH) * (1000 / Math.max(1, now - lastMoveT));
      vel = vel * 0.6 + v * 0.4; // làm mượt vận tốc
      lastY = e.clientY;
      lastMoveT = now;
    });
    const release = (e) => {
      if (!dragging) return;
      dragging = false;
      pause();
      if (!moved) {
        // chạm vào một ảnh → đưa ảnh đó vào giữa
        const rect = strip.getBoundingClientRect();
        goal = Math.round(pos + (e.clientY - rect.top - rect.height / 2) / itemH);
        return;
      }
      // thả tay: trôi theo đà rồi dừng đúng một ảnh
      const fling = Math.max(-4, Math.min(4, vel * 0.35));
      goal = Math.round(goal + fling);
    };
    strip.addEventListener("pointerup", release);
    strip.addEventListener("pointercancel", release);

    // Cuộn chuột / touchpad trên dải ảnh
    strip.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        goal += (e.deltaY / itemH) * 0.7;
        pause();
        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(() => (goal = Math.round(goal)), 160);
      },
      { passive: false },
    );

    // Chạm ảnh nền → xem phóng to
    bg.addEventListener("click", () => openLightbox(photos, active));

    // Sao lấp lánh quanh ảnh đang ở giữa dải
    if (!reduceMotion) {
      setInterval(() => {
        if (visible && active >= 0) spawnStar(items[active].firstChild);
      }, 220);
    }

    measure();
    render();
    addEventListener("resize", () => {
      measure();
      render();
    });
  }

  /* =========================================================
     SAO LẤP LÁNH + VIỀN SÁNG QUANH ẢNH GALLERY (hiệu ứng gốc)
     ========================================================= */
  const SPARK_SYMBOLS = ["✦", "✧", "★", "☆", "✩", "✫", "✬", "✭", "✮", "❀", "✿", "❁", "❈", "❉", "•", "◦"];

  function spawnStar(item) {
    if (item.querySelectorAll(".star-spark").length >= 14) return;
    const s = el("span", "star-spark", { textContent: SPARK_SYMBOLS[(Math.random() * SPARK_SYMBOLS.length) | 0] });
    s.style.left = 5 + Math.random() * 90 + "%";
    s.style.top = 5 + Math.random() * 90 + "%";
    const ang = Math.random() * Math.PI * 2;
    const r = 35 + Math.random() * 45;
    s.style.setProperty("--sx", Math.cos(ang) * r + "px");
    s.style.setProperty("--sy", Math.sin(ang) * r - 15 + "px");
    s.style.setProperty("--sr", (Math.random() - 0.5) * 270 + "deg");
    const d = 1.2 + Math.random() * 1.2;
    s.style.animationDuration = d + "s";
    s.style.fontSize = 11 + Math.random() * 12 + "px";
    item.appendChild(s);
    setTimeout(() => s.remove(), d * 1000 + 80);
  }

  /* =========================================================
     KHÓI MỜ QUANH ẢNH THƯ NGỎ (hiệu ứng gốc, tông đỏ rượu)
     ========================================================= */
  function setupSmoke() {
    if (reduceMotion) return;
    $$(".smoke-canvas").forEach((canvas) => {
      const ctx = canvas.getContext("2d");
      const parts = [];
      let visible = false;
      let frame = 0;
      const resize = () => {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
      };
      resize();
      addEventListener("resize", resize);
      new IntersectionObserver(([e]) => {
        const was = visible;
        visible = e.isIntersecting;
        if (visible && !was) requestAnimationFrame(draw);
      }).observe(canvas);

      function spawn() {
        const W = canvas.width;
        const H = canvas.height;
        const edge = Math.random();
        let x, y;
        if (edge < 0.6) {
          x = W * (0.05 + Math.random() * 0.9);
          y = H * (0.72 + Math.random() * 0.18);
        } else if (edge < 0.8) {
          x = W * (0.02 + Math.random() * 0.14);
          y = H * (0.35 + Math.random() * 0.55);
        } else {
          x = W * (0.84 + Math.random() * 0.14);
          y = H * (0.35 + Math.random() * 0.55);
        }
        parts.push({
          x, y,
          vx: (Math.random() - 0.5) * 0.55,
          vy: -(0.32 + Math.random() * 0.58),
          r: 12 + Math.random() * 20,
          a: 0,
          max: 0.2 + Math.random() * 0.22,
          life: 0,
          maxLife: 160 + Math.random() * 150,
          w: Math.random() * Math.PI * 2,
          ws: 0.007 + Math.random() * 0.013,
          g: 0.1 + Math.random() * 0.11,
        });
      }

      function draw() {
        if (!visible) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (frame++ % 20 === 0) spawn();
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.life++;
          p.w += p.ws;
          p.x += p.vx + Math.sin(p.w) * 0.52;
          p.y += p.vy;
          p.r += p.g;
          p.a = p.life < 35 ? (p.life / 35) * p.max : p.life > p.maxLife - 70 ? ((p.maxLife - p.life) / 70) * p.max : p.max;
          if (p.life >= p.maxLife) {
            parts.splice(i, 1);
            continue;
          }
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          grad.addColorStop(0, `rgba(107,42,44,${p.a * 0.6})`);
          grad.addColorStop(0.3, `rgba(142,58,64,${p.a * 0.4})`);
          grad.addColorStop(0.65, `rgba(184,145,74,${p.a * 0.18})`);
          grad.addColorStop(1, "rgba(212,170,167,0)");
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.r, p.r * 1.45, Math.sin(p.w) * 0.38, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        }
        requestAnimationFrame(draw);
      }
    });
  }

  /* =========================================================
     BONG BÓNG BAY LÊN TỪ CON DẤU HỶ (hiệu ứng gốc)
     ========================================================= */
  function setupSealBubbles() {
    const box = $("#seal-container");
    if (!box || reduceMotion) return;
    let timer = null;
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (!e.isIntersecting) return;
      timer = setInterval(() => {
        const b = el("span", "seal-bubble");
        const s = Math.random() * 9 + 5;
        b.style.width = b.style.height = s + "px";
        b.style.left = Math.random() * 60 + 20 + "%";
        b.style.bottom = "28%";
        b.style.animationDuration = Math.random() * 1.8 + 3 + "s";
        box.appendChild(b);
        setTimeout(() => b.remove(), 5200);
      }, 160);
    }).observe(box);
  }

  /* =========================================================
     LIGHTBOX
     ========================================================= */
  let lbList = [];
  let lbIndex = 0;

  function openLightbox(list, i) {
    lbList = list;
    lbIndex = i;
    $("#lightbox-img").src = lbList[lbIndex];
    $("#lightbox").hidden = false;
  }

  function setupLightbox() {
    const lb = $("#lightbox");
    lb.addEventListener("click", (e) => {
      const step = e.target.closest("[data-step]");
      if (step) {
        lbIndex = (lbIndex + Number(step.dataset.step) + lbList.length) % lbList.length;
        $("#lightbox-img").src = lbList[lbIndex];
        return;
      }
      if (e.target === lb || e.target.closest("[data-close]")) lb.hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") lb.hidden = true;
      if (e.key === "ArrowRight") lb.querySelector(".next").click();
      if (e.key === "ArrowLeft") lb.querySelector(".prev").click();
    });
  }

  /* =========================================================
     ĐẾM NGƯỢC
     ========================================================= */
  function setupCountdown() {
    $$("[data-countdown-image]").forEach((img) => {
      const src = (weddingData.images.countdown || [])[Number(img.dataset.countdownImage)];
      if (src) img.src = src;
    });

    const { date, countdownTime } = weddingData.event;
    const target = new Date(`${date}T${countdownTime || "00:00"}:00+07:00`).getTime();
    const units = {
      days: $('[data-unit="days"]'),
      hours: $('[data-unit="hours"]'),
      minutes: $('[data-unit="minutes"]'),
      seconds: $('[data-unit="seconds"]'),
    };
    const pad = (n) => String(n).padStart(2, "0");

    function set(node, value) {
      if (node.textContent === value) return;
      node.textContent = value;
      if (hasGsap() && !reduceMotion) gsap.fromTo(node, { yPercent: -40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power2.out" });
    }

    function tick() {
      let diff = Math.max(0, target - Date.now());
      const s = Math.floor(diff / 1000);
      set(units.days, pad(Math.floor(s / 86400)));
      set(units.hours, pad(Math.floor((s % 86400) / 3600)));
      set(units.minutes, pad(Math.floor((s % 3600) / 60)));
      set(units.seconds, pad(s % 60));
      if (diff === 0) {
        $("#countdown-note").textContent = "Cảm ơn bạn đã cùng chúng mình đi qua ngày trọng đại.";
        clearInterval(timer);
      }
    }
    const timer = setInterval(tick, 1000);
    tick();
  }

  /* =========================================================
     MODAL · TOAST
     ========================================================= */
  function openModal(m) {
    m.hidden = false;
    const focusable = m.querySelector("button, [href], input");
    if (focusable) focusable.focus();
    if (hasGsap() && !reduceMotion) gsap.fromTo(m.querySelector(".modal-card"), { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" });
  }

  function setupModals() {
    $$(".modal").forEach((m) => {
      m.addEventListener("click", (e) => {
        if (e.target === m || e.target.closest("[data-close]")) m.hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") $$(".modal").forEach((m) => (m.hidden = true));
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-shown"), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = el("textarea", "", { value: text });
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("✦ Đã sao chép số tài khoản");
  }

  /* =========================================================
     MỪNG CƯỚI
     ========================================================= */
  function setupGift() {
    $("#lixi-names").textContent = `${weddingData.couple.groom.name} & ${weddingData.couple.bride.name}`;

    const gift = weddingData.gift || {};
    const sides = ["groom", "bride"].filter((s) => gift[s]);
    const tabs = $("#gift-tabs");
    const panels = $("#gift-panels");
    const label = { groom: "Chú rể", bride: "Cô dâu" };

    sides.forEach((side, i) => {
      const g = gift[side];
      const panel = el("div", "gift-panel");
      panel.id = "gift-panel-" + side;
      panel.setAttribute("role", "tabpanel");
      panel.hidden = i > 0;
      if (g.qr) {
        const qr = el("div", "gift-qr");
        qr.appendChild(el("img", "", { src: g.qr, alt: "Mã QR mừng cưới " + label[side].toLowerCase() }));
        panel.appendChild(qr);
      }
      if (g.holder) panel.appendChild(el("p", "gift-line", { textContent: g.holder }));
      if (g.bank) panel.appendChild(el("p", "gift-line", { textContent: g.bank }));
      if (g.accountNumber) {
        panel.appendChild(el("p", "gift-account", { textContent: g.accountNumber }));
        const btn = el("button", "btn btn--ghost", { type: "button", textContent: "Sao chép số tài khoản" });
        btn.addEventListener("click", () => copyText(g.accountNumber));
        panel.appendChild(btn);
      }
      panels.appendChild(panel);

      if (sides.length > 1) {
        const tab = el("button", "", { type: "button", textContent: label[side] });
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", panel.id);
        tab.setAttribute("aria-selected", String(i === 0));
        tab.addEventListener("click", () => {
          $$("button", tabs).forEach((b) => b.setAttribute("aria-selected", String(b === tab)));
          $$(".gift-panel", panels).forEach((p) => (p.hidden = p !== panel));
        });
        tabs.appendChild(tab);
      }
    });

    $("#gift-open").addEventListener("click", () => {
      if (!sides.length) return toast("Chưa có thông tin mừng cưới");
      openModal($("#gift-modal"));
    });

    // Tiền rơi khi phong bì trong tầm nhìn
    const bills = $("#bills");
    const colors = ["#b8914a", "#7d9a83", "#a8686a", "#6f8fa6", "#c9a45a"];
    const texts = ["500K", "200K", "100K", "50K"];
    let timer = null;
    function spawn() {
      const b = el("span", "bill", { textContent: texts[(Math.random() * texts.length) | 0] });
      b.style.left = 10 + Math.random() * 80 + "%";
      b.style.background = colors[(Math.random() * colors.length) | 0];
      bills.appendChild(b);
      const drift = (Math.random() - 0.5) * 120;
      const spin = (Math.random() - 0.5) * 540;
      b.animate(
        [
          { transform: "translate(0,0) rotate(0)", opacity: 0 },
          { opacity: 1, offset: 0.1 },
          { transform: `translate(${drift}px, 380px) rotate(${spin}deg)`, opacity: 0 },
        ],
        { duration: 2600 + Math.random() * 1400, easing: "cubic-bezier(.3,.1,.6,1)" },
      ).onfinish = () => b.remove();
    }
    if (!reduceMotion) {
      new IntersectionObserver(([e]) => {
        clearInterval(timer);
        if (e.isIntersecting) timer = setInterval(spawn, 520);
      }).observe($("#gift-scene"));
    }
  }

  /* =========================================================
     RSVP
     ========================================================= */
  function setupRsvp() {
    const form = $("#rsvp-form");
    const status = $("#rsvp-status");
    const row = $("[data-when-attend]", form);
    const submit = $('button[type="submit"]', form);

    form.addEventListener("change", (e) => {
      if (e.target.name === "attend") row.hidden = e.target.value !== "yes";
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (data.website) return; // bẫy bot
      const name = (data.name || "").trim();
      if (!name) {
        status.textContent = "Bạn vui lòng nhập tên nhé.";
        form.elements.name.focus();
        return;
      }
      const endpoint = weddingData.rsvp && weddingData.rsvp.endpoint;
      if (!endpoint) {
        status.textContent = "Chức năng gửi lời chúc chưa được kết nối.";
        console.error("[rsvp] Chưa cấu hình rsvp.endpoint trong assets/data/wedding.json.");
        return;
      }
      const attending = data.attend === "yes";
      submit.disabled = true;
      status.textContent = "Đang gửi...";
      try {
        await fetch(endpoint, {
          method: "POST",
          mode: "no-cors",
          body: new URLSearchParams({
            name,
            attend: attending ? "Tham dự" : "Không tham dự",
            side: attending ? data.side : "",
            guests: attending ? data.guests : "",
            message: (data.message || "").trim(),
          }),
        });
        status.textContent = "";
        $("#thanks-text").textContent = attending
          ? `${name} ơi, cảm ơn bạn đã phản hồi. Chúng mình rất mong được gặp bạn trong ngày vui.`
          : `${name} ơi, cảm ơn lời chúc của bạn. Tiếc là không được gặp bạn hôm ấy.`;
        form.reset();
        row.hidden = false;
        openModal($("#thanks-modal"));
      } catch (err) {
        console.error("[rsvp]", err);
        status.textContent = "Gửi chưa thành công, bạn thử lại giúp chúng mình nhé.";
      } finally {
        submit.disabled = false;
      }
    });
  }

  /* =========================================================
     LỜI CHÚC NỔI Ở GÓC (wish.json)
     ========================================================= */
  function setupWishes() {
    const box = $("#wish-corner");
    fetch("./assets/data/wish.json")
      .then((r) => r.json())
      .then((json) => {
        const list = (json.data || json).slice().sort(() => Math.random() - 0.5);
        if (!list.length) return;
        let i = 0;
        const show = () => {
          const w = list[i++ % list.length];
          $("#wish-name").textContent = w.name;
          $("#wish-text").textContent = w.content_wish;
          box.classList.add("is-shown");
          setTimeout(() => box.classList.remove("is-shown"), 7000);
        };
        setTimeout(show, 3500);
        setInterval(show, 24000);
      })
      .catch((e) => console.warn("wish.json lỗi:", e));
  }

  /* =========================================================
     CÁNH HOA RƠI (canvas, nhẹ)
     ========================================================= */
  function setupPetals() {
    if (reduceMotion) return;
    const canvas = $("#petal-canvas");
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const colors = ["rgba(168,104,106,", "rgba(212,170,167,", "rgba(122,47,52,", "rgba(207,171,100,"];
    let W, H, running = true;
    const resize = () => {
      W = canvas.width = innerWidth * dpr;
      H = canvas.height = innerHeight * dpr;
    };
    resize();
    addEventListener("resize", resize);
    const petals = Array.from({ length: 14 }, () => newPetal(true));
    function newPetal(initial) {
      return {
        x: Math.random() * W,
        y: initial ? Math.random() * H : -20 * dpr,
        r: (4 + Math.random() * 5) * dpr,
        vy: (0.35 + Math.random() * 0.6) * dpr,
        vx: (Math.random() - 0.5) * 0.4 * dpr,
        a: Math.random() * Math.PI * 2,
        va: 0.01 + Math.random() * 0.02,
        c: colors[(Math.random() * colors.length) | 0],
        o: 0.35 + Math.random() * 0.4,
      };
    }
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      petals.forEach((p, i) => {
        p.a += p.va;
        p.x += p.vx + Math.sin(p.a) * 0.6 * dpr;
        p.y += p.vy;
        if (p.y > H + 20) petals[i] = newPetal(false);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.scale(1, 0.55 + Math.abs(Math.sin(p.a)) * 0.45);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.c + p.o + ")";
        ctx.fill();
        ctx.restore();
      });
      requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", () => {
      running = !document.hidden;
      if (running) requestAnimationFrame(frame);
    });
    requestAnimationFrame(frame);
  }

  /* =========================================================
     HIỆU ỨNG CUỘN (GSAP + ScrollTrigger + SplitText)
     ========================================================= */
  function setupScrollMotion() {
    if (!hasGsap() || reduceMotion || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);

    const once = (trigger, start = "top 85%") => ({ trigger, start, once: true });

    $$(".section-head").forEach((head) => {
      const title = head.querySelector(".script-title, .caps-title");
      const tl = gsap.timeline({ scrollTrigger: once(head) });
      tl.from(head.querySelector(".kicker"), { y: 14, opacity: 0, duration: 0.6 });
      if (title && window.SplitText) {
        const split = new SplitText(title, { type: "chars,words" });
        tl.from(split.chars, { yPercent: 60, opacity: 0, duration: 0.7, stagger: 0.025, ease: "power3.out" }, 0.1);
      } else if (title) {
        tl.from(title, { y: 20, opacity: 0, duration: 0.7 }, 0.1);
      }
      const div = head.querySelector(".divider");
      if (div) tl.from(div, { scaleX: 0, duration: 0.8, ease: "power2.out" }, 0.3);
    });

    const clipReveal = (targets, from = "inset(100% 0 0 0)") =>
      $$(targets).forEach((n) =>
        gsap.fromTo(n, { clipPath: from }, { clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "power3.inOut", scrollTrigger: once(n) }),
      );
    clipReveal(".arch-photo img");
    clipReveal(".countdown-main");

    $$(".letter-text, .families, .announce, .couple-block, .event-card, .venue, .rsvp-card, .gift-scene, .countdown-note").forEach((n) =>
      gsap.from(n, { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: once(n) }),
    );

    gsap.from(".cd-item", { y: 40, opacity: 0, stagger: 0.1, duration: 0.8, ease: "back.out(1.4)", scrollTrigger: once(".countdown-grid") });
    gsap.from(".mythic", { opacity: 0, scale: 0.85, duration: 1.6, scrollTrigger: once(".couple-block") });
    gsap.from(".reel-date > *", { y: 30, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out", scrollTrigger: once(".reel", "top 60%") });
    gsap.from(".reel-caption", { y: 20, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: once(".reel", "top 40%") });
    gsap.to(".hero-slides", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  function playHeroIntro() {
    startHeroSlideshow();
    if (!hasGsap() || reduceMotion) return;
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".hero-slides", { scale: 1.12, duration: 2.4, ease: "power2.out" }, 0)
      .from(".hero-frame", { opacity: 0, duration: 1.2 }, 0.3)
      .from(".hero-kicker", { y: 16, opacity: 0, letterSpacing: "1.2em", duration: 1 }, 0.4);
    const names = $$(".hero-name");
    if (window.SplitText) {
      names.forEach((n, i) => {
        const s = new SplitText(n, { type: "chars" });
        tl.from(s.chars, { y: 40, opacity: 0, rotate: 8, duration: 0.9, stagger: 0.05 }, 0.7 + i * 0.35);
      });
    } else {
      tl.from(names, { y: 30, opacity: 0, duration: 0.9, stagger: 0.3 }, 0.7);
    }
    tl.from(".hero-amp", { scale: 0, opacity: 0, duration: 0.6, ease: "back.out(2)" }, 1.1)
      .from(".hero-date > *", { y: 18, opacity: 0, duration: 0.7, stagger: 0.12 }, 1.5)
      .from([".hero-tagline", ".hero-cta"], { y: 14, opacity: 0, duration: 0.7, stagger: 0.15 }, 1.9);
  }

  /* =========================================================
     KHỞI ĐỘNG
     ========================================================= */
  function safe(fn) {
    try {
      fn();
    } catch (err) {
      console.error("[" + fn.name + "]", err);
    }
  }

  (async function boot() {
    try {
      await loadWeddingData();
    } catch (err) {
      console.error("Không thể tải dữ liệu thiệp cưới từ assets/data/wedding.json:", err);
      return;
    }

    [bindData, buildHero, buildSchedule, buildVenue, setupMusic, setupReel, setupSmoke, setupSealBubbles, setupLightbox, setupCountdown, setupModals, setupGift, setupRsvp, setupScrollMotion].forEach(safe);

    setupGate(
      () => [playHeroIntro, setupPetals, setupWishes].forEach(safe),
      () => window.ScrollTrigger && ScrollTrigger.refresh(),
    );
  })();
})();
