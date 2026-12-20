/* Shared page behavior: config links, menu, forms. */
(function () {
  var config = window.SAVVY_GROVE;
  var desktopQuery = "(min-width: 960px)";

  function safeHttpUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      var url = new URL(value, window.location.href);
      if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    } catch (err) {
      return "";
    }
    return "";
  }

  function lookup(key) {
    return key.split(".").reduce(function (obj, part) {
      return obj && obj[part];
    }, config);
  }

  /* A URL only counts as live when it is real http(s) and not an example.com / "standin" stand-in. */
  function isLiveUrl(value) {
    var url = safeHttpUrl(value);
    if (!url) return false;
    try {
      var parsed = new URL(url);
      if (parsed.hostname === "example.com" || /\.example\.com$/.test(parsed.hostname)) return false;
      if (parsed.hash && parsed.hash.indexOf("standin") !== -1) return false;
    } catch (err) {
      return false;
    }
    return !/standin/i.test(url);
  }

  if (config) {
    var sponsored = {
      WALMART_STORE_URL: true
    };

    /* Social items are plain "(coming soon)" text until a real profile URL is set in config.js. */
    document.querySelectorAll('[data-href-key^="social."]').forEach(function (el) {
      var key = el.getAttribute("data-href-key");
      var url = safeHttpUrl(lookup(key));
      if (!isLiveUrl(url) || el.tagName === "A") return;
      var link = document.createElement("a");
      link.className = el.className.replace(/\bsocial-soon\b/, "").trim();
      link.setAttribute("data-href-key", key);
      while (el.firstChild) link.appendChild(el.firstChild);
      var soon = link.querySelector(".social-coming-soon");
      if (soon) soon.remove();
      el.replaceWith(link);
    });

    /* Home page Walmart button: "Coming soon" and disabled while the URL is a standin.
       Once a real URL is set in config.js the button becomes a normal link again. */
    document.querySelectorAll("[data-soon-key]").forEach(function (el) {
      var key = el.getAttribute("data-soon-key");
      var url = safeHttpUrl(lookup(key));
      if (!isLiveUrl(url)) return;
      var link = document.createElement("a");
      link.className = el.className.replace(/\bbtn-soon\b/, "").trim();
      link.setAttribute("data-href-key", key);
      link.href = url;
      link.target = "_blank";
      link.rel = "sponsored noopener noreferrer";
      if (el.getAttribute("aria-describedby")) link.setAttribute("aria-describedby", el.getAttribute("aria-describedby"));
      link.textContent = el.getAttribute("data-live-label") || "Shop";
      var note = document.createElement("span");
      note.className = "sr-only";
      note.textContent = " (opens in a new tab)";
      link.appendChild(note);
      el.replaceWith(link);
    });

    document.querySelectorAll("a[data-href-key]").forEach(function (el) {
      var key = el.getAttribute("data-href-key");
      var safe = safeHttpUrl(lookup(key));
      if (!safe) return;
      el.href = safe;
      el.target = "_blank";
      el.rel = sponsored[key] ? "sponsored noopener noreferrer" : "noopener noreferrer";
      if (!el.querySelector(".sr-only")) {
        var note = document.createElement("span");
        note.className = "sr-only";
        note.textContent = " (opens in a new tab)";
        el.appendChild(note);
      }
    });

    document.querySelectorAll("[data-handle]").forEach(function (el) {
      if (typeof config.handle === "string" && config.handle.trim()) {
        el.textContent = config.handle.trim().replace(/^@/, "");
      }
    });
  }

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var desktop = window.matchMedia(desktopQuery);

  function setOpen(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("nav-open", open);
    var label = toggle.querySelector(".sr-only");
    if (label) label.textContent = open ? "Close menu" : "Menu";
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    function closeIfDesktop() {
      if (desktop.matches) setOpen(false);
    }

    if (desktop.addEventListener) desktop.addEventListener("change", closeIfDesktop);
    else if (desktop.addListener) desktop.addListener(closeIfDesktop);
  }

  function bindstandinForm(form, message) {
    if (!form) return;
    var status = form.querySelector("[role='status']");
    var area = form.querySelector("textarea");
    if (area) {
      area.addEventListener("input", function () {
        area.setCustomValidity("");
      });
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (area && area.value.trim() === "") {
        area.setCustomValidity("Please write a message.");
      }
      if (!form.checkValidity()) {
        if (status) status.hidden = true;
        form.reportValidity();
        if (area) area.setCustomValidity("");
        return;
      }
      if (area) area.setCustomValidity("");
      if (status) {
        status.hidden = false;
        status.textContent = message;
      }
    });
  }

  bindstandinForm(
    document.querySelector("#contact-form"),
    "This is a standin. Your message was not sent or saved."
  );
})();
