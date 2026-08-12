/* ==========================================================================
   VN Holidays — interactions
   Vanilla JS, no dependencies. Everything degrades gracefully without it.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BUSINESS = {
    phone: "918129621027",
    email: "nasarnajumudheen@gmail.com"
  };

  /* --- header state ------------------------------------------------------ */
  function header() {
    var el = document.querySelector(".header");
    if (!el) return;
    var onScroll = function () {
      el.classList.toggle("is-stuck", window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* --- mobile drawer ---------------------------------------------------- */
  function drawer() {
    var panel = document.getElementById("drawer");
    var openers = document.querySelectorAll("[data-drawer-open]");
    var closers = document.querySelectorAll("[data-drawer-close]");
    if (!panel) return;

    var lastFocus = null;

    var open = function () {
      lastFocus = document.activeElement;
      panel.classList.add("is-open");
      panel.removeAttribute("aria-hidden");
      document.body.classList.add("is-locked");
      var first = panel.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    };

    var close = function () {
      panel.classList.remove("is-open");
      panel.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-locked");
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };

    openers.forEach(function (btn) { btn.addEventListener("click", open); });
    closers.forEach(function (btn) { btn.addEventListener("click", close); });

    panel.addEventListener("click", function (e) {
      if (e.target.closest("a")) close();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("is-open")) close();
    });
  }

  /* --- scroll reveals --------------------------------------------------- */
  function reveals() {
    var items = document.querySelectorAll("[data-reveal], [data-reveal-img]");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

    items.forEach(function (el) {
      /* already scrolled past (deep link, restored position): show at once */
      if (el.getBoundingClientRect().bottom < 0) {
        el.classList.add("is-in");
        return;
      }
      io.observe(el);
    });
  }

  /* --- hero intro ------------------------------------------------------- */
  function hero() {
    var el = document.querySelector(".hero");
    if (!el) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { el.classList.add("is-ready"); });
    });
  }

  /* --- itinerary accordions (animated <details>) ------------------------ */
  function routes() {
    var list = document.querySelectorAll(".route");

    list.forEach(function (route) {
      var summary = route.querySelector("summary");
      var panel = route.querySelector(".route__panel");
      if (!summary || !panel) return;

      var animating = false;

      var setLabel = function () {
        var label = summary.querySelector("[data-toggle-label]");
        if (label) label.textContent = route.open ? "Close itinerary" : "Day-wise itinerary";
      };

      var expand = function () {
        route.open = true;
        setLabel();
        if (reduceMotion) { panel.style.height = "auto"; return; }
        animating = true;
        panel.style.height = "0px";
        var target = panel.scrollHeight;
        requestAnimationFrame(function () {
          panel.style.height = target + "px";
        });
        panel.addEventListener("transitionend", function done(e) {
          if (e.propertyName !== "height") return;
          panel.removeEventListener("transitionend", done);
          panel.style.height = "auto";
          animating = false;
        });
      };

      var collapse = function () {
        setLabel();
        if (reduceMotion) { route.open = false; panel.style.height = "0px"; return; }
        animating = true;
        panel.style.height = panel.scrollHeight + "px";
        requestAnimationFrame(function () {
          panel.style.height = "0px";
        });
        panel.addEventListener("transitionend", function done(e) {
          if (e.propertyName !== "height") return;
          panel.removeEventListener("transitionend", done);
          route.open = false;
          animating = false;
        });
      };

      panel.style.height = route.open ? "auto" : "0px";
      setLabel();

      summary.addEventListener("click", function (e) {
        e.preventDefault();
        if (animating) return;
        if (route.open) collapse();
        else expand();
      });
    });
  }

  /* --- destination rail ------------------------------------------------- */
  function rail() {
    var track = document.querySelector("[data-rail]");
    if (!track) return;

    var prev = document.querySelector("[data-rail-prev]");
    var next = document.querySelector("[data-rail-next]");
    var bar = document.querySelector("[data-rail-bar]");

    var step = function () {
      var item = track.querySelector(".rail__item");
      return item ? item.getBoundingClientRect().width + 18 : track.clientWidth * 0.8;
    };

    var sync = function () {
      var max = track.scrollWidth - track.clientWidth;
      var ratio = max > 0 ? track.scrollLeft / max : 0;
      if (bar) {
        var visible = track.clientWidth / track.scrollWidth;
        bar.style.width = Math.max(visible * 100, 12) + "%";
        bar.style.transform = "translateX(" + (ratio * (100 / Math.max(visible, 0.12) - 100)) + "%)";
      }
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft > max - 4;
    };

    if (prev) prev.addEventListener("click", function () {
      track.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" });
    });
    if (next) next.addEventListener("click", function () {
      track.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" });
    });

    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();

    /* pointer drag */
    var down = false, startX = 0, startLeft = 0, moved = false;

    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = track.scrollLeft;
      track.classList.add("is-dragging");
    });

    track.addEventListener("pointermove", function (e) {
      if (!down) return;
      var delta = e.clientX - startX;
      if (Math.abs(delta) > 4) moved = true;
      track.scrollLeft = startLeft - delta;
    });

    var release = function () {
      down = false;
      track.classList.remove("is-dragging");
    };

    track.addEventListener("pointerup", release);
    track.addEventListener("pointerleave", release);
    track.addEventListener("click", function (e) {
      if (moved) e.preventDefault();
    });
  }

  /* --- quotes ----------------------------------------------------------- */
  function quotes() {
    var wrap = document.querySelector("[data-quotes]");
    if (!wrap) return;

    var items = wrap.querySelectorAll(".quote");
    var counter = wrap.querySelector("[data-quote-count]");
    var prev = wrap.querySelector("[data-quote-prev]");
    var next = wrap.querySelector("[data-quote-next]");
    if (items.length < 2) return;

    var i = 0;

    var show = function (n) {
      i = (n + items.length) % items.length;
      items.forEach(function (q, idx) { q.classList.toggle("is-active", idx === i); });
      if (counter) {
        counter.textContent = String(i + 1).padStart(2, "0") + " / " +
          String(items.length).padStart(2, "0");
      }
    };

    if (prev) prev.addEventListener("click", function () { show(i - 1); });
    if (next) next.addEventListener("click", function () { show(i + 1); });
    show(0);
  }

  /* --- enquiry form ----------------------------------------------------- */
  function enquiry() {
    var form = document.querySelector("[data-enquiry]");
    if (!form) return;

    var status = form.querySelector("[data-form-status]");

    /* deep links such as contact.html?route=Hills%20and%20Water */
    var route = new URLSearchParams(window.location.search).get("route");
    if (route) {
      var note = form.elements.message;
      if (note && !note.value) {
        note.value = "We are interested in the " + route + " itinerary. ";
      }
      var interest = form.elements.interest;
      if (interest && /honeymoon|two of us/i.test(route)) interest.value = "Honeymoon trip";
    }

    var value = function (name) {
      var field = form.elements[name];
      return field && field.value ? field.value.trim() : "";
    };

    var compose = function () {
      var lines = [
        "New enquiry from vnholidays.com",
        "",
        "Name: " + (value("name") || "-"),
        "Phone: " + (value("phone") || "-"),
        "Email: " + (value("email") || "-"),
        "Interested in: " + (value("interest") || "-"),
        "Travel dates: " + (value("dates") || "-"),
        "Travellers: " + (value("guests") || "-"),
        "",
        "Notes:",
        value("message") || "-"
      ];
      return lines.join("\n");
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (typeof form.reportValidity === "function" && !form.reportValidity()) return;

      var body = compose();
      var wa = "https://wa.me/" + BUSINESS.phone + "?text=" + encodeURIComponent(body);
      window.open(wa, "_blank", "noopener");

      if (status) {
        status.hidden = false;
        status.innerHTML =
          'Thank you, your enquiry is ready to send on WhatsApp. If the window did not open, ' +
          '<a href="' + wa + '" target="_blank" rel="noopener">tap here</a> or email ' +
          '<a href="mailto:' + BUSINESS.email + "?subject=" +
          encodeURIComponent("Trip enquiry — VN Holidays") + "&body=" +
          encodeURIComponent(body) + '">' + BUSINESS.email + "</a>.";
      }
    });
  }

  /* --- misc ------------------------------------------------------------- */
  function year() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  function boot() {
    header();
    drawer();
    reveals();
    hero();
    routes();
    rail();
    quotes();
    enquiry();
    year();
  }

  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
