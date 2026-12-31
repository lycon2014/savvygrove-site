/* Renders example finds from data/finds.json. No product markup lives in HTML. */
(function () {
  var featuredRoot = document.querySelector("#featured-root");
  var grid = document.querySelector("#finds-grid");
  var status = document.querySelector("#finds-status");
  var heading = document.querySelector("#finds-heading");
  var filters = document.querySelector(".filters");
  if (!featuredRoot && !grid) return;

  var ICONS = {
    Home:
      '<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 22.5 24 9l16 13.5"/><path d="M14 20.5V38h20V20.5"/><path d="M21 38V28h6v10"/></svg>',
    Travel:
      '<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="12" y="16" width="24" height="22" rx="3"/><path d="M18 16v-2.5a6 6 0 0 1 12 0V16"/><path d="M12 25h24"/></svg>',
    Fitness:
      '<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="6" y="16" width="7" height="16" rx="2"/><rect x="13" y="19" width="4" height="10" rx="1"/><path d="M17 24h14"/><rect x="31" y="19" width="4" height="10" rx="1"/><rect x="35" y="16" width="7" height="16" rx="2"/></svg>'
  };

  var ARROW =
    '<svg class="btn-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function safeHttpUrl(value, fallback) {
    if (typeof value !== "string" || !value.trim()) return fallback;
    try {
      var url = new URL(value, window.location.href);
      if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    } catch (err) {
      return fallback;
    }
    return fallback;
  }

  function safeImage(src) {
    if (typeof src !== "string") return "";
    var value = src.trim();
    if (!value || value.indexOf("..") !== -1) return "";
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) {
      try {
        var url = new URL(value);
        return url.protocol === "https:" ? url.href : "";
      } catch (err) {
        return "";
      }
    }
    if (value.slice(0, 2) === "//") return "";
    return value;
  }


  /* A link only counts as live when it is a real http(s) URL that is not a standin. */
  function isLiveUrl(value) {
    var url = safeHttpUrl(value, "");
    if (!url) return false;
    try {
      var parsed = new URL(url);
      if (parsed.hostname === "example.com" || /\.example\.com$/.test(parsed.hostname)) return false;
      if (parsed.hostname === window.location.hostname && parsed.hash.indexOf("standin") !== -1) return false;
    } catch (err) {
      return false;
    }
    return !/standin/i.test(url);
  }

  function affiliateUrl() {
    var config = window.SAVVY_GROVE;
    return "";
  }

  function showMessage(target, className, text) {
    if (!target) return;
    target.replaceChildren();
    var p = document.createElement("p");
    p.className = className;
    p.textContent = text;
    target.appendChild(p);
  }

  function addstandin(media, category) {
    if (media.querySelector(".card-media-label")) return;
    var icon = document.createElement("span");
    icon.className = "card-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = ICONS[category] || ICONS.Home;
    var label = document.createElement("span");
    label.className = "card-media-label";
    label.textContent = category;
    media.append(icon, label);
  }

  function createCard(item, level) {
    var article = document.createElement("article");
    article.className = "card";
    article.setAttribute("data-category", item.category);
    article.id = (featuredRoot && !grid ? "featured-" : "find-") + item.id;

    var media = document.createElement("div");
    media.className = "card-media";
    media.setAttribute("data-category", item.category);

    var imageSrc = safeImage(item.image);
    if (imageSrc) {
      var img = document.createElement("img");
      img.src = imageSrc;
      img.alt = item.imageAlt || (item.example ? "Example product image" : item.title);
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 300;
      img.height = 300;
      img.addEventListener("error", function () {
        img.remove();
        addstandin(media, item.category);
      });
      media.appendChild(img);
      if (item.example) {
        var badge = document.createElement("span");
        badge.className = "card-media-label";
        badge.textContent = "Example find";
        media.appendChild(badge);
      }
    } else {
      addstandin(media, item.category);
    }

    var body = document.createElement("div");
    body.className = "card-body";

    var kicker = document.createElement("p");
    kicker.className = "card-kicker";
    kicker.textContent = item.category + (item.example ? " · Example" : "");

    var title = document.createElement("h" + level);
    title.className = "card-title";
    title.textContent = item.title;

    var note = document.createElement("p");
    note.className = "card-note";
    note.textContent = item.note;

    /* Example cards, or cards whose deal link is still a standin, show a
       disabled "Coming soon" button instead of a purchase-looking link.
       A card with example: false and a real affiliate URL gets the live "See deal" link. */
    var dealTarget = safeHttpUrl(item.dealUrl, affiliateUrl());
    var comingSoon = item.example || !isLiveUrl(dealTarget);
    var deal;
    if (comingSoon) {
      deal = document.createElement("button");
      deal.type = "button";
      deal.className = "btn btn-secondary btn-soon";
      deal.disabled = true;
      deal.setAttribute("aria-disabled", "true");
      deal.textContent = "Coming soon";
      var soonSr = document.createElement("span");
      soonSr.className = "sr-only";
      soonSr.textContent = ": " + item.title + " is an example and is not for sale yet";
      deal.appendChild(soonSr);

      var exampleLine = document.createElement("p");
      exampleLine.className = "card-example-note";
      exampleLine.textContent = "Example of what we feature, not for sale yet";
      body.append(kicker, title, note, exampleLine, deal);
    } else {
      deal = document.createElement("a");
      deal.className = "btn";
      deal.href = dealTarget;
      deal.target = "_blank";
      deal.rel = "sponsored noopener noreferrer";
      var label = document.createElement("span");
      label.textContent = /^https:\/\/www\.amazon\.com\//.test(dealTarget) ? "View on Amazon" : "See deal";
      var sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = " for " + item.title + " (affiliate link, opens in a new tab)";
      var arrow = document.createElement("span");
      arrow.innerHTML = ARROW;
      deal.append(label, sr, arrow.firstChild);
      body.append(kicker, title, note, deal);
    }

    article.append(media, body);
    return article;
  }

  function slug(category) {
    return String(category)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function renderFeatured(items) {
    featuredRoot.replaceChildren();
    var featured = items.filter(function (item) {
      return item.featured;
    });
    if (!featured.length) {
      showMessage(
        featuredRoot,
        "load-error",
        'No featured finds yet. In data/finds.json, set "featured" to true on a listing.'
      );
      return;
    }

    var order = ["Home", "Travel", "Fitness"];
    featured.forEach(function (item) {
      if (order.indexOf(item.category) === -1) order.push(item.category);
    });

    order.forEach(function (category) {
      var groupItems = featured.filter(function (item) {
        return item.category === category;
      });
      if (!groupItems.length) return;

      var section = document.createElement("section");
      section.className = "find-group";
      var headingId = "group-" + slug(category);
      section.setAttribute("aria-labelledby", headingId);

      var head = document.createElement("div");
      head.className = "find-group-head";
      var h = document.createElement("h3");
      h.id = headingId;
      h.textContent = category;
      var link = document.createElement("a");
      link.href = "finds.html#" + slug(category);
      link.textContent = "All " + category + " finds";
      head.append(h, link);

      var cards = document.createElement("div");
      cards.className = "card-grid";
      groupItems.forEach(function (item) {
        cards.appendChild(createCard(item, 4));
      });

      section.append(head, cards);
      featuredRoot.appendChild(section);
    });
  }

  function ensureFilter(category) {
    if (!filters) return;
    var existing = filters.querySelector('[data-filter="' + category + '"]');
    if (existing) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "filter-btn";
    button.setAttribute("data-filter", category);
    button.setAttribute("aria-pressed", "false");
    button.textContent = category;
    filters.appendChild(button);
  }

  function categoryFromHash(categories) {
    var hash = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    if (!hash || hash === "all") return "all";
    for (var i = 0; i < categories.length; i++) {
      if (slug(categories[i]) === hash) return categories[i];
    }
    return "all";
  }

  function renderAll(items) {
    var categories = ["Home", "Travel", "Fitness"];
    items.forEach(function (item) {
      if (categories.indexOf(item.category) === -1) categories.push(item.category);
      ensureFilter(item.category);
    });

    grid.replaceChildren();
    if (!items.length) {
      showMessage(grid, "load-error", "No finds yet. Add listings in data/finds.json.");
      if (status) status.textContent = "Showing 0 finds.";
      return;
    }

    items.forEach(function (item) {
      grid.appendChild(createCard(item, 3));
    });

    function applyFilter(category, updateHash) {
      var cards = grid.querySelectorAll(".card");
      var visible = 0;
      cards.forEach(function (card) {
        var show = category === "all" || card.getAttribute("data-category") === category;
        card.hidden = !show;
        if (show) visible += 1;
      });
      filters.querySelectorAll("[data-filter]").forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-filter") === category ? "true" : "false");
      });
      if (heading) heading.textContent = category === "all" ? "All finds" : category + " finds";
      if (status) status.textContent = "Showing " + visible + " of " + cards.length + " finds.";
      if (updateHash) {
        var next = category === "all" ? window.location.pathname + window.location.search : "#" + slug(category);
        window.history.replaceState(null, "", next);
      }
    }

    filters.addEventListener("click", function (event) {
      var button = event.target.closest("[data-filter]");
      if (!button) return;
      applyFilter(button.getAttribute("data-filter"), true);
    });

    applyFilter(categoryFromHash(categories), false);
  }

  function normalize(data) {
    var list = data && Array.isArray(data.finds) ? data.finds : null;
    if (!list) throw new Error("finds array missing");
    return list
      .filter(function (item) {
        return (
          item &&
          typeof item.id === "string" &&
          item.id.trim() &&
          typeof item.category === "string" &&
          item.category.trim() &&
          typeof item.title === "string" &&
          item.title.trim() &&
          typeof item.note === "string" &&
          item.note.trim()
        );
      })
      .map(function (item) {
        return {
          id: item.id.trim(),
          category: item.category.trim(),
          title: item.title.trim(),
          note: item.note.trim(),
          featured: item.featured === true,
          example: item.example !== false,
          dealUrl: item.dealUrl,
          image: item.image,
          imageAlt: typeof item.imageAlt === "string" ? item.imageAlt.trim() : ""
        };
      });
  }

  fetch("data/finds.json", { headers: { Accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("Could not load finds");
      return response.json();
    })
    .then(function (data) {
      var items = normalize(data);
      if (featuredRoot) renderFeatured(items);
      if (grid) renderAll(items);
    })
    .catch(function () {
      var message = "More finds are on the Finds page.";
      /* Keep any finds already written into the page. */
      if (featuredRoot && !featuredRoot.querySelector(".card")) showMessage(featuredRoot, "load-error", message);
      if (grid && !grid.querySelector(".card")) showMessage(grid, "load-error", message);
      if (status && grid && grid.querySelector(".card")) status.textContent = "Showing " + grid.querySelectorAll(".card").length + " finds.";
      else if (status) status.textContent = "Finds did not load.";
    });
})();
