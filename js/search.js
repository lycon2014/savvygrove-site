/* Savvy Grove — site-wide search (site-v4).
   Searches pages, sections, gift lists and products from js/search-index.js.
   Results link to the page + anchor of the matching item. */
(function () {
  var box = document.querySelector(".site-search");
  if (!box) return;
  var input = box.querySelector("input");
  var list = box.querySelector(".site-search-results");
  var status = box.querySelector(".site-search-status");
  var clearBtn = box.querySelector(".site-search-clear");
  var index = null;
  var loading = false;
  var results = [];
  var active = -1;

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u2018\u2019']/g, "")
      .replace(/[^a-z0-9$+]+/g, " ")
      .trim();
  }

  function loadIndex(done) {
    if (index) return done();
    if (window.SG_SEARCH_INDEX) {
      index = prepare(window.SG_SEARCH_INDEX);
      return done();
    }
    if (loading) return;
    loading = true;
    var s = document.createElement("script");
    s.src = "js/search-index.js?v=11";
    s.onload = function () {
      loading = false;
      index = prepare(window.SG_SEARCH_INDEX || []);
      done();
    };
    s.onerror = function () {
      loading = false;
      index = [];
      done();
    };
    document.head.appendChild(s);
  }

  function prepare(items) {
    return items.map(function (it) {
      return {
        t: it.t, d: it.d || "", u: it.u, g: it.g,
        nt: norm(it.t),
        all: norm([it.t, it.d, it.k, it.g].join(" "))
      };
    });
  }

  /* Budget shortcuts: "under 25", "$25", "500", "luxury" jump to the matching gift list. */
  function budgetBoost(q, item) {
    var m = q.match(/(?:under|below|less than)?\s*\$?\s*(25|100|500)\b/);
    if (/\bluxury\b/.test(q) && item.u === "luxury-gifts.html") return 60;
    if (/\bpremium\b/.test(q) && item.u === "premium-gifts-500.html") return 60;
    if (!m) return 0;
    var n = m[1];
    if (n === "25" && item.u === "gifts-under-25.html") return 60;
    if (n === "100" && item.u === "gifts-under-100.html") return 60;
    if (n === "500" && item.u === "premium-gifts-500.html") return 60;
    return 0;
  }

  function search(query) {
    var q = norm(query);
    if (!q) return [];
    var words = q.split(" ").filter(function (w) { return w.length > 0; });
    var scored = [];
    index.forEach(function (it) {
      var score = 0;
      var ok = true;
      words.forEach(function (w) {
        if (it.all.indexOf(w) === -1) {
          /* allow simple plural/singular */
          var alt = w.length > 3 && w.charAt(w.length - 1) === "s" ? w.slice(0, -1) : w + "s";
          if (it.all.indexOf(alt) === -1) ok = false;
        }
      });
      if (!ok) {
        score = budgetBoost(q, it);
        if (!score) return;
      } else {
        if (it.nt === q) score += 100;
        else if (it.nt.indexOf(q) === 0) score += 60;
        else if (it.nt.indexOf(q) !== -1) score += 40;
        words.forEach(function (w) {
          if (it.nt.split(" ").indexOf(w) !== -1) score += 12;
          else if (it.nt.indexOf(w) !== -1) score += 6;
          else score += 2;
        });
        if (it.g === "Page") score += 8;
        score += budgetBoost(q, it);
      }
      scored.push({ it: it, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.it.t.localeCompare(b.it.t); });
    return scored.slice(0, 8).map(function (x) { return x.it; });
  }

  function highlight(text, query) {
    var frag = document.createDocumentFragment();
    var words = norm(query).split(" ").filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    var lower = text.toLowerCase();
    var pos = 0;
    while (pos < text.length) {
      var best = -1, len = 0;
      words.forEach(function (w) {
        var i = lower.indexOf(w, pos);
        if (i !== -1 && (best === -1 || i < best)) { best = i; len = w.length; }
      });
      if (best === -1) { frag.appendChild(document.createTextNode(text.slice(pos))); break; }
      if (best > pos) frag.appendChild(document.createTextNode(text.slice(pos, best)));
      var mark = document.createElement("mark");
      mark.textContent = text.slice(best, best + len);
      frag.appendChild(mark);
      pos = best + len;
    }
    return frag;
  }

  function close() {
    list.hidden = true;
    list.replaceChildren();
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
    results = [];
  }

  function render(query) {
    list.replaceChildren();
    active = -1;
    input.removeAttribute("aria-activedescendant");
    if (!norm(query)) {
      close();
      status.textContent = "";
      clearBtn.hidden = true;
      return;
    }
    clearBtn.hidden = false;
    results = search(query);
    if (!results.length) {
      var none = document.createElement("li");
      none.className = "site-search-empty";
      none.textContent = "No matches for \u201c" + query.trim() + "\u201d. Try \u201cgift for her\u201d, \u201cunder 25\u201d or \u201ctravel\u201d.";
      list.appendChild(none);
      status.textContent = "No matches.";
    } else {
      results.forEach(function (it, i) {
        var li = document.createElement("li");
        li.setAttribute("role", "option");
        li.id = "site-search-opt-" + i;
        li.setAttribute("aria-selected", "false");
        var a = document.createElement("a");
        a.href = it.u;
        a.tabIndex = -1;
        var t = document.createElement("span");
        t.className = "site-search-title";
        t.appendChild(highlight(it.t, query));
        var meta = document.createElement("span");
        meta.className = "site-search-meta";
        meta.textContent = it.g === "Page" || it.g === "Section" || it.g === "Category" ? it.d : it.g + (it.d ? " \u00b7 " + it.d : "");
        a.append(t, meta);
        li.appendChild(a);
        list.appendChild(li);
      });
      status.textContent = results.length + (results.length === 1 ? " result." : " results.");
    }
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function setActive(i) {
    var opts = list.querySelectorAll('[role="option"]');
    if (!opts.length) return;
    if (i < 0) i = opts.length - 1;
    if (i >= opts.length) i = 0;
    opts.forEach(function (o, n) {
      o.setAttribute("aria-selected", n === i ? "true" : "false");
    });
    active = i;
    input.setAttribute("aria-activedescendant", opts[i].id);
    opts[i].scrollIntoView({ block: "nearest" });
  }

  function go(href) {
    var hashAt = href.indexOf("#");
    var page = hashAt === -1 ? href : href.slice(0, hashAt);
    var here = location.pathname.split("/").pop() || "index.html";
    if (here === "") here = "index.html";
    var samePage = page === here || (here.replace(/\.html$/, "") === page.replace(/\.html$/, ""));
    if (samePage && hashAt !== -1) {
      close();
      input.blur();
      var id = href.slice(hashAt + 1);
      if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
      scrollToId(id);
    } else {
      location.href = href;
    }
  }

  function scrollToId(id) {
    var tries = 0;
    (function attempt() {
      var el = document.getElementById(id);
      if (el && !el.closest("[hidden]")) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.classList.add("search-hit");
        setTimeout(function () { el.classList.remove("search-hit"); }, 2600);
        return;
      }
      if (el && el.closest("[hidden]")) {
        /* a find hidden by a category filter: show all finds first */
        var all = document.querySelector('.filter-btn[data-filter="all"]');
        if (all) all.click();
      }
      if (++tries < 30) setTimeout(attempt, 100);
    })();
  }

  input.addEventListener("focus", function () { loadIndex(function () {}); });
  input.addEventListener("input", function () {
    var q = input.value;
    loadIndex(function () { if (input.value === q) render(q); });
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (list.hidden && input.value) render(input.value); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Enter") {
      var pick = active >= 0 ? results[active] : results[0];
      if (pick) { e.preventDefault(); go(pick.u); }
    } else if (e.key === "Escape") {
      if (!list.hidden) { close(); } else { input.value = ""; clearBtn.hidden = true; }
    }
  });
  list.addEventListener("mousedown", function (e) { e.preventDefault(); });
  list.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    go(a.getAttribute("href"));
  });
  clearBtn.addEventListener("click", function () {
    input.value = "";
    close();
    clearBtn.hidden = true;
    status.textContent = "";
    input.focus();
  });
  document.addEventListener("click", function (e) {
    if (!box.contains(e.target)) close();
  });
  input.addEventListener("focus", function () {
    if (input.value && list.hidden) loadIndex(function () { render(input.value); });
  });

  /* Arriving from another page with a product anchor (e.g. finds load late). */
  if (location.hash.length > 1) {
    var id = decodeURIComponent(location.hash.slice(1));
    if (/^(p-|find-|featured-)/.test(id)) scrollToId(id);
  }
  window.addEventListener("hashchange", function () {
    var id = decodeURIComponent(location.hash.slice(1));
    if (/^(p-|find-|featured-)/.test(id)) scrollToId(id);
  });
})();
