/* S#!ttie Holders and HOSKY Rewards: unofficial community page.
   Plain JS, no dependencies, no external requests. Data comes from data.js (window.SHITTIE_DATA). */
(function () {
  "use strict";

  var D = window.SHITTIE_DATA;
  var $ = function (id) { return document.getElementById(id); };

  if (!D || !D.wallets || !D.shitties) {
    $("summary").textContent = "The data file (data.js) did not load.";
    return;
  }

  var META = D.meta || {};
  var EPOCH = META.epoch || 676;
  var PREV = META.prevEpoch || EPOCH - 1;
  var RANK_OF = META.rankOf || null;

  // ---------- model ----------
  var SHITTIES = D.shitties.map(function (s, i) {
    return {
      i: i, name: s.name, color: s.color || "", hex: s.hex || "", mint: s.mint || "",
      pay: s.pay || "", w: s.w, named: !!s.named
    };
  });
  var WALLETS = D.wallets.map(function (w, i) {
    var mine = SHITTIES.filter(function (s) { return s.w === i; });
    return {
      i: i, stake: w.stake || "", pay: w.pay || "", pays: w.pays && w.pays.length ? w.pays : (w.pay ? [w.pay] : []),
      handles: (w.handles || []).join("; "), handleList: w.handles || [],
      poolTicker: w.poolTicker || "", poolName: w.poolName || "", poolId: w.poolId || "",
      status: w.status || "", inSheet: !!w.inSheet,
      e676: typeof w.e676 === "number" ? w.e676 : null,
      e675: typeof w.e675 === "number" ? w.e675 : null,
      total: typeof w.total === "number" ? w.total : null,
      rank: typeof w.rank === "number" ? w.rank : null,
      count: mine.length, mine: mine, names: mine.map(function (s) { return s.name; })
    };
  });

  // ---------- helpers ----------
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, v === true ? "" : String(v));
    });
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function fmt(n) { return n === null || n === undefined ? "\u2014" : n.toLocaleString("en-US"); }
  function change(w) { return w.e676 !== null && w.e675 !== null ? w.e676 - w.e675 : null; }
  function fmtChange(w) {
    var d = change(w);
    if (d === null) return "\u2014";
    return (d > 0 ? "+" : d < 0 ? "\u2212" : "") + Math.abs(d).toLocaleString("en-US");
  }
  function shortAddr(a) { return a.length > 22 ? a.slice(0, 12) + "\u2026" + a.slice(-6) : a; }
  function parseNum(s) {
    var t = String(s || "").replace(/[, _]/g, "").trim().toLowerCase();
    if (!t) return null;
    var m = t.match(/^([0-9]*\.?[0-9]+)([kmb])?$/);
    if (!m) return null;
    var mult = m[2] === "k" ? 1e3 : m[2] === "m" ? 1e6 : m[2] === "b" ? 1e9 : 1;
    return parseFloat(m[1]) * mult;
  }
  function dim(text) { return el("span", { class: "dim", text: text }); }

  var liveMsg = $("actionmsg");
  var sayTimer = null;
  function say(msg) { liveMsg.textContent = msg; clearTimeout(sayTimer); sayTimer = setTimeout(function () { liveMsg.textContent = ""; }, 4000); }

  function copyText(value, done) {
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = value; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) done(); else say("Copy failed. Select the text and copy it manually.");
      } catch (e) { say("Copy failed. Select the text and copy it manually."); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(done, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  function copyBtn(value, label) {
    if (!value) return null;
    var b = el("button", { type: "button", class: "copy", title: "Copy " + value, "aria-label": "Copy " + label + " " + value, text: "Copy" });
    b.addEventListener("click", function () {
      copyText(value, function () {
        b.textContent = "Copied"; b.classList.add("done");
        say("Copied " + label + ".");
        setTimeout(function () { b.textContent = "Copy"; b.classList.remove("done"); }, 1500);
      });
    });
    return b;
  }

  function addrNode(value, label, full) {
    if (!value) return dim("\u2014");
    return el("span", { class: "addr-wrap" }, [
      el("span", { class: "mono addr", title: value, text: full ? value : shortAddr(value) }),
      copyBtn(value, label)
    ]);
  }
  function swatch(hex) {
    if (!hex) return null;
    var s = el("span", { class: "swatch", "aria-hidden": "true", title: hex });
    s.style.background = hex;
    return s;
  }
  function handlesNode(w) {
    if (!w.handleList.length) return dim("\u2014");
    var all = w.handleList.map(function (h) { return "$" + h; }).join(", ");
    var shown = w.handleList.slice(0, 3).map(function (h) { return "$" + h; }).join(", ");
    return el("span", { class: "handles", title: all, text: shown + (w.handleList.length > 3 ? " +" + (w.handleList.length - 3) + " more" : "") });
  }
  function handlesFull(w) {
    if (!w.handleList.length) return dim("\u2014");
    return el("span", { class: "handles", text: w.handleList.map(function (h) { return "$" + h; }).join(", ") });
  }
  function poolNode(w) {
    if (w.poolTicker) return el("span", { title: w.poolName + " \u00b7 " + w.poolId, text: w.poolTicker });
    return dim(w.stake ? "none" : "\u2014");
  }
  function sheetText(w) { return w.inSheet ? "Yes" : "Not in sheet"; }

  // ---------- state ----------
  var SORT_KEYS = ["name", "mint", "stake", "pool", "handles", "sheet", "count", "e676", "e675", "change", "rank", "total"];
  var DEFAULT_DIR = { name: 1, mint: 1, stake: 1, pool: 1, handles: 1, rank: 1, sheet: -1, count: -1, e676: -1, e675: -1, change: -1, total: -1 };
  var state = { q: "", view: "shittie", sheet: "all", pool: "all", min: "", max: "", multi: false, sort: "e676", dir: -1 };

  function readUrl() {
    var p = new URLSearchParams(location.search);
    if (p.has("q")) state.q = p.get("q");
    if (p.get("view") === "wallet") state.view = "wallet";
    if (["in", "out"].indexOf(p.get("sheet")) >= 0) state.sheet = p.get("sheet");
    if (p.has("pool")) state.pool = p.get("pool");
    if (p.has("min")) state.min = p.get("min");
    if (p.has("max")) state.max = p.get("max");
    state.multi = p.get("multi") === "1";
    if (SORT_KEYS.indexOf(p.get("sort")) >= 0) state.sort = p.get("sort");
    if (p.get("dir") === "asc") state.dir = 1; else if (p.get("dir") === "desc") state.dir = -1;
    else state.dir = DEFAULT_DIR[state.sort];
  }
  function writeUrl() {
    var p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.view !== "shittie") p.set("view", state.view);
    if (state.sheet !== "all") p.set("sheet", state.sheet);
    if (state.pool !== "all") p.set("pool", state.pool);
    if (state.min) p.set("min", state.min);
    if (state.max) p.set("max", state.max);
    if (state.multi) p.set("multi", "1");
    if (state.sort !== "e676") p.set("sort", state.sort);
    if (state.dir !== DEFAULT_DIR[state.sort]) p.set("dir", state.dir === 1 ? "asc" : "desc");
    var qs = p.toString();
    var url = location.pathname + (qs ? "?" + qs : "") + location.hash;
    try { history.replaceState(null, "", url); } catch (e) { /* file:// may refuse */ }
  }

  // ---------- controls ----------
  var qEl = $("q"), sheetEl = $("sheet"), poolEl = $("pool"), minEl = $("min"), maxEl = $("max"), multiEl = $("multi");

  // pool options
  (function () {
    var seen = {};
    WALLETS.forEach(function (w) { if (w.poolTicker) seen[w.poolTicker] = (seen[w.poolTicker] || 0) + 1; });
    Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); }).forEach(function (t) {
      poolEl.appendChild(el("option", { value: t, text: t + " (" + seen[t] + ")" }));
    });
    poolEl.appendChild(el("option", { value: "none", text: "No pool delegated" }));
  })();

  function syncControls() {
    qEl.value = state.q;
    sheetEl.value = state.sheet;
    poolEl.value = state.pool;
    if (poolEl.value !== state.pool) { poolEl.value = "all"; state.pool = "all"; }
    minEl.value = state.min;
    maxEl.value = state.max;
    multiEl.checked = state.multi;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="view"]'), function (r) { r.checked = r.value === state.view; });
  }

  // ---------- filtering ----------
  function walletText(w) {
    return [w.stake, w.pays.join(" "), w.handles, w.poolTicker, w.poolName, w.poolId, w.status].join(" ").toLowerCase();
  }
  function shittieText(s) {
    return [s.name, s.color, s.hex, s.hex.replace("#", ""), s.mint, s.pay].join(" ").toLowerCase();
  }
  function compute() {
    var terms = state.q.toLowerCase().replace(/\$/g, " ").split(/\s+/).filter(Boolean);
    var minV = parseNum(state.min), maxV = parseNum(state.max);
    function walletPasses(w) {
      if (state.sheet === "in" && !w.inSheet) return false;
      if (state.sheet === "out" && w.inSheet) return false;
      if (state.multi && w.count < 2) return false;
      if (state.pool === "none" && w.poolTicker) return false;
      if (state.pool !== "all" && state.pool !== "none" && w.poolTicker !== state.pool) return false;
      if (minV !== null && (w.e676 === null || w.e676 < minV)) return false;
      if (maxV !== null && (w.e676 === null || w.e676 > maxV)) return false;
      return true;
    }
    var ms = SHITTIES.filter(function (s) {
      var w = WALLETS[s.w];
      if (!walletPasses(w)) return false;
      if (!terms.length) return true;
      var hay = shittieText(s) + " " + walletText(w) + " " + w.names.join(" ").toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    var mw = WALLETS.filter(function (w) {
      if (!walletPasses(w)) return false;
      if (!terms.length) return true;
      var hay = walletText(w) + " " + w.mine.map(shittieText).join(" ");
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    return { shitties: ms, wallets: mw };
  }

  // Missing values always sort last.
  function cmpNum(a, b) {
    if (a === null && b === null) return 0;
    if (a === null) return 1 * state.dir;
    if (b === null) return -1 * state.dir;
    return a - b;
  }
  function sortW(a, b) {
    switch (state.sort) {
      case "e676": return cmpNum(a.e676, b.e676);
      case "e675": return cmpNum(a.e675, b.e675);
      case "change": return cmpNum(change(a), change(b));
      case "rank": return cmpNum(a.rank, b.rank);
      case "total": return cmpNum(a.total, b.total);
      case "count": return a.count - b.count;
      case "pool": return (a.poolTicker || "~").localeCompare(b.poolTicker || "~");
      case "handles": return (a.handles || "~").localeCompare(b.handles || "~");
      case "sheet": return (a.inSheet ? 1 : 0) - (b.inSheet ? 1 : 0);
      case "stake": return (a.stake || "~").localeCompare(b.stake || "~");
      default: return a.names.join(", ").localeCompare(b.names.join(", "));
    }
  }
  function sortedShitties(list) {
    return list.slice().sort(function (a, b) {
      var wa = WALLETS[a.w], wb = WALLETS[b.w];
      var r = 0;
      if (state.sort === "name") r = (a.named === b.named) ? a.name.localeCompare(b.name) : (a.named ? -1 : 1) * state.dir;
      else if (state.sort === "mint") r = a.mint.localeCompare(b.mint);
      else r = sortW(wa, wb);
      if (r === 0) r = a.name.localeCompare(b.name);
      return r * state.dir;
    });
  }
  function sortedWallets(list) {
    return list.slice().sort(function (a, b) {
      var r = state.sort === "mint" ? 0 : sortW(a, b);
      if (state.sort === "name" && a.mine[0] && b.mine[0] && a.mine[0].named !== b.mine[0].named) r = (a.mine[0].named ? -1 : 1) * state.dir;
      if (r === 0) r = a.names.join(", ").localeCompare(b.names.join(", "));
      return r * state.dir;
    });
  }

  // ---------- columns ----------
  function columns() {
    var E = "Epoch " + EPOCH, P = "Epoch " + PREV;
    var reward = [
      { label: "In sheet", key: "sheet" },
      { label: E, key: "e676", num: true },
      { label: P, key: "e675", num: true },
      { label: "Change", key: "change", num: true },
      { label: "Rank", key: "rank", num: true },
      { label: "Sheet total", key: "total", num: true }
    ];
    if (state.view === "shittie") {
      return [
        { label: "S#!ttie", key: "name" },
        { label: "Hex" },
        { label: "Minted (UTC)", key: "mint" },
        { label: "Stake address", key: "stake" },
        { label: "Payment address" },
        { label: "ADA Handles", key: "handles" },
        { label: "Pool", key: "pool" }
      ].concat(reward);
    }
    return [
      { label: "S#!tties on wallet", key: "name" },
      { label: "Count", key: "count", num: true },
      { label: "Stake address", key: "stake" },
      { label: "Payment address" },
      { label: "ADA Handles", key: "handles" },
      { label: "Pool", key: "pool" }
    ].concat(reward);
  }

  function rewardTds(w) {
    return [
      el("td", {}, [w.inSheet ? "Yes" : dim("Not in sheet")]),
      el("td", { class: "num", text: w.inSheet ? fmt(w.e676) : "\u2014" }),
      el("td", { class: "num", text: w.e675 === null ? "\u2014" : fmt(w.e675) }),
      el("td", { class: "num", text: fmtChange(w) }),
      el("td", { class: "num", text: w.rank === null ? "\u2014" : "#" + w.rank.toLocaleString("en-US") }),
      el("td", { class: "num", text: w.total === null ? "\u2014" : fmt(w.total) })
    ];
  }
  function stakeNode(w) { return w.stake ? addrNode(w.stake, "stake address") : dim("no stake key"); }

  function shittieRow(s) {
    var w = WALLETS[s.w];
    var nameCell = el("td", {}, [swatch(s.hex), el("strong", { text: s.name }), w.count > 1 ? el("span", { class: "dim", text: " \u00b7 shares wallet" }) : null]);
    return el("tr", { "data-name": s.name }, [nameCell,
      el("td", { class: "mono", text: s.hex || "\u2014" }),
      el("td", { text: s.mint }),
      el("td", {}, [stakeNode(w)]),
      el("td", {}, [addrNode(s.pay, "payment address")]),
      el("td", {}, [handlesNode(w)]),
      el("td", {}, [poolNode(w)])
    ].concat(rewardTds(w)));
  }
  function shittieChip(s) {
    return el("span", { class: "chip" }, [swatch(s.hex), el("strong", { text: s.name })]);
  }
  function walletRow(w) {
    return el("tr", { "data-wallet": String(w.i) }, [
      el("td", {}, [el("span", { class: "chips" }, w.mine.map(shittieChip))]),
      el("td", { class: "num", text: String(w.count) }),
      el("td", {}, [stakeNode(w)]),
      el("td", {}, [el("span", { class: "chips" }, w.pays.map(function (p) { return addrNode(p, "payment address"); }))]),
      el("td", {}, [handlesNode(w)]),
      el("td", {}, [poolNode(w)])
    ].concat(rewardTds(w)));
  }

  // ---------- mobile cards ----------
  function dl(pairs) {
    var d = el("dl");
    pairs.forEach(function (p) {
      d.appendChild(el("dt", { text: p[0] }));
      d.appendChild(el("dd", {}, [typeof p[1] === "string" ? p[1] : p[1]]));
    });
    return d;
  }
  function rewardPairs(w) {
    return [
      ["Epoch " + EPOCH, el("span", { class: "reward", text: w.inSheet ? fmt(w.e676) + " HOSKY" : "\u2014" })],
      ["Epoch " + PREV, w.e675 === null ? "\u2014" : fmt(w.e675)],
      ["Change", fmtChange(w)],
      ["Rank", w.rank === null ? "\u2014" : "#" + w.rank.toLocaleString("en-US") + (RANK_OF ? " of " + RANK_OF.toLocaleString("en-US") : "")],
      ["Sheet total", w.total === null ? "\u2014" : fmt(w.total)],
      ["In sheet", sheetText(w)]
    ];
  }
  function shittieCard(s) {
    var w = WALLETS[s.w];
    var pairs = [
      ["Hex", el("span", { class: "mono", text: s.hex || "\u2014" })],
      ["Minted (UTC)", s.mint],
      ["Stake", stakeNode(w)],
      ["Payment", addrNode(s.pay, "payment address", true)]
    ];
    if (w.stake) pairs[2][1] = addrNode(w.stake, "stake address", true);
    pairs.push(["ADA Handles", handlesFull(w)], ["Pool", poolNode(w)]);
    return el("li", { class: "card", "data-name": s.name }, [
      el("h3", {}, [swatch(s.hex), s.name, w.count > 1 ? el("span", { class: "dim", text: " \u00b7 shares wallet" }) : null])
    ].concat([dl(rewardPairs(w).concat(pairs))]));
  }
  function walletCard(w) {
    var pairs = [
      ["Stake", w.stake ? addrNode(w.stake, "stake address", true) : dim("no stake key")]
    ];
    w.pays.forEach(function (p) { pairs.push(["Payment", addrNode(p, "payment address", true)]); });
    pairs.push(["ADA Handles", handlesFull(w)], ["Pool", poolNode(w)]);
    return el("li", { class: "card", "data-wallet": String(w.i) }, [
      el("h3", {}, [el("span", { class: "chips" }, w.mine.map(shittieChip))]),
      dl(rewardPairs(w).concat(pairs))
    ]);
  }

  // ---------- mobile sort ----------
  var msort = $("msort"), mdir = $("mdir");
  function fillMobileSort() {
    msort.textContent = "";
    columns().forEach(function (c) {
      if (c.key) msort.appendChild(el("option", { value: c.key, text: c.label }));
    });
    if (!Array.prototype.some.call(msort.options, function (o) { return o.value === state.sort; })) {
      state.sort = "e676"; state.dir = -1;
    }
    msort.value = state.sort;
    var numeric = ["e676", "e675", "change", "total", "count", "sheet"].indexOf(state.sort) >= 0;
    mdir.textContent = state.dir === -1 ? (numeric ? "\u2193 High to low" : "\u2193 Z to A") : (numeric ? "\u2191 Low to high" : "\u2191 A to Z");
  }

  // ---------- render ----------
  var current = { shitties: [], wallets: [] };
  function render() {
    var res = compute();
    var ss = sortedShitties(res.shitties);
    var ws = sortedWallets(res.wallets);
    current = { shitties: ss, wallets: ws };

    var thead = $("thead"), tbody = $("tbody"), cards = $("cards");
    thead.textContent = ""; tbody.textContent = ""; cards.textContent = "";

    var tr = el("tr");
    columns().forEach(function (c) {
      var th = el("th", { scope: "col", class: c.num ? "num" : null });
      if (c.key) {
        var active = state.sort === c.key;
        th.setAttribute("aria-sort", active ? (state.dir === 1 ? "ascending" : "descending") : "none");
        var b = el("button", { type: "button", text: c.label + (active ? (state.dir === 1 ? " \u2191" : " \u2193") : "") });
        b.addEventListener("click", function () { clickSort(c.key); });
        th.appendChild(b);
      } else th.textContent = c.label;
      tr.appendChild(th);
    });
    thead.appendChild(tr);

    if (state.view === "shittie") {
      ss.forEach(function (s) { tbody.appendChild(shittieRow(s)); cards.appendChild(shittieCard(s)); });
    } else {
      ws.forEach(function (w) { tbody.appendChild(walletRow(w)); cards.appendChild(walletCard(w)); });
    }

    var shownWallets = state.view === "shittie"
      ? ss.map(function (s) { return s.w; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (i) { return WALLETS[i]; })
      : ws;
    var sum = shownWallets.reduce(function (a, w) { return a + (w.e676 || 0); }, 0);
    var inSheet = shownWallets.filter(function (w) { return w.inSheet; }).length;
    var head = state.view === "shittie" ? ss.length + " of " + SHITTIES.length + " assets" : ws.length + " of " + WALLETS.length + " wallets";
    $("summary").textContent = head + " \u00b7 " + shownWallets.length + " wallets (" + inSheet + " in the sheet) \u00b7 epoch " + EPOCH +
      " rewards for these wallets, counted once each: " + fmt(sum) + " HOSKY." + (window.matchMedia("(max-width: 760px)").matches ? " Use Sort by to change the order." : " Click a column heading to sort.");
    var none = state.view === "shittie" ? ss.length === 0 : ws.length === 0;
    $("empty").hidden = !none;
    fillMobileSort();
    writeUrl();
  }

  function clickSort(k) {
    if (state.sort === k) state.dir = state.dir === 1 ? -1 : 1;
    else { state.sort = k; state.dir = DEFAULT_DIR[k]; }
    render();
  }

  // ---------- CSV ----------
  function csvCell(v) {
    var s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@]/.test(s) && !/^-?[0-9]/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function downloadCsv() {
    var head = ["shittie", "color", "hex", "mint_date_utc", "payment_address", "stake_address", "shitties_on_wallet", "shittie_count", "ada_handles", "pool_ticker", "pool_name", "pool_id", "stake_status", "in_epoch_" + EPOCH + "_sheet", "epoch_" + EPOCH + "_hosky", "epoch_" + PREV + "_hosky", "change_" + EPOCH + "_vs_" + PREV, "rank_epoch_" + EPOCH, "rank_of", "sheet_total_hosky"];
    var list = state.view === "shittie" ? current.shitties : current.wallets.reduce(function (acc, w) { return acc.concat(w.mine); }, []);
    var lines = [head.join(",")];
    list.forEach(function (s) {
      var w = WALLETS[s.w];
      lines.push([s.name, s.color, s.hex, s.mint, s.pay, w.stake, w.names.join("; "), w.count, w.handles, w.poolTicker, w.poolName, w.poolId, w.status,
        w.inSheet ? "yes" : "no", w.e676, w.e675, change(w), w.rank, RANK_OF, w.total].map(csvCell).join(","));
    });
    try {
      var blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = "shittie_holders_filtered.csv";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      say("Download started (" + list.length + " rows).");
    } catch (e) { say("The download was blocked by this browser."); }
  }

  // ---------- overview ----------
  (function overview() {
    var inSheet = WALLETS.filter(function (w) { return w.inSheet; });
    var sum = inSheet.reduce(function (a, w) { return a + (w.e676 || 0); }, 0);
    var named = SHITTIES.filter(function (s) { return s.named; }).length;
    var unnamed = SHITTIES.length - named;
    var stakes = WALLETS.filter(function (w) { return !!w.stake; }).length;
    var byron = WALLETS.length - stakes;
    $("overview-text").textContent = "The " + SHITTIES.length + " live assets under the S#!tties policy (" + named + " named S#!tties plus " +
      unnamed + " unnamed asset" + (unnamed === 1 ? "" : "s") + ") sit in " + WALLETS.length + " wallets. " + inSheet.length +
      " of those wallets appear on the epoch " + EPOCH + " rewards sheet, and " + inSheet.filter(function (w) { return w.e676 !== null; }).length +
      " received an epoch " + EPOCH + " reward. Together they were credited " + fmt(sum) + " HOSKY in epoch " + EPOCH + ", counting each wallet once.";
    var stats = [
      [String(SHITTIES.length), "Live assets", named + " named S#!tties + " + unnamed + " unnamed"],
      [String(WALLETS.length), "Holder wallets", stakes + " stake addresses + " + byron + " Byron address"],
      [String(inSheet.length), "Wallets on the epoch " + EPOCH + " sheet", (WALLETS.length - inSheet.length) + " not listed"],
      [(sum / 1e9).toFixed(2) + "B", "Epoch " + EPOCH + " HOSKY, once per wallet", fmt(sum)]
    ];
    stats.forEach(function (s) {
      $("stats").appendChild(el("li", { class: "stat" }, [el("span", { class: "v", text: s[0] }), el("span", { class: "l", text: s[1] }), el("span", { class: "d", text: s[2] })]));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-epoch]"), function (n) { n.textContent = String(EPOCH); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-prev]"), function (n) { n.textContent = String(PREV); });
    if (META.holdersAsOf) {
      $("asof").textContent = META.holdersAsOf;
      Array.prototype.forEach.call(document.querySelectorAll(".asof-inline"), function (n) { n.textContent = META.holdersAsOf; });
    }
    if (RANK_OF) $("rankof").textContent = RANK_OF.toLocaleString("en-US");
    if (META.sheetAddresses) $("sheetn").textContent = META.sheetAddresses.toLocaleString("en-US");
    $("policy").textContent = META.policy || "";
    document.title = "S#!ttie Holders and HOSKY Rewards";
  })();

  // ---------- events ----------
  qEl.addEventListener("input", function () { state.q = qEl.value; render(); });
  sheetEl.addEventListener("change", function () { state.sheet = sheetEl.value; render(); });
  poolEl.addEventListener("change", function () { state.pool = poolEl.value; render(); });
  minEl.addEventListener("input", function () { state.min = minEl.value; render(); });
  maxEl.addEventListener("input", function () { state.max = maxEl.value; render(); });
  multiEl.addEventListener("change", function () { state.multi = multiEl.checked; render(); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="view"]'), function (r) {
    r.addEventListener("change", function () { if (r.checked) { state.view = r.value; render(); } });
  });
  $("filters").addEventListener("submit", function (e) { e.preventDefault(); });
  $("reset").addEventListener("click", function () {
    state.q = ""; state.sheet = "all"; state.pool = "all"; state.min = ""; state.max = ""; state.multi = false;
    syncControls(); render(); say("Filters reset.");
  });
  $("csv").addEventListener("click", downloadCsv);
  $("share").addEventListener("click", function () {
    copyText(location.href, function () { say("Link copied."); });
  });
  msort.addEventListener("change", function () { state.sort = msort.value; state.dir = DEFAULT_DIR[state.sort]; render(); });
  mdir.addEventListener("click", function () { state.dir = state.dir === 1 ? -1 : 1; render(); });
  window.addEventListener("popstate", function () { readUrl(); syncControls(); render(); });

  readUrl();
  syncControls();
  render();
})();
