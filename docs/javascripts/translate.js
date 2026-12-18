/* Language dropdown in the top bar, powered by Google Translate.
   Google's script loads only once a reader picks a language. */
(function () {
  var LANGS = [
    ["en", "English (original)"], ["bn", "বাংলা (Bengali)"], ["hi", "हिन्दी (Hindi)"], ["ur", "اردو (Urdu)"],
    ["ar", "العربية (Arabic)"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"],
    ["pt", "Português"], ["ru", "Русский"], ["tr", "Türkçe"], ["id", "Bahasa Indonesia"],
    ["zh-CN", "中文 (简体)"], ["ja", "日本語"], ["ko", "한국어"]
  ];
  var scriptRequested = false;

  function markNoTranslate() {
    document.querySelectorAll("pre, code, svg, .md-nav, .md-header").forEach(function (el) {
      if (el.getAttribute("translate") !== "no") {
        el.classList.add("notranslate");
        el.setAttribute("translate", "no");
      }
    });
  }

  window.initGoogleTranslate = function () {
    new google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false }, "google_translate_element");
  };

  function setCookie(lang) {
    var v = lang === "en" ? "" : "/en/" + lang;
    var exp = lang === "en" ? "; expires=Thu, 01 Jan 1970 00:00:00 GMT" : "";
    document.cookie = "googtrans=" + v + "; path=/" + exp;
  }

  function applyWhenReady(lang, tries) {
    var combo = document.querySelector("select.goog-te-combo");
    if (combo) {
      combo.value = lang;
      combo.dispatchEvent(new Event("change"));
    } else if (tries < 50) {
      setTimeout(function () { applyWhenReady(lang, tries + 1); }, 200);
    }
  }

  function choose(lang) {
    var label = document.getElementById("translate-label");
    if (lang === "en") {
      setCookie("en");
      location.reload();
      return;
    }
    setCookie(lang);
    label.textContent = lang.toUpperCase();
    if (!scriptRequested) {
      scriptRequested = true;
      var s = document.createElement("script");
      s.src = "https://translate.google.com/translate_a/element.js?cb=initGoogleTranslate";
      document.body.appendChild(s);
    }
    applyWhenReady(lang, 0);
  }

  function build() {
    var inner = document.querySelector(".md-header__inner");
    if (!inner || document.getElementById("translate-menu")) return;
    var wrap = document.createElement("div");
    wrap.id = "translate-menu";
    wrap.className = "notranslate";
    wrap.setAttribute("translate", "no");
    var items = LANGS.map(function (l) {
      return '<li><button type="button" data-lang="' + l[0] + '">' + l[1] + "</button></li>";
    }).join("");
    wrap.innerHTML =
      '<button type="button" id="translate-toggle" aria-haspopup="true" aria-expanded="false" title="Translate this page">🌐 <span id="translate-label">Translate</span></button>' +
      '<ul id="translate-list" hidden>' + items + "</ul>" +
      '<div id="google_translate_element" hidden></div>';
    var search = inner.querySelector(".md-search");
    inner.insertBefore(wrap, search || null);

    var list = wrap.querySelector("#translate-list"), toggle = wrap.querySelector("#translate-toggle");
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      list.hidden = !list.hidden;
      toggle.setAttribute("aria-expanded", String(!list.hidden));
    });
    list.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-lang]");
      if (!b) return;
      list.hidden = true;
      choose(b.getAttribute("data-lang"));
    });
    document.addEventListener("click", function () { list.hidden = true; });

    var m = document.cookie.match(/googtrans=\/en\/([\w-]+)/);
    if (m) { document.getElementById("translate-label").textContent = m[1].toUpperCase(); choose(m[1]); }
  }

  function run() { build(); markNoTranslate(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
})();
