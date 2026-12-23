/* Small promotional card on the homepage and winter-gear page. */
(function () {
  var STORAGE_KEY = "savvygrove-promo-popup-dismissed";
  var DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
  var DELAY_MS = 8000;
  var popup = document.getElementById("promo-popup");
  if (!popup) return;

  function readDismissedAt() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var ts = raw ? parseInt(raw, 10) : 0;
      return ts > 0 ? ts : 0;
    } catch (err) {
      return 0;
    }
  }

  function dismissedRecently() {
    var ts = readDismissedAt();
    return ts > 0 && Date.now() - ts < DISMISS_MS;
  }

  function rememberDismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch (err) {
      /* Ignore private-mode storage failures; the card still closes. */
    }
  }

  if (dismissedRecently()) return;

  var shown = false;
  var timer = 0;
  var closeBtn = popup.querySelector(".promo-popup-close");

  function scrolledPartway() {
    var doc = document.documentElement;
    var maxScroll = Math.max((doc.scrollHeight || 0) - window.innerHeight, 1);
    return window.scrollY >= 280 || window.scrollY / maxScroll >= 0.25;
  }

  function show() {
    if (shown || dismissedRecently()) return;
    shown = true;
    if (timer) window.clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
    popup.hidden = false;
    window.requestAnimationFrame(function () {
      popup.classList.add("is-visible");
    });
  }

  function hide() {
    if (popup.hidden) return;
    popup.classList.remove("is-visible");
    popup.hidden = true;
    rememberDismiss();
    document.removeEventListener("keydown", onKey);
  }

  function onScroll() {
    if (scrolledPartway()) show();
  }

  function onKey(event) {
    if (event.key === "Escape" && !popup.hidden) hide();
  }

  if (closeBtn) closeBtn.addEventListener("click", hide);
  document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });
  timer = window.setTimeout(show, DELAY_MS);
  if (scrolledPartway()) show();
})();
