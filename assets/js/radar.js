/* Creator Radar sales page (written by Claude).
   1. Checkout: every [data-checkout] button goes to the Stripe Payment Link in config.js (card required, 7-day trial).
   2. Price: founding $9 while radarCheckout.foundingOpen is true, otherwise $19.
   3. Picks: renders the hero pick, proof rows, the free sample and the locked cards from radar/data/latest.json
      (format written by the daily Radar run). The HTML already holds a good copy if the file can't load.
   4. Feedback: Save / Not for me / I made it on the sample, posted to the Netlify form "radar-feedback". */
(function () {
  "use strict";
  var cfg = (window.IP_CONFIG || {}).radarCheckout || {};
  var founding = cfg.foundingOpen !== false;
  var link = founding ? (cfg.founding || "") : (cfg.standard || "");
  var q = new URLSearchParams(location.search);
  var campaign = (q.get("utm_campaign") || "").slice(0, 80);

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }

  /* ---------- Price state ---------- */
  if (!founding) {
    $$("[data-founding-only]").forEach(function (n) { n.hidden = true; });
    $$("[data-price-amount]").forEach(function (n) { n.textContent = "$19"; });
    $$("[data-price-line]").forEach(function (n) { n.textContent = "Then $19/month."; });
    $$("[data-price-short]").forEach(function (n) { n.textContent = "then $19/mo"; });
    $$("[data-price-sub]").forEach(function (n) { n.textContent = "The 20 founding spots are taken. Everything is included."; });
  }

  /* ---------- Checkout ---------- */
  function checkoutUrl() {
    if (!/^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com)\//.test(link)) return "";
    var u = new URL(link);
    // Lets us see which invite or ad a subscriber came from (letters, numbers, - and _ only).
    var ref = campaign.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 190);
    if (ref) u.searchParams.set("client_reference_id", ref);
    return u.toString();
  }
  var url = checkoutUrl();
  $$("[data-checkout]").forEach(function (a) {
    if (url) { a.href = url; a.rel = "noopener"; return; }
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var scope = a.closest("section") || document;
      var msg = $(".rd-checkout-msg", scope);
      if (!msg) {
        var pricing = document.getElementById("pricing");
        pricing.scrollIntoView({ behavior: "smooth" });
        msg = $(".rd-checkout-msg", pricing);
      }
      msg.textContent = "Card checkout opens in the next day or so. Nothing was charged. Check back soon, or DM @insightpursuithq on Instagram and we'll send you the link.";
      msg.hidden = false;
    });
  });
  if (cfg.manage) $$("[data-manage-text]").forEach(function (n) {
    n.innerHTML = 'use <a href="' + esc(cfg.manage) + '" target="_blank" rel="noopener">this page</a>';
  });

  /* ---------- Picks from the daily file ---------- */
  var edition = "2026-11-30";
  function longDate(iso) {
    var d = new Date(iso + "T12:00:00Z");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-US", { day: "numeric", month: "long", timeZone: "UTC" });
  }
  // Trust labels (blueprint #34): Official, Verified, Unconfirmed, Player reports, Disputed, False.
  // The old three (Confirmed, Unverified, Likely false) are still accepted for now.
  var GOOD = /^(official|verified|confirm)/i, BAD = /^(disputed|false|likely false)/i;
  function badgeClass(b) {
    b = String(b || "");
    if (GOOD.test(b)) return "badge-ok";
    if (BAD.test(b)) return "badge-no";
    return "badge-unv";
  }
  function slug(s) { return String(s || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  // Hooks (from the daily file, 4 Dec on): pick.hook = { hook_line, hook_type[], first_second, shape, ... }.
  // Top 3 picks show three lines; the others show just the type tag. No hook, nothing shown.
  function hookTypes(h) {
    var t = h && h.hook_type; if (!t) return "";
    return (Array.isArray(t) ? t : [t]).filter(Boolean).join(", ");
  }
  function hookLines(h) {
    if (!h || !h.hook_line) return "";
    var t = hookTypes(h), out = '<div class="rd-hook"><p><span>Hook</span><b>&ldquo;' + esc(h.hook_line) + '&rdquo;</b>' + (t ? ' <i>(' + esc(t) + ')</i>' : '') + '</p>';
    if (h.first_second && !/not checked/i.test(h.first_second)) out += '<p><span>First second</span>' + esc(h.first_second) + '</p>';
    if (h.shape) out += '<p><span>Shape</span>' + esc(h.shape) + '</p>';
    return out + '</div>';
  }
  function hookTag(h) { var t = hookTypes(h); return t ? '<span class="rd-hook-tag">' + esc(t) + '</span>' : ""; }
  function putHook(parent, html, before) {
    var old = $(".rd-hook, .rd-hook-tag", parent); if (old) old.remove();
    if (!html) return;
    var w = document.createElement("div"); w.innerHTML = html;
    parent.insertBefore(w.firstChild, before || null);
  }

  function render(data) {
    var picks = (data && data.picks || []).filter(function (p) { return p && p.title; })
      .sort(function (a, b) { return a.rank - b.rank; });
    if (picks.length < 3) return;
    edition = data.edition || edition;
    $$("[data-edition-long]").forEach(function (n) { n.textContent = longDate(edition); });

    $$("[data-scanned]").forEach(function (n) { if (data.videos_scanned) n.textContent = fmt(data.videos_scanned); });
    var top = picks.slice(0, 3);
    function inTop(p) { return top.indexOf(p) !== -1; }

    // Breakouts: views divided by channel subscribers. Leave out "Skip" picks and debunks.
    var scored = picks.filter(function (p) {
      return p.source_views && p.source_subs && !BAD.test(p.trust_badge || "") && !/^skip\b/i.test(p.title);
    });
    scored.sort(function (a, b) { return b.source_views / b.source_subs - a.source_views / a.source_subs; });
    // Featured pick: the daily file can name one ("featured_rank"); otherwise the strongest Confirmed breakout.
    var s = picks.filter(function (p) { return p.rank === data.featured_rank; })[0] ||
      scored.filter(function (p) { return GOOD.test(p.trust_badge || ""); })[0] || scored[0] || top[0];
    scored = scored.filter(function (p) { return p !== s; });

    // Instagram/TikTok picks count followers, not subscribers (28 Dec). (written by Claude)
    function audience(p) { return /^(instagram|tiktok)$/i.test(p.platform || "") ? "followers" : "subscribers"; }
    // Hero: the day's strongest breakout, in one glance.
    if (s.source_views && s.source_subs) {
      $("#hp-title").textContent = s.title;
      $("#hp-subs").textContent = fmt(s.source_subs);
      var hsl = $("#hp-subs-l"); if (hsl) hsl.textContent = audience(s);
      $("#hp-views").textContent = fmt(s.source_views);
      $("#hp-comp").textContent = s.competition || "";
      $("#hp-sugg").textContent = s.suggested_title || "";
      var hb = $("#hp-badge"); hb.className = "badge " + badgeClass(s.trust_badge); hb.textContent = s.trust_badge || "Unconfirmed";
      var hp = $(".rd-hero-pick"); putHook(hp, inTop(s) ? hookLines(s.hook) : hookTag(s.hook), $(".rd-hp-make", hp));
    }
    // Proof rows: the next 3 breakouts.
    var proof = scored.slice(0, 3);
    if (proof.length === 3) $("#proof-list").innerHTML = proof.map(function (p) {
      return '<div class="rd-proof-row"><span class="rd-proof-t">' + esc(p.title) + '</span><span class="rd-proof-n"><b>' + fmt(p.source_subs) +
        '</b> ' + (audience(p) === "followers" ? "followers" : "subs") + '</span><span class="rd-proof-v"><b>' + fmt(p.source_views) + "</b> views</span>" +
        (hookTag(p.hook) ? '<span class="rd-proof-h">' + hookTag(p.hook) + "</span>" : "") + "</div>";
    }).join("");

    var card = $("#sample-pick");
    // The feedback payload names exactly this card: its edition, rank, video and the
    // sha256 of the daily file it came from (same digest as creator-radar/delivery). (written by Claude)
    card.dataset.card = slug(s.title);
    card.dataset.edition = edition;
    card.dataset.rank = s.rank;
    card.dataset.videoId = (String(s.source_url || "").match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/) || [])[1] || "";
    card.dataset.digest = data._digest || "";
    $$("[data-sample-edition-long]").forEach(function (n) { n.textContent = longDate(edition); });
    function set(f, v) { var n = $('[data-f="' + f + '"]', card); if (n) n.textContent = v || ""; }
    set("rank", pad(s.rank));
    set("title", s.title);
    ["what_to_make", "why_now", "competition", "trust_note", "angle"].forEach(function (f) { set(f, s[f]); });
    set("suggested_title", s.suggested_title);
    var badge = $('[data-f="badge"]', card);
    badge.className = "badge " + badgeClass(s.trust_badge); badge.textContent = s.trust_badge || "Unconfirmed";
    var stat = $('[data-f="stat"]', card);
    if (s.source_views && s.source_subs) {
      stat.className = "rd-stat";
      stat.innerHTML = "<div><b>" + fmt(s.source_views) + "</b><span>views</span></div><div><b>" + fmt(s.source_subs) +
        "</b><span>" + (audience(s) === "followers" ? "followers" : "channel subscribers") + "</span></div><div><b>" + fmt(Math.round(s.source_views / s.source_subs)) + "×</b><span>breakout</span></div>";
    } else if (s.signal) { stat.className = "rd-stat-text"; stat.textContent = s.signal; }
    putHook(card, inTop(s) ? hookLines(s.hook) : hookTag(s.hook), $(".rd-dl", card));
    var src = $('[data-f="source"]', card);
    if (s.source_url && /^https:\/\//.test(s.source_url)) src.innerHTML = '<a href="' + esc(s.source_url) + '" target="_blank" rel="noopener">See the video behind this pick ↗</a>';
    else src.hidden = true;

    var locked = top.filter(function (p) { return p !== s; }).slice(0, 2);
    $$(".rd-lock-card").forEach(function (c, i) {
      var p = locked[i]; if (!p) { c.hidden = true; return; }
      $(".rd-pick-rank b", c).textContent = pad(p.rank);
      $(".rd-lock-t", c).textContent = p.title;
      putHook(c, hookLines(p.hook), $(".rd-blur", c));
    });
  }

  /* Daily picks are read straight from GitHub (main), so a new edition needs no
     Netlify deploy. Falls back to the copy deployed with the site. (written by Claude) */
  var GH_DATA = "https://raw.githubusercontent.com/InsightPursuit/insightpursuit-website/main/radar/data/";
  function getJSON(name) {
    return fetch(GH_DATA + name + "?t=" + Math.floor(Date.now() / 300000), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw r; return r.text(); })
      .catch(function () {
        return fetch("data/" + name, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : null; });
      })
      .then(function (t) {
        if (t == null) return null;
        var d = JSON.parse(t);
        if (!d || typeof d !== "object") return d;
        if (!(window.crypto && crypto.subtle && window.TextEncoder)) { d._digest = sha256Hex(t); return d; }
        return crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)).then(function (h) {
          d._digest = Array.prototype.map.call(new Uint8Array(h), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
          return d;
        }, function () { d._digest = sha256Hex(t); return d; });
      });
  }
  window.ipRadarGetJSON = getJSON;

  // Plain-JS SHA-256 of the UTF-8 text, used only when Web Crypto is missing,
  // so the feedback digest is never blank on a normal load. (written by Claude)
  function sha256Hex(str) {
    var b = unescape(encodeURIComponent(str)), n = b.length, i, j;
    var K = [], H = [], p = 0, c = 2;
    function fr(x) { return ((x - (x | 0)) * 4294967296) | 0; }
    while (p < 64) { for (j = 2; j * j <= c; j++) if (c % j === 0) break; if (j * j > c) { if (p < 8) H[p] = fr(Math.pow(c, 1 / 2)); K[p++] = fr(Math.pow(c, 1 / 3)); } c++; }
    var w = [], words = [];
    for (i = 0; i < n; i++) words[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
    words[n >> 2] |= 0x80 << (24 - (n % 4) * 8);
    var L = (((n + 8) >> 6) + 1) * 16; words[L - 1] = n * 8; words[L - 2] = Math.floor(n / 536870912);
    function r(x, y) { return (x >>> y) | (x << (32 - y)); }
    for (i = 0; i < L; i += 16) {
      var a = H.slice(0);
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = words[i + j] | 0;
        else { var x1 = w[j - 15], x2 = w[j - 2];
          w[j] = (w[j - 16] + (r(x1, 7) ^ r(x1, 18) ^ (x1 >>> 3)) + w[j - 7] + (r(x2, 17) ^ r(x2, 19) ^ (x2 >>> 10))) | 0; }
        var t1 = a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + w[j];
        var t2 = (r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]));
        a.pop(); a.unshift((t1 + t2) | 0); a[4] = (a[4] + t1) | 0;
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    var o = ""; for (j = 0; j < 8; j++) o += ("00000000" + (H[j] >>> 0).toString(16)).slice(-8);
    return o;
  }


  /* ---------- Hook of the week (Research writes data/hook-of-the-week.json weekly) ---------- */
  function renderHookWeek(w) {
    var sec = document.getElementById("hook-week");
    if (!sec || !w || !w.hook_type || !w.formula) return;
    var ex = (w.examples || []).filter(function (e) { return e && e.title && e.views && e.subs; }).slice(0, 3);
    if (!ex.length) return;
    $(".rd-hw-type", sec).textContent = "\u201c" + w.hook_type + "\u201d" + (w.week ? " \u00b7 " + w.week : "");
    $(".rd-hw-hook", sec).textContent = w.hook || "";
    $(".rd-hw-why", sec).textContent = w.why || "";
    $(".rd-hw-formula b", sec).textContent = w.formula;
    // Our own result shows only once it has real numbers.
    var own = w.own_result, ownEl = $(".rd-hw-own", sec);
    if (own && own.text && (own.views || own.before || own.after)) { ownEl.textContent = own.text; ownEl.hidden = false; }
    $(".rd-hw-ex", sec).innerHTML = ex.map(function (e) {
      var t = esc(e.title), link = /^https:\/\//.test(e.url || "") ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + t + " \u2197</a>" : t;
      return '<div class="rd-hw-row"><span class="rd-hw-t">' + link + '</span><span class="rd-proof-n"><b>' + fmt(e.subs) +
        '</b> ' + (audience(p) === "followers" ? "followers" : "subs") + '</span><span class="rd-proof-v"><b>' + fmt(e.views) + "</b> views</span></div>";
    }).join("");
    sec.hidden = false;
  }
  getJSON("hook-of-the-week.json")
    .then(renderHookWeek)
    .catch(function () { /* block stays hidden */ });

  getJSON("latest.json")
    .then(function (d) { if (d) render(d); })
    .catch(function () { /* keep the copy already in the page */ })
    .then(addFeedback);

  /* ---------- Feedback on the sample ---------- */
  function addFeedback() {
    var card = $("#sample-pick"); if (!card || $(".rd-fb", card)) return;
    var vid = ""; try { vid = localStorage.getItem("ipRadarVisitor") || ""; if (!vid) { vid = Math.random().toString(36).slice(2, 10); localStorage.setItem("ipRadarVisitor", vid); } } catch (e) {}
    var row = document.createElement("div"); row.className = "rd-fb"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Your verdict on this pick");
    var note = document.createElement("span"); note.className = "rd-fb-note";
    [["save", "Save"], ["not-for-me", "Not for me"], ["made-it", "I made it"]].forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a[1]; b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        $$("button", row).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true"); note.textContent = "Sending…";
        var body = new URLSearchParams({ "form-name": "radar-feedback", card: card.dataset.card || "", action: a[0], campaign: campaign, visitor: vid,
          edition: card.dataset.edition || "", rank: card.dataset.rank || "", video_id: card.dataset.videoId || "", digest: card.dataset.digest || "" });
        fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() })
          .then(function (r) { note.textContent = r.ok ? "Thanks, noted." : "Didn't send. Try again?"; })
          .catch(function () { note.textContent = "Didn't send. Try again?"; });
      });
      row.appendChild(b);
    });
    row.appendChild(note); card.appendChild(row);
  }

  /* ---------- Sticky CTA on phones ---------- */
  var sticky = document.getElementById("rd-sticky");
  var heroCta = $(".rd-hero .rd-hcta"), pricing = document.getElementById("pricing"), fin = $(".rd-final");
  if (sticky && heroCta && "IntersectionObserver" in window) {
    var seen = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target === heroCta ? "hero" : e.target === pricing ? "price" : "fin"] = e.isIntersecting; });
      var show = !seen.hero && !seen.price && !seen.fin && heroCta.getBoundingClientRect().top < 0;
      sticky.classList.toggle("show", show); sticky.setAttribute("aria-hidden", show ? "false" : "true");
      $("a", sticky).tabIndex = show ? 0 : -1;
    });
    [heroCta, pricing, fin].forEach(function (n) { if (n) io.observe(n); });
  }
})();
