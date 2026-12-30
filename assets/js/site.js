/* ECE GAMES 公式サイト 共通スクリプト
   - 日本語 / 英語の切り替え（localStorage に保存）
   - スマートフォン用メニューの開閉
   - フッターの年号 */
(function () {
  "use strict";

  var STORAGE_KEY = "ece-lang";
  var root = document.documentElement;

  function getStoredLang() {
    try {
      var value = localStorage.getItem(STORAGE_KEY);
      if (value === "ja" || value === "en") {
        return value;
      }
    } catch (e) {
      /* localStorage が使えない環境では保存しない */
    }
    return null;
  }

  function saveLang(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {
      /* 保存できなくても言語切り替え自体は動かす */
    }
  }

  function applyLang(lang, save) {
    root.setAttribute("data-lang", lang);
    root.setAttribute("lang", lang);

    var body = document.body;
    if (body) {
      var title = body.getAttribute("data-title-" + lang);
      if (title) {
        document.title = title;
      }
      var desc = body.getAttribute("data-desc-" + lang);
      var meta = document.querySelector('meta[name="description"]');
      if (desc && meta) {
        meta.setAttribute("content", desc);
      }
    }

    var buttons = document.querySelectorAll("[data-lang-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute(
        "aria-label",
        lang === "ja" ? "Switch to English" : "日本語に切り替える"
      );
      buttons[i].setAttribute("title", lang === "ja" ? "Switch to English" : "日本語に切り替える");
    }

    if (save) {
      saveLang(lang);
    }
  }

  function setupLangToggle() {
    var buttons = document.querySelectorAll("[data-lang-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        var current = root.getAttribute("data-lang") === "en" ? "en" : "ja";
        applyLang(current === "ja" ? "en" : "ja", true);
      });
    }

    // URL に ?lang=en / ?lang=ja が付いている場合は、そちらを優先して保存する
    var match = /[?&]lang=(ja|en)(?:&|$)/.exec(window.location.search);
    if (match) {
      applyLang(match[1], true);
    } else {
      applyLang(getStoredLang() || "ja", false);
    }
  }

  function setupNavToggle() {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".nav-toggle");
    if (!header || !toggle) {
      return;
    }

    toggle.addEventListener("click", function () {
      var opened = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", opened ? "true" : "false");
    });

    var links = header.querySelectorAll(".site-nav a");
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", function () {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    }
  }

  function setupYear() {
    var el = document.getElementById("year");
    if (el) {
      el.textContent = String(new Date().getFullYear());
    }
  }

  setupLangToggle();
  setupNavToggle();
  setupYear();
})();
