/* ==========================================================================
   EDEN DECORATORS — shared site script
   ========================================================================== */

/* ---- EDIT CONTACT DETAILS HERE (used across every page) ---- */
window.EDEN_CONFIG = {
  // TODO: replace with Eden's real enquiries inbox (the enquiry form sends here)
  email: "info@edendecorators.co.uk",
  phone: "028 3751 0816",
  // Phone number in international format with no spaces, used for tel: links
  phoneHref: "+442837510816",
  address: "56 Scotch Street, Armagh",
};

(function () {
  "use strict";

  const cfg = window.EDEN_CONFIG;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Fill contact details anywhere they appear ---- */
  document.querySelectorAll("[data-email]").forEach((el) => {
    el.textContent = cfg.email;
    if (el.tagName === "A") el.href = "mailto:" + cfg.email;
  });
  document.querySelectorAll("[data-email-link]").forEach((el) => (el.href = "mailto:" + cfg.email));
  document.querySelectorAll("[data-phone]").forEach((el) => {
    el.textContent = cfg.phone;
    if (el.tagName === "A") el.href = "tel:" + cfg.phoneHref;
  });
  document.querySelectorAll("[data-phone-link]").forEach((el) => (el.href = "tel:" + cfg.phoneHref));
  document.querySelectorAll("[data-address]").forEach((el) => (el.textContent = cfg.address));
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---- Header state ---- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---- Mobile nav ---- */
  const toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll(".nav a").forEach((a) =>
      a.addEventListener("click", () => {
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      })
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* ---- Reveal on scroll ---- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* ---- Card spotlight + subtle 3D tilt ---- */
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", x * 100 + "%");
      card.style.setProperty("--my", y * 100 + "%");
      if (!reduceMotion && e.pointerType === "mouse") {
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 6}deg) rotateY(${(x - 0.5) * 8}deg) translateY(-3px)`;
      }
    });
    card.addEventListener("pointerleave", () => (card.style.transform = ""));
  });

  /* ---- Page transition veil ---- */
  const veil = document.createElement("div");
  veil.className = "veil";
  document.body.appendChild(veil);
  window.EDEN_navigate = function (href) {
    if (reduceMotion) return (window.location.href = href);
    veil.classList.add("on");
    setTimeout(() => (window.location.href = href), 420);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || /^https?:/.test(href)) return;
    if (a.dataset.hub) return; // handled by hub.js
    e.preventDefault();
    window.EDEN_navigate(href);
  });
  // Coming back via the back button: drop the veil
  window.addEventListener("pageshow", () => veil.classList.remove("on"));

  /* ---- Ambient particle network (sub pages) ---- */
  const bg = document.getElementById("bg-canvas");
  if (bg) {
    const ctx = bg.getContext("2d");
    let w, h, dpr, pts;
    const mouse = { x: -9999, y: -9999 };
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = bg.clientWidth;
      h = bg.clientHeight;
      bg.width = w * dpr;
      bg.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, (w * h) / 16000));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.6 + 0.4,
        gold: Math.random() < 0.18,
      }));
    }
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    function frame() {
      ctx.clearRect(0, 0, w, h);
      const link = 130;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!reduceMotion) {
          p.x += p.vx;
          p.y += p.vy;
          // gentle attraction to cursor
          const dx = mouse.x - p.x, dy = mouse.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 200 * 200) {
            p.x += dx * 0.0025;
            p.y += dy * 0.0025;
          }
        }
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;

        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < link) {
            ctx.strokeStyle = `rgba(57,178,225,${(1 - d / link) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = p.gold ? "rgba(255,241,58,0.9)" : "rgba(57,178,225,0.8)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    frame();
  }

  /* ---- Enquiry form: opens the visitor's email app pre-filled ---- */
  const form = document.getElementById("enquiry-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const subject = `Enquiry from ${d.get("name")}${d.get("company") ? " (" + d.get("company") + ")" : ""}`;
      const body = [
        `Name: ${d.get("name")}`,
        `Email: ${d.get("email")}`,
        `Phone: ${d.get("phone") || "-"}`,
        `Company: ${d.get("company") || "-"}`,
        `Type of work: ${d.get("type") || "-"}`,
        `Site location: ${d.get("location") || "-"}`,
        "",
        "About the job:",
        d.get("message"),
      ].join("\n");
      window.location.href =
        "mailto:" + cfg.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      const status = document.getElementById("form-status");
      if (status) status.textContent = "Opening your email app… if nothing happens, call us on " + cfg.phone + ".";
    });
  }
})();
