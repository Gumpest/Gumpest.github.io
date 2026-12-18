/* ==========================================================================
   Yuan Zhang — Academic Homepage Interactivity
   Theme toggle, live publication filters, expandable authors, inline BibTeX
   ========================================================================== */
(() => {
  // 1. Toast helper
  const toast = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  // 2. Light / Dark theme toggle (default: light, remembers choice)
  const themeBtn = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("yz-theme");
  if (savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const next = isDark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("yz-theme", next);
    });
  }

  // 2b. Floating Pill Nav Scroll-Spy & Click Highlight
  const navAnchors = Array.from(document.querySelectorAll(".pill-nav a[href^='#']"));
  if (navAnchors.length) {
    const sections = navAnchors
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    function setActiveNav(id) {
      navAnchors.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
      });
    }

    navAnchors.forEach((a) => {
      a.addEventListener("click", () => {
        const id = a.getAttribute("href").slice(1);
        setActiveNav(id);
      });
    });

    if ("IntersectionObserver" in window && sections.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveNav(entry.target.id);
          });
        },
        { rootMargin: "-25% 0px -65% 0px", threshold: 0 }
      );
      sections.forEach((sec) => io.observe(sec));
    }
  }

  // 3. Copy email button
  const copyEmailBtn = document.getElementById("copyEmailBtn");
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("zhangyuan@alumni.pku.edu.cn");
        showToast("Email copied to clipboard");
      } catch {
        showToast("zhangyuan@alumni.pku.edu.cn");
      }
    });
  }

  // 4. Publication filtering (fixed active state + live accurate counts!)
  const pubCards = Array.from(document.querySelectorAll("#pubList .pub-card"));
  const filterBtns = Array.from(document.querySelectorAll("#pubFilterBar .filter-btn"));

  function matchesFilter(card, filter) {
    if (filter === "all") return true;
    if (filter === "first") return card.dataset.first === "true";
    const cats = (card.dataset.category || "").split(",").map((s) => s.trim().toLowerCase());
    return cats.includes(filter.toLowerCase());
  }

  // Compute accurate counts on load
  filterBtns.forEach((btn) => {
    const f = btn.dataset.filter;
    const count = pubCards.filter((c) => matchesFilter(c, f)).length;
    const countSpan = btn.querySelector(".f-count");
    if (countSpan) countSpan.textContent = `(${count})`;

    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      pubCards.forEach((card) => {
        card.style.display = matchesFilter(card, f) ? "" : "none";
      });
    });
  });

  // 5. Expandable "+N more authors" buttons
  document.querySelectorAll(".more-authors-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.dataset.expanded === "true";
      btn.textContent = expanded ? btn.dataset.short : btn.dataset.full;
      btn.dataset.expanded = String(!expanded);
    });
  });

  // 6. Inline BibTeX toggles + 1-click Copy
  document.querySelectorAll("[data-bib-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.bibToggle;
      const drawer = document.getElementById(targetId);
      if (!drawer) return;
      const isHidden = drawer.hasAttribute("hidden");
      if (isHidden) {
        drawer.removeAttribute("hidden");
        btn.setAttribute("aria-expanded", "true");
      } else {
        drawer.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  });

  document.querySelectorAll(".bib-copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pre = btn.closest(".bib-drawer")?.querySelector(".bib-pre");
      if (!pre) return;
      try {
        await navigator.clipboard.writeText(pre.textContent.trim());
        const prev = btn.textContent;
        btn.textContent = "Copied ✓";
        showToast("BibTeX copied to clipboard");
        setTimeout(() => (btn.textContent = prev), 1800);
      } catch {
        showToast("Please select and copy the BibTeX manually");
      }
    });
  });

  // 7. Load Google Scholar citation count from citations.json
  const citeEl = document.getElementById("scholarCitations");
  if (citeEl) {
    fetch("citations.json?t=" + Math.floor(Date.now() / 3600000))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.citations !== undefined && d.citations !== null && String(d.citations).trim() !== "") {
          citeEl.textContent = String(d.citations);
        }
      })
      .catch(() => {});
  }

  // 8. Interactive 3D Dotted Rotating Globe (Visitors)
  const canvas = document.getElementById("visitorGlobe");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const size = 230;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const R = 96;

    // Coarse continental land boxes (lat, lon) to give recognizable continent dot density
    const LAND_BOXES = [
      // North America
      [24, 52, -125, -70], [48, 68, -140, -60], [15, 30, -108, -82],
      // South America
      [-50, 10, -78, -36], [-22, 5, -75, -45],
      // Europe
      [36, 62, -10, 38], [55, 70, 5, 42],
      // Africa
      [-34, 35, -16, 42], [0, 32, -16, 36],
      // Asia
      [18, 56, 65, 138], [32, 66, 42, 130], [8, 28, 70, 122], [30, 46, 128, 145],
      // Australia
      [-38, -12, 114, 153]
    ];

    function isLand(lat, lon) {
      for (let i = 0; i < LAND_BOXES.length; i++) {
        const [la1, la2, lo1, lo2] = LAND_BOXES[i];
        if (lat >= la1 && lat <= la2 && lon >= lo1 && lon <= lo2) return true;
      }
      return false;
    }

    // Generate Fibonacci sphere dots
    const N = 620;
    const dots = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const lat = Math.asin(y) * (180 / Math.PI);
      const lon = Math.atan2(z, x) * (180 / Math.PI);
      dots.push({ x, y, z, land: isLand(lat, lon) });
    }

    // Key global academic visitor pins (lat, lon)
    const PINS = [
      [39.9, 116.4],  // Beijing (PKU)
      [31.2, 121.5],  // Shanghai
      [22.3, 114.2],  // Hong Kong
      [37.8, -122.2], // Berkeley / Bay Area
      [42.3, -71.1],  // Boston / MIT
      [40.7, -74.0],  // New York
      [51.5, -0.1],   // London
      [47.4, 8.5],    // Zurich
      [48.8, 2.3],    // Paris
      [35.7, 139.7],  // Tokyo
      [1.3, 103.8],   // Singapore
      [-33.8, 151.2]  // Sydney
    ].map(([lat, lon]) => {
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180;
      return {
        x: Math.cos(la) * Math.cos(lo),
        y: Math.sin(la),
        z: Math.cos(la) * Math.sin(lo)
      };
    });

    let rotY = -2.1; // Start facing Asia / Pacific
    let rotX = 0.28;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      rotY += dx * 0.008;
      rotX = Math.max(-1.0, Math.min(1.0, rotX + dy * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    });
    canvas.addEventListener("pointerup", () => (dragging = false));
    canvas.addEventListener("pointercancel", () => (dragging = false));

    function project(p) {
      const cy1 = Math.cos(rotY), sy1 = Math.sin(rotY);
      const x1 = p.x * cy1 - p.z * sy1;
      const z1 = p.x * sy1 + p.z * cy1;
      const cx1 = Math.cos(rotX), sx1 = Math.sin(rotX);
      const y2 = p.y * cx1 - z1 * sx1;
      const z2 = p.y * sx1 + z1 * cx1;
      return { sx: cx + x1 * R, sy: cy - y2 * R, z: z2 };
    }

    function draw(ts) {
      if (!dragging) rotY += 0.0045;
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";

      ctx.clearRect(0, 0, size, size);

      // Subtle sphere outline & soft gradient
      const grad = ctx.createRadialGradient(cx - 26, cy - 28, 12, cx, cy, R);
      if (isDark) {
        grad.addColorStop(0, "rgba(130, 172, 239, 0.14)");
        grad.addColorStop(1, "rgba(40, 39, 48, 0.35)");
      } else {
        grad.addColorStop(0, "rgba(39, 83, 154, 0.07)");
        grad.addColorStop(1, "rgba(229, 232, 240, 0.25)");
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = isDark ? "rgba(130, 172, 239, 0.22)" : "rgba(39, 83, 154, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw sphere dots
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const pt = project(d);
        if (pt.z < -0.15) continue;
        const depth = (pt.z + 1) / 2;
        const radius = d.land ? 1.55 * (0.55 + 0.55 * depth) : 0.85 * (0.5 + 0.5 * depth);
        if (d.land) {
          ctx.fillStyle = isDark
            ? `rgba(130, 172, 239, ${(0.22 + 0.65 * depth).toFixed(2)})`
            : `rgba(39, 83, 154, ${(0.2 + 0.62 * depth).toFixed(2)})`;
        } else {
          ctx.fillStyle = isDark
            ? `rgba(150, 148, 164, ${(0.08 + 0.18 * depth).toFixed(2)})`
            : `rgba(148, 156, 176, ${(0.1 + 0.2 * depth).toFixed(2)})`;
        }
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw pulsing visitor pins on front hemisphere
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.003);
      for (let i = 0; i < PINS.length; i++) {
        const pt = project(PINS[i]);
        if (pt.z <= 0.05) continue;
        const alpha = Math.min(1, pt.z * 1.4);
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, 4.5 + pulse * 3, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(132, 210, 192, ${(0.18 * alpha).toFixed(2)})`
          : `rgba(28, 124, 104, ${(0.16 * alpha).toFixed(2)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(132, 210, 192, ${alpha.toFixed(2)})`
          : `rgba(28, 124, 104, ${alpha.toFixed(2)})`;
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }
})();
