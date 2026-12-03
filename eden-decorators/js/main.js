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

  /* ---- Home banner: changes slide every 5 seconds ---- */
  const banner = document.querySelector(".banner");
  if (banner) {
    const SLIDE_MS = 5000;
    const slides = [...banner.querySelectorAll(".slide")];
    const tabs = [...banner.querySelectorAll(".banner-tab")];
    const pauseBtn = banner.querySelector("[data-pause]");
    banner.style.setProperty("--slide-ms", SLIDE_MS + "ms");
    let current = 0, timer = null, userPaused = false, hoverPaused = false;

    // Use the real photo for a slide if it exists in assets/banner/, otherwise keep the designed background
    slides.forEach((sl) => {
      const src = sl.dataset.bg;
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const m = sl.querySelector(".slide-media");
        m.style.backgroundImage = `url("${src}")`;
        m.classList.add("has-photo");
      };
      img.src = src;
    });

    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach((sl, k) => {
        const on = k === current;
        sl.classList.toggle("is-active", on);
        sl.setAttribute("aria-hidden", on ? "false" : "true");
        sl.querySelectorAll("a, button").forEach((el) => (on ? el.removeAttribute("tabindex") : el.setAttribute("tabindex", "-1")));
      });
      // restart the progress bar on the active tab
      banner.classList.add("is-resetting");
      tabs.forEach((t, k) => {
        t.classList.toggle("is-active", k === current);
        t.classList.toggle("is-done", k < current);
        t.setAttribute("aria-current", k === current ? "true" : "false");
      });
      void banner.offsetWidth;
      banner.classList.remove("is-resetting");
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (userPaused || hoverPaused || document.hidden) return;
      timer = setTimeout(() => show(current + 1), SLIDE_MS);
    }
    function setPaused(p) {
      banner.classList.toggle("is-paused", p);
      if (p) clearTimeout(timer);
      else show(current); // resume from the start of this slide
    }

    tabs.forEach((t) => t.addEventListener("click", () => show(+t.dataset.go)));
    banner.querySelector("[data-prev]").addEventListener("click", () => show(current - 1));
    banner.querySelector("[data-next]").addEventListener("click", () => show(current + 1));
    pauseBtn.addEventListener("click", () => {
      userPaused = !userPaused;
      pauseBtn.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow");
      setPaused(userPaused);
    });
    // pause while the visitor is reading or using the banner
    banner.addEventListener("mouseenter", () => { hoverPaused = true; if (!userPaused) setPaused(true); });
    banner.addEventListener("mouseleave", () => { hoverPaused = false; if (!userPaused) setPaused(false); });
    banner.addEventListener("focusin", () => { hoverPaused = true; if (!userPaused) setPaused(true); });
    banner.addEventListener("focusout", (e) => { if (!banner.contains(e.relatedTarget)) { hoverPaused = false; if (!userPaused) setPaused(false); } });
    document.addEventListener("visibilitychange", () => (document.hidden ? clearTimeout(timer) : schedule()));
    // swipe on touch screens
    let x0 = null;
    banner.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    banner.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      x0 = null;
    });

    show(0);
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
