/* GateBuddy – app.js
   Shared by every page: menu, saved progress (this browser only), nickname sign-in,
   device transfer, the sample question on the home page, and date labels. */
(function () {
  'use strict';
  var GB = window.GB = window.GB || {}, KEY = 'gatebuddy.v1', mem = null;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  GB.$ = $; GB.$$ = $$;
  if (!GB.esc) GB.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  /* ---------- storage ---------- */
  function blank(name) { return { name: name, created: Date.now(), sessions: [], seen: {}, tick: 1, missed: {}, active: null, exam: null }; }
  function fresh() { return { v: 1, cur: 'guest', profiles: { guest: blank('Guest') } }; }
  function read() {
    if (mem) return mem;
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 1 && d.profiles && d.profiles[d.cur]) return d; } catch (e) { /* unreadable: start clean */ }
    return fresh();
  }
  GB.store = {
    all: read,
    me: function () { var d = read(); return d.profiles[d.cur]; },
    id: function () { return read().cur; },
    /* change the signed-in profile: update(function (p) { … }) */
    update: function (fn) { var d = read(); fn(d.profiles[d.cur], d); return this.write(d); },
    write: function (d) {
      try { localStorage.setItem(KEY, JSON.stringify(d)); mem = null; GB.saveFailed = false; return true; }
      catch (e) { mem = d; GB.saveFailed = true; return false; } // private window or full storage: keep going for this visit
    },
    signIn: function (name) {
      name = String(name).replace(/\s+/g, ' ').trim().slice(0, 24); if (!name) return false;
      var d = read(), id = Object.keys(d.profiles).filter(function (k) { return k !== 'guest' && d.profiles[k].name.toLowerCase() === name.toLowerCase(); })[0];
      if (!id) {
        id = 'p' + Date.now().toString(36);
        var g = d.profiles.guest; // progress made before signing in moves to the first nickname
        if (g.sessions.length || g.active || g.exam) { d.profiles[id] = g; g.name = name; d.profiles.guest = blank('Guest'); } else d.profiles[id] = blank(name);
      }
      d.cur = id; return this.write(d) || true;
    },
    signOut: function () { var d = read(); d.cur = 'guest'; this.write(d); },
    remove: function (id) { var d = read(); delete d.profiles[id]; if (!d.profiles.guest) d.profiles.guest = blank('Guest'); if (d.cur === id) d.cur = 'guest'; this.write(d); }
  };

  /* ---------- device transfer: a text code, no server ---------- */
  var TYPES = ['va', 'sc', 'vc', 'na', 'np', 'ns', 'fm', 'pf', 'fc', 'rd', 'ma'];
  GB.exportCode = function () { var p = JSON.parse(JSON.stringify(GB.store.me())); p.active = null; p.exam = null; delete p.sheets; return 'GB1.' + btoa(unescape(encodeURIComponent(JSON.stringify(p)))); };
  function okRef(r) { return r && TYPES.indexOf(r.t) >= 0 && isFinite(r.s) && [1, 2, 3].indexOf(r.d) >= 0 && (r.k === undefined || isFinite(r.k)) && (r.l === undefined || r.l === 11 || r.l === 12) && (r.g === undefined || r.g === 3); }
  var ID = /^[a-z0-9]{1,40}$/i, CON = /^[a-z]{2}\.[a-zA-Z0-9]{1,14}$/;
  function nums(a, n) { return Array.isArray(a) && a.length === n ? a.map(function (v) { return +v || 0; }) : undefined; }
  function okPlan(q) { // keep a schedule from another device only if every part of it is valid
    if (!q || !ID.test(q.id) || !Array.isArray(q.days) || !Array.isArray(q.dates)) return null; var n = q.rounds, days = q.days.filter(function (d) { return [0, 1, 2, 3, 4, 5, 6].indexOf(d) >= 0; });
    if (n % 1 || n < 2 || n > 50 || !days.length || q.dates.length !== n * (q.ach ? 5 : 4) || !q.dates.every(function (d) { return /^\d{4}-\d\d-\d\d$/.test(d); })) return null;
    return { id: q.id, at: +q.at || 1, level: q.level === 11 ? 11 : 12, full: !!q.full, ach: !!q.ach, lock: !!q.lock, days: days, rounds: n, dates: q.dates };
  }
  GB.importCode = function (txt) {
    txt = String(txt).replace(/\s+/g, ''); if (txt.slice(0, 4) !== 'GB1.') throw new Error('That does not look like a GateBuddy transfer code. A code starts with “GB1.”');
    var p; try { p = JSON.parse(decodeURIComponent(escape(atob(txt.slice(4))))); } catch (e) { throw new Error('The code is incomplete. Copy the whole code from the other device and try again.'); }
    var q = blank(String(p.name || 'Student').slice(0, 24));
    q.sessions = (Array.isArray(p.sessions) ? p.sessions : []).filter(function (s) { return s && Array.isArray(s.refs) && s.refs.every(okRef) && Array.isArray(s.ans) && isFinite(s.at) && isFinite(s.right) && isFinite(s.total); })
      .map(function (s) { return { id: ID.test(s.id) ? s.id : 's' + (+s.at).toString(36) + s.refs.length, type: TYPES.indexOf(s.type) >= 0 ? s.type : 'mix', label: s.label ? String(s.label).slice(0, 40) : undefined, at: +s.at, dur: +s.dur || 0, timed: !!s.timed, mode: s.mode === 'learn' || s.mode === 'rev' ? s.mode : 'test', auto: !!s.auto, examId: ID.test(s.examId) ? s.examId : undefined, rev: ID.test(s.rev) ? s.rev : undefined, l: s.l === 11 ? 11 : 12, c: Array.isArray(s.c) && s.c.length === s.refs.length && s.c.every(function (x) { return CON.test(x); }) ? s.c : undefined, took: nums(s.took, s.refs.length), lim: nums(s.lim, s.refs.length), refs: s.refs, ans: s.ans.map(function (a) { return a === null ? null : +a; }), ok: (s.ok || []).map(Boolean), h: (s.h || []).map(String), right: +s.right, total: +s.total }; });
    Object.keys(p.missed || {}).forEach(function (k) { var m = p.missed[k]; if (/^[a-z0-9]+$/.test(k) && m && okRef(m.ref)) q.missed[k] = { ref: m.ref, at: +m.at || 0, fixed: !!m.fixed }; });
    TYPES.forEach(function (t) { var s = (p.seen || {})[t]; if (s) { q.seen[t] = {}; Object.keys(s).forEach(function (k) { if (/^[a-z0-9]+$/.test(k)) q.seen[t][k] = +s[k] || 1; }); } });
    q.tick = +p.tick || 1; q.plan = okPlan(p.plan); if (p.level === 11 || p.level === 12) q.level = p.level;
    var d = GB.store.all(), id = Object.keys(d.profiles).filter(function (k) { return k !== 'guest' && d.profiles[k].name.toLowerCase() === q.name.toLowerCase(); })[0], name = q.name.toLowerCase() === 'guest' ? 'Student' : q.name; q.name = name;
    if (id) { // same nickname on both devices: keep every session from each
      var o = d.profiles[id], have = {}; o.sessions.forEach(function (s) { have[s.id] = have[s.at + '_' + s.type] = 1; });
      q.sessions.forEach(function (s) { if (!have[s.id] && !have[s.at + '_' + s.type]) o.sessions.push(s); }); o.sessions.sort(function (a, b) { return a.at - b.at; });
      Object.keys(q.missed).forEach(function (k) { if (!o.missed[k] || q.missed[k].at > o.missed[k].at) o.missed[k] = q.missed[k]; });
      Object.keys(q.seen).forEach(function (t) { o.seen[t] = Object.assign({}, q.seen[t], o.seen[t]); }); o.tick = Math.max(o.tick, q.tick);
      if (q.plan && (!o.plan || q.plan.at > o.plan.at || (q.plan.id === o.plan.id && q.plan.rounds > o.plan.rounds))) { o.plan = q.plan; if (o.exam && o.exam.plan) o.exam = null; } if (!o.level) o.level = q.level;
    } else { id = 'p' + Date.now().toString(36); d.profiles[id] = q; }
    d.cur = id; if (!GB.store.write(d)) throw new Error('This browser would not save the progress. Check that it is not a private window.'); return name;
  };

  /* ---------- shared drawing of options and explanations ---------- */
  var ABC = 'ABCDE'; GB.ABC = ABC;
  GB.optionsHtml = function (it, name, chosen, reveal) {
    var long = !it.optFig && it.opts.some(function (o) { return o.k.length > 34; });
    return '<div class="opts' + (it.optFig ? ' figs' : '') + (long ? ' long' : '') + (reveal ? ' done' : '') + '" role="radiogroup" aria-label="Answer choices">' + it.opts.map(function (o, i) {
      var c = reveal ? (o.ok ? ' good' : i === chosen ? ' bad' : '') : '', tag = reveal ? (o.ok ? '<span class="tag">✓ Correct</span>' : i === chosen ? '<span class="tag">✕ Your answer</span>' : '') : '';
      return '<label class="opt' + c + '"><input type="radio" name="' + name + '" value="' + i + '" aria-label="Option ' + ABC[i] + (it.optFig ? '' : ': ' + o.h.replace(/<[^>]+>/g, '')) + '"' + (i === chosen ? ' checked' : '') + (reveal ? ' disabled' : '') + '><span class="let" aria-hidden="true">' + ABC[i] + '</span>' + (it.optFig ? '<span class="ofig">' + o.h + '</span>' : '<span>' + o.h + '</span>') + tag + '</label>';
    }).join('') + '</div>';
  };
  GB.feedbackHtml = function (it, chosen) {
    var a = it.opts[it.answer], right = chosen === it.answer, none = chosen === null || chosen === undefined || chosen < 0;
    var h = '<div class="fb"><h2 class="' + (right ? 'ok' : 'no') + '">' + (right ? '✓ Correct' : none ? '✕ No answer given' : '✕ Not quite') + '</h2>';
    h += '<p>The correct answer is <b>' + ABC[it.answer] + (it.optFig ? '' : ' (' + a.h + ')') + '</b>.</p>';
    if (!right && !none) h += '<p><b>Why ' + ABC[chosen] + ' is wrong:</b> ' + GB.esc(it.opts[chosen].why) + '</p>';
    h += '<h3>' + (it.type === 'rd' ? 'Where to look' : 'The reasoning') + '</h3><p>' + GB.esc(it.rule) + '</p>';
    if (it.type === 'rd') h += '<p><b>Why ' + ABC[it.answer] + ' is right:</b> ' + GB.esc(a.why) + '</p>';
    if (it.steps.length) h += '<ol class="steps">' + it.steps.map(function (s) { return '<li>' + GB.esc(s) + '</li>'; }).join('') + '</ol>';
    h += '<h3>Why the other options do not work</h3><ul class="whys">' + it.opts.map(function (o, i) {
      if (o.ok || (i === chosen && !right)) return '';
      return '<li><span class="let">' + ABC[i] + '</span>' + (it.optFig ? '<span class="mini">' + o.h + '</span><span>' : '<span><b>' + o.h + '.</b> ') + GB.esc(o.why) + '</span></li>';
    }).join('') + '</ul>' + (GB.concepts && GB.concepts[it.con] ? '<p class="con"><b>Concept: ' + GB.esc(GB.concepts[it.con].name) + '.</b> ' + GB.esc(GB.concepts[it.con].tip) + '</p>' : '') + '</div>';
    return h;
  };
  GB.dateStr = function (t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };

  /* ---------- page behavior ---------- */
  function header() {
    var b = $('.menu'), n = $('.nav'); if (b) b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
    var a = $('[data-account]'); if (a && GB.store.id() !== 'guest') a.textContent = 'Hi, ' + GB.store.me().name;
  }
  /* Label key dates as past, current or upcoming, using Central Time dates. */
  function dates() {
    var now = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    function days(x) { return Math.round((Date.parse(x) - Date.parse(now)) / 864e5); }
    $$('[data-from]').forEach(function (e) {
      var f = e.dataset.from, t = e.dataset.to, n;
      if (now > t) { e.textContent = 'Closed for 2026–27'; e.className = 'state'; }
      else if (now >= f) { n = days(t); e.textContent = n === 0 ? 'Last day is today' : 'Open now, ' + n + ' day' + (n === 1 ? '' : 's') + ' left'; e.className = 'state now'; }
      else { n = days(f); e.textContent = 'Starts in ' + n + ' day' + (n === 1 ? '' : 's'); e.className = 'state soon'; }
    });
  }
  function demo() { // a new question of the chosen type, each time it is asked for
    var box = $('#demo'), type = 'fm'; if (!box) return; var N = [['fm', 'Figures'], ['ns', 'Numbers'], ['sc', 'Words']];
    box.innerHTML = '<div class="chips" role="group" aria-label="Question type">' + N.map(function (n) { return '<button type="button" data-t="' + n[0] + '">' + n[1] + '</button>'; }).join('') + '</div><div id="dq"></div>'; var out = $('#dq', box);
    function next() {
      var it = GB.build({ t: type, s: Math.floor(Math.random() * 4294967295), d: 2 }); if (!it) return;
      $$('[data-t]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === type); });
      out.innerHTML = '<h2>' + GB.types[type].name + '</h2><p class="small muted" style="margin:0">' + (type === 'fm' ? 'The top row shows a change. Which option completes the bottom row?' : it.prompt) + '</p><div class="dstem">' + it.stem + '</div>' + GB.optionsHtml(it, 'demo', null, false) + '<div aria-live="polite"></div>';
      out.onchange = function (e) {
        out.onchange = null; var c = +e.target.value, ok = c === it.answer;
        $('.opts', out).outerHTML = GB.optionsHtml(it, 'demo', c, true);
        $('[aria-live]', out).innerHTML = '<div class="fb"><h2 class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓ Correct' : '✕ The answer is ' + ABC[it.answer]) + '</h2><p>' + (ok ? '' : GB.esc(it.opts[c].why) + ' ') + GB.esc(it.rule) + '</p><button class="btn small" type="button">Generate another</button></div>';
        $('.fb button', out).onclick = next;
      };
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) { type = b.dataset.t; next(); } });
    next();
  }
  /* text size: standard, large, largest. The choice is remembered on this device. */
  GB.sizeLabel = function () { size(); };
  function size(step) {
    var k = 'gatebuddy.size', v = 0; try { v = +localStorage.getItem(k) || 0; } catch (e) { /* no storage */ } if (step) v = ((window.GBsize === undefined ? v : window.GBsize) + 1) % 3; window.GBsize = v;
    try { localStorage.setItem(k, v); } catch (e) { /* no storage */ } document.documentElement.style.fontSize = ['', '112.5%', '125%'][v]; document.documentElement.classList.toggle('big', v > 0);
    $$('[data-size]').forEach(function (b) { b.textContent = 'Text size: ' + ['standard', 'large', 'largest'][v]; });
  }
  function account() {
    var r = $('#account'); if (!r) return;
    function draw(msg, err) {
      var d = GB.store.all(), me = GB.store.me(), guest = d.cur === 'guest', others = Object.keys(d.profiles).filter(function (k) { return k !== 'guest'; });
      r.innerHTML = (msg ? '<div class="note' + (err ? ' warn' : '') + '" role="status"><p>' + GB.esc(msg) + '</p></div>' : '') +
        '<div class="card" id="signin"><h2>' + (guest ? 'Sign in with a nickname' : 'Signed in as ' + GB.esc(me.name)) + '</h2>' +
        (guest ? '<p>Pick any nickname. There is no password or email. Results are saved in this browser only.</p><form id="fs"><label class="f" for="nick">Nickname</label><div class="row"><input id="nick" type="text" maxlength="24" autocomplete="off" required style="flex:1 1 220px;width:auto"><button class="btn">Sign in</button></div></form><p class="small muted" style="margin:12px 0 0">Use a nickname, not a full name.</p>' :
          '<p>' + me.sessions.length + ' completed module' + (me.sessions.length === 1 ? '' : 's') + ' saved on this device.</p><div class="row"><a class="btn" href="practice/index.html">Go to practice</a><a class="btn alt" href="practice/index.html#results">My results</a><button class="btn alt" data-a="out">Sign out</button></div>') +
        (others.length ? '<h3 style="margin-top:26px">Students on this device</h3>' + others.map(function (k) { return '<div class="row" style="border-top:1px solid var(--line);padding:9px 0"><span style="flex:1;color:var(--ink);font-weight:600">' + GB.esc(d.profiles[k].name) + (k === d.cur ? ' <span class="state now">Signed in</span>' : '') + '</span>' + (k !== d.cur ? '<button class="link" data-a="use" data-id="' + k + '">Switch to ' + GB.esc(d.profiles[k].name) + '</button>' : '') + '<button class="link" style="color:var(--bad)" data-a="del" data-id="' + k + '">Delete</button></div>'; }).join('') : '') + '</div>' +
        '<div class="card" id="connect" style="margin-top:22px"><h2>Connect a device</h2><p>GateBuddy has no server, so results move between devices with a transfer code.</p><div class="two" style="margin:0"><div><h3>1. On the device with results</h3><p>Create a code, then send it to yourself by email or message.</p><button class="btn alt" data-a="exp">Create transfer code</button><div id="exp" hidden style="margin-top:12px"><label class="f" for="code">Transfer code</label><textarea id="code" readonly></textarea><div class="row" style="margin-top:8px"><button class="btn small" data-a="copy">Copy code</button><button class="btn small alt" data-a="file">Download as a file</button></div></div></div>' +
        '<div><h3>2. On the new device</h3><form id="fi"><label class="f" for="paste">Paste the code here</label><textarea id="paste" required></textarea><button class="btn small" style="margin-top:8px">Add results to this device</button></form></div></div></div>';
      if (guest) $('#fs').onsubmit = function (e) { e.preventDefault(); if (GB.store.signIn($('#nick').value)) { draw('You are signed in. Results will be saved under this nickname.'); header0(); } };
      $('#fi').onsubmit = function (e) { e.preventDefault(); try { var n = GB.importCode($('#paste').value); draw('Results for ' + n + ' are now on this device.'); header0(); window.scrollTo(0, 0); } catch (x) { draw(x.message, true); window.scrollTo(0, 0); } };
    }
    function header0() { var a = $('[data-account]'); if (a) a.textContent = GB.store.id() === 'guest' ? 'Sign in' : 'Hi, ' + GB.store.me().name; }
    r.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a, d;
      if (a === 'out') { GB.store.signOut(); draw('Signed out. Saved results stay on this device.'); }
      if (a === 'use') { d = GB.store.all(); d.cur = b.dataset.id; GB.store.write(d); draw('Switched to ' + GB.store.me().name + '.'); }
      if (a === 'del') { d = GB.store.all().profiles[b.dataset.id]; if (confirm('Delete ' + d.name + ' and all of their saved results from this device? This cannot be undone.')) { GB.store.remove(b.dataset.id); draw('Deleted.'); } }
      if (a === 'exp') { $('#exp').hidden = false; $('#code').value = GB.exportCode(); $('#code').select(); }
      if (a === 'copy') { var c = $('#code'); c.select(); (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.reject()).catch(function () { document.execCommand('copy'); }).then(function () { b.textContent = 'Copied'; }); }
      if (a === 'file') { var l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([$('#code').value], { type: 'text/plain' })); l.download = 'gatebuddy-progress.txt'; l.click(); }
      header0();
    });
    draw();
  }
  document.addEventListener('DOMContentLoaded', function () {
    header(); dates(); demo(); account(); size();
    document.addEventListener('click', function (e) { if (e.target.closest('[data-size]')) size(true); });
  });
})();
