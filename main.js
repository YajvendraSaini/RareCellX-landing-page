/* =========================================================
   RareCellX — interactions
   ========================================================= */

(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Year ---------- */

  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header on scroll ---------- */

  const header = $("#siteHeader");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 10);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */

  const menuToggle = $(".menu-toggle");
  const mobileMenu = $("#mobileMenu");

  const setMenu = (open) => {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.setAttribute("aria-hidden", String(!open));
    mobileMenu.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });

    $$("a, [data-cal-link]", mobileMenu).forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenu(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  /* ---------- Scroll reveal ---------- */

  const revealEls = $$(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Counters ---------- */

  const counters = $$(".count");

  const formatCount = (value, decimals, useSeparator) => {
    if (useSeparator) {
      return value.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    }
    return value.toFixed(decimals);
  };

  const animateCounter = (el) => {
    const target = parseFloat(el.dataset.count || "0");
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const useSeparator = el.dataset.sep === "true";

    if (reduceMotion.matches) {
      el.textContent = formatCount(target, decimals, useSeparator);
      return;
    }

    const duration = 1500;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = formatCount(target * eased, decimals, useSeparator);
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = formatCount(target, decimals, useSeparator);
      }
    };

    requestAnimationFrame(tick);
  };

  if ("IntersectionObserver" in window && counters.length) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    counters.forEach((el) => counterObserver.observe(el));
  }

  /* ---------- ROC curve reveal ---------- */

  const rocCard = $(".roc-card");
  if (rocCard && "IntersectionObserver" in window) {
    const rocObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          rocCard.classList.add("in-view");
          rocObserver.disconnect();
        });
      },
      { threshold: 0.35 }
    );
    rocObserver.observe(rocCard);
  } else if (rocCard) {
    rocCard.classList.add("in-view");
  }

  /* ---------- Card spotlight ---------- */

  $$(".spotlight").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });

  /* ---------- Active nav link ---------- */

  const navLinks = $$(".nav-links a");
  const navSections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if (navLinks.length && navSections.length && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle(
              "active",
              link.getAttribute("href") === `#${entry.target.id}`
            );
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );

    navSections.forEach((section) => navObserver.observe(section));

    window.addEventListener(
      "scroll",
      () => {
        if (window.scrollY < 160) {
          navLinks.forEach((link) => link.classList.remove("active"));
        }
      },
      { passive: true }
    );
  }

  /* ---------- Single-cell plot ---------- */

  const canvas = $("#cellCanvas");
  const plot = $("#plot");

  if (canvas && plot && canvas.getContext) {
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let visible = false;
    let cells = [];
    let sentinels = [];
    let lastTime = 0;

    const pointer = { x: 0.5, y: 0.5 };
    const targetPointer = { x: 0.5, y: 0.5 };
    let pointerActive = false;

    const rand = (min, max) => min + Math.random() * (max - min);

    const gaussian = () => {
      let u = 0;
      let v = 0;
      while (u === 0) u = Math.random();
      while (v === 0) v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };

    const clusters = [
      { x: 0.34, y: 0.41, sx: 0.058, sy: 0.072, count: 250, tint: [201, 239, 125], accent: true },
      { x: 0.67, y: 0.29, sx: 0.056, sy: 0.055, count: 155, tint: [178, 198, 188], accent: false },
      { x: 0.72, y: 0.64, sx: 0.072, sy: 0.062, count: 195, tint: [157, 140, 255], accent: false },
      { x: 0.43, y: 0.78, sx: 0.046, sy: 0.042, count: 105, tint: [150, 205, 190], accent: false },
      { x: 0.16, y: 0.62, sx: 0.042, sy: 0.058, count: 80, tint: [170, 180, 174], accent: false },
    ];

    const buildCells = () => {
      cells = [];
      sentinels = [];

      clusters.forEach((cluster, clusterIndex) => {
        for (let i = 0; i < cluster.count; i += 1) {
          let nx = gaussian() * 0.5;
          let ny = gaussian() * 0.5;
          nx = Math.max(-1.35, Math.min(1.35, nx));
          ny = Math.max(-1.35, Math.min(1.35, ny));

          const isAccent = cluster.accent && Math.random() < 0.34;

          const cell = {
            x: cluster.x + nx * cluster.sx,
            y: cluster.y + ny * cluster.sy,
            depth: rand(0.35, 1),
            radius: isAccent ? rand(1.1, 2.1) : rand(0.6, 1.5),
            alpha: isAccent ? rand(0.5, 0.95) : rand(0.14, 0.42),
            phase: rand(0, Math.PI * 2),
            speed: rand(0.6, 1.5),
            tint: cluster.tint,
            accent: isAccent,
            cluster: clusterIndex,
          };

          cells.push(cell);

          if (
            isAccent &&
            sentinels.filter((s) => s.cluster === clusterIndex).length < 2 &&
            Math.random() < 0.08
          ) {
            sentinels.push({ cell, cluster: clusterIndex, phase: rand(0, Math.PI * 2) });
          }
        }
      });

      // A few scattered cells to keep the field from feeling too tidy.
      for (let i = 0; i < 45; i += 1) {
        cells.push({
          x: rand(0.04, 0.96),
          y: rand(0.05, 0.95),
          depth: rand(0.3, 0.9),
          radius: rand(0.5, 1.1),
          alpha: rand(0.08, 0.2),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.4, 1),
          tint: [150, 165, 158],
          accent: false,
          cluster: -1,
        });
      }
    };

    const resize = () => {
      const rect = plot.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now(), true);
    };

    const draw = (time, forceStatic) => {
      if (!width || !height) return;

      const t = forceStatic ? 0 : time;
      ctx.clearRect(0, 0, width, height);

      // Soft halo behind the highlighted population.
      const haloX = clusters[0].x * width;
      const haloY = clusters[0].y * height;
      const haloR = Math.min(width, height) * 0.36;
      const halo = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, haloR);
      halo.addColorStop(0, "rgba(201, 239, 125, 0.10)");
      halo.addColorStop(0.55, "rgba(201, 239, 125, 0.035)");
      halo.addColorStop(1, "rgba(201, 239, 125, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(haloX, haloY, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (!forceStatic) {
        pointer.x += (targetPointer.x - pointer.x) * 0.05;
        pointer.y += (targetPointer.y - pointer.y) * 0.05;
      }

      const offsetX = pointerActive && !forceStatic ? (pointer.x - 0.5) * 14 : 0;
      const offsetY = pointerActive && !forceStatic ? (pointer.y - 0.5) * 14 : 0;

      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i];

        const driftX = forceStatic
          ? 0
          : Math.sin(t * 0.00045 * cell.speed + cell.phase) * 0.0035;
        const driftY = forceStatic
          ? 0
          : Math.cos(t * 0.00038 * cell.speed + cell.phase * 1.3) * 0.0035;

        const px = (cell.x + driftX) * width + offsetX * cell.depth;
        const py = (cell.y + driftY) * height + offsetY * cell.depth;

        let alpha = cell.alpha;

        if (cell.accent && !forceStatic) {
          alpha *= 0.78 + 0.22 * Math.sin(t * 0.0016 + cell.phase);
        }

        const [r, g, b] = cell.tint;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, cell.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!forceStatic) {
        sentinels.slice(0, 4).forEach((sentinel) => {
          const cell = sentinel.cell;
          const px = cell.x * width + offsetX * cell.depth;
          const py = cell.y * height + offsetY * cell.depth;
          const pulse = 0.5 + 0.5 * Math.sin(t * 0.002 + sentinel.phase);
          const ringRadius = 3.2 + pulse * 4.2;

          ctx.strokeStyle = `rgba(201, 239, 125, ${0.28 - pulse * 0.16})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(px, py, ringRadius, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "rgba(201, 239, 125, 0.9)";
          ctx.beginPath();
          ctx.arc(px, py, 1.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    };

    const loop = (time) => {
      if (!visible) return;
      draw(time, false);
      rafId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduceMotion.matches) {
        draw(performance.now(), true);
        return;
      }
      if (rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    buildCells();

    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(plot);
    } else {
      window.addEventListener("resize", resize);
    }

    resize();

    if ("IntersectionObserver" in window) {
      const canvasObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visible = entry.isIntersecting;
            if (visible) start();
            else stop();
          });
        },
        { threshold: 0.05 }
      );
      canvasObserver.observe(plot);
    } else {
      visible = true;
      start();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stop();
      } else if (visible) {
        start();
      }
    });

    plot.addEventListener("pointermove", (event) => {
      const rect = plot.getBoundingClientRect();
      targetPointer.x = (event.clientX - rect.left) / rect.width;
      targetPointer.y = (event.clientY - rect.top) / rect.height;
      pointerActive = true;
    });

    plot.addEventListener("pointerleave", () => {
      pointerActive = false;
      targetPointer.x = 0.5;
      targetPointer.y = 0.5;
    });

    if (typeof reduceMotion.addEventListener === "function") {
      reduceMotion.addEventListener("change", () => {
        stop();
        draw(performance.now(), true);
        if (!reduceMotion.matches && visible) start();
      });
    }
  }
})();
