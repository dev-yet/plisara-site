(function () {
  "use strict";
  var EMAIL = "export@plisara.com";
  var T = window.PLISARA_T;
  var PAGE = document.body.getAttribute("data-page") || "index";
  var LS_KEY = "plisara-lang";
  var TYPES = ["pleated", "hinged", "sliding"];
  var TYPE_KEY = { pleated: "p1Name", hinged: "p2Name", sliding: "p3Name" };
  var BUYER_KEY = { distributor: "optDist", wholesaler: "optWhole", maker: "optMaker", fabricator: "optFab" };

  var current = "en";
  var sel = document.getElementById("lang");
  var navEl = document.getElementById("nav");
  var menuBtn = document.getElementById("menu-btn");

  function fileName() {
    var p = location.pathname.split("/").pop();
    return p === "" ? "index.html" : p;
  }

  function langFromUrl() {
    try {
      var l = new URLSearchParams(location.search).get("lang");
      if (l) { l = l.toLowerCase(); if (T[l]) return l; }
    } catch (e) {}
    return null;
  }

  function initial() {
    var u = langFromUrl();
    if (u) return u;
    try { var s = localStorage.getItem(LS_KEY); if (s && T[s]) return s; } catch (e) {}
    var n = ((navigator.language || "en") + "").slice(0, 2).toLowerCase();
    return T[n] ? n : "en";
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) {}
  }

  /* keep ?lang= on internal page links so the choice survives even without localStorage */
  function updateLinks(lang) {
    var here = fileName();
    var links = document.querySelectorAll("a[href^='index.html'],a[href^='pricing.html']");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var base = a.getAttribute("data-base");
      if (!base) { base = a.getAttribute("href"); a.setAttribute("data-base", base); }
      var hashAt = base.indexOf("#");
      var hash = hashAt >= 0 ? base.slice(hashAt) : "";
      var rest = hashAt >= 0 ? base.slice(0, hashAt) : base;
      var qAt = rest.indexOf("?");
      var path = qAt >= 0 ? rest.slice(0, qAt) : rest;
      var query = qAt >= 0 ? rest.slice(qAt + 1) : "";
      if (path === here && query === "") { a.setAttribute("href", base); continue; }
      var params = new URLSearchParams(query);
      params.set("lang", lang);
      a.setAttribute("href", path + "?" + params.toString() + hash);
    }
  }

  function mailHref(subject, body) {
    return "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function apply(lang) {
    if (!T[lang]) lang = "en";
    current = lang;
    var d = T[lang];
    var root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = d[PAGE + "Title"];
    var metas = {
      "meta[name=description]": PAGE + "Desc",
      "meta[property='og:title']": PAGE + "OgTitle",
      "meta[property='og:description']": PAGE + "OgDesc"
    };
    Object.keys(metas).forEach(function (q) {
      var el = document.querySelector(q);
      if (el) el.setAttribute("content", d[metas[q]]);
    });
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var v = d[nodes[i].getAttribute("data-i18n")];
      if (v !== undefined) nodes[i].textContent = v;
    }
    nodes = document.querySelectorAll("[data-i18n-aria]");
    for (i = 0; i < nodes.length; i++) {
      var a = d[nodes[i].getAttribute("data-i18n-aria")];
      if (a !== undefined) nodes[i].setAttribute("aria-label", a);
    }
    nodes = document.querySelectorAll("[data-i18n-alt]");
    for (i = 0; i < nodes.length; i++) {
      var t = d[nodes[i].getAttribute("data-i18n-alt")];
      if (t !== undefined) nodes[i].setAttribute("alt", t);
    }
    var mails = document.querySelectorAll("[data-mail]");
    for (i = 0; i < mails.length; i++) {
      var kind = mails[i].getAttribute("data-mail");
      mails[i].setAttribute("href", kind === "sample" ? mailHref(d.sampleSubject, d.sampleBody) : mailHref(d.mailSubject, d.mailBody));
    }
    nodes = document.querySelectorAll("[data-mailtext]");
    for (i = 0; i < nodes.length; i++) nodes[i].textContent = EMAIL;
    if (sel) sel.value = lang;
    updateLinks(lang);
    if (typeof window.__plisaraAfterLang === "function") window.__plisaraAfterLang();
  }

  function syncUrl(lang) {
    try {
      var u = new URL(location.href);
      if (u.searchParams.has("lang")) {
        u.searchParams.set("lang", lang);
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      }
    } catch (e) {}
  }

  if (sel) {
    sel.addEventListener("change", function () {
      apply(sel.value);
      remember(sel.value);
      syncUrl(sel.value);
    });
  }

  /* mobile menu */
  function setMenu(open) {
    if (!navEl || !menuBtn) return;
    navEl.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (menuBtn && navEl) {
    menuBtn.addEventListener("click", function () {
      setMenu(!navEl.classList.contains("open"));
    });
    navEl.addEventListener("click", function (e) {
      if (e.target.tagName === "A") setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navEl.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 860) setMenu(false); });
  }

  /* quote form (pricing page only) */
  var form = document.getElementById("quote-form");
  if (form) {
    var preview = document.getElementById("preview");
    var previewText = document.getElementById("preview-text");
    var statusEl = document.getElementById("status");
    var errEl = document.getElementById("err-products");
    var checks = form.querySelectorAll("input[name=products]");
    var shown = false;

    // preselect from ?type=
    try {
      var qt = new URLSearchParams(location.search).get("type");
      if (qt) {
        qt.toLowerCase().split(",").forEach(function (t) {
          t = t.trim();
          if (TYPES.indexOf(t) > -1) {
            for (var k = 0; k < checks.length; k++) if (checks[k].value === t) checks[k].checked = true;
          }
        });
      }
    } catch (e) {}

    var productsOk = function () {
      for (var k = 0; k < checks.length; k++) if (checks[k].checked) return true;
      return false;
    };
    var syncErr = function () {
      if (productsOk()) { errEl.hidden = true; }
    };
    for (var c = 0; c < checks.length; c++) checks[c].addEventListener("change", syncErr);

    var val = function (id) { return (document.getElementById(id).value || "").trim(); };

    var build = function () {
      var d = T[current];
      var col = d.colon;
      var lines = [d.mbGreet, "", d.mbIntro, ""];
      lines.push(d.lblCompany + col + val("f-company"));
      lines.push(d.lblCountry + col + val("f-country"));
      var buyer = document.getElementById("f-buyer").value;
      lines.push(d.lblBuyer + col + (BUYER_KEY[buyer] ? d[BUYER_KEY[buyer]] : ""));
      var picked = [];
      for (var k = 0; k < checks.length; k++) if (checks[k].checked) picked.push(d[TYPE_KEY[checks[k].value]]);
      lines.push(d.lblProducts + col + picked.join(", "));
      if (val("f-qty")) lines.push(d.lblQty + col + val("f-qty"));
      if (val("f-notes")) lines.push(d.lblNotes + col + val("f-notes"));
      if (document.getElementById("f-sample").checked) lines.push(d.mbSamples + col + d.mbYes);
      lines.push(d.lblEmail + col + val("f-email"));
      lines.push("", d.mbBye, val("f-company"));
      return lines.join("\n");
    };

    var valid = function () {
      var ok = form.reportValidity();
      if (ok && !productsOk()) {
        errEl.hidden = false;
        checks[0].focus();
        ok = false;
      }
      return ok;
    };

    var render = function () {
      var text = build();
      previewText.textContent = text;
      preview.hidden = false;
      shown = true;
      return text;
    };

    var say = function (msg, bad) {
      statusEl.textContent = msg;
      statusEl.className = "status" + (bad ? " bad" : "");
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!valid()) return;
      var text = render();
      var d = T[current];
      var href = mailHref(d.quoteSubject, text);
      form.setAttribute("data-mailto", href);
      say("", false);
      window.location.href = href;
    });

    document.getElementById("btn-copy").addEventListener("click", function () {
      if (!valid()) return;
      var text = render();
      var d = T[current];
      var fail = function () { say(d.copyFail, true); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { say(d.copied, false); }, fail);
        } else { fail(); }
      } catch (e) { fail(); }
    });

    window.__plisaraAfterLang = function () {
      if (shown) render();
      statusEl.textContent = "";
    };
  }

  window.__plisaraAfterLang = window.__plisaraAfterLang || null;
  var start = initial();
  apply(start);
  if (langFromUrl()) remember(start);
})();
