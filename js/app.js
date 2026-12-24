/* GateBuddy – app.js
   Shared by every page: menu, saved progress (this browser only), backup codes,
   the drawing of options and explanations, text size, and date labels. */
(function () {
  'use strict';
  var GB = window.GB = window.GB || {}, KEY = 'gatebuddy.v1', mem = null;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  GB.$ = $; GB.$$ = $$;
  if (!GB.esc) GB.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  /* ---------- storage ---------- */
  function blank(name) { return { name: name, created: Date.now(), sessions: [], seen: {}, tick: 1, missed: {}, active: null, exam: null }; }
  function fresh() { return { v: 1, cur: 'guest', profiles: { guest: blank('Guest') } }; }
  function used(p) { return !!(p.sessions.length || p.active || p.plan || p.exam); }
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
    /* names that hold results. Earlier versions could keep several; now there is one, and the others can still be opened from the backup screen */
    names: function () { var d = read(); return Object.keys(d.profiles).filter(function (k) { return k === d.cur || used(d.profiles[k]); }).map(function (k) { return { id: k, name: d.profiles[k].name, n: d.profiles[k].sessions.length, cur: k === d.cur }; }); },
    open: function (id) { var d = read(); if (d.profiles[id]) { d.cur = id; this.write(d); } },
    erase: function () { return this.write(fresh()); }
  };

  /* ---------- backup: a text code, no server ---------- */
  var TYPES = ['va', 'sc', 'vc', 'na', 'np', 'ns', 'fm', 'pf', 'fc', 'rd', 'ma'];
  GB.exportCode = function () { var p = JSON.parse(JSON.stringify(GB.store.me())); p.active = null; p.exam = null; delete p.sheets; return 'GB1.' + btoa(unescape(encodeURIComponent(JSON.stringify(p)))); };
  function okRef(r) { return r && TYPES.indexOf(r.t) >= 0 && isFinite(r.s) && [1, 2, 3].indexOf(r.d) >= 0 && (r.k === undefined || isFinite(r.k)) && (r.l === undefined || r.l === 11 || r.l === 12) && (r.g === undefined || r.g === 3); }
  var ID = /^[a-z0-9]{1,40}$/i, CON = /^[a-z]{2}\.[a-zA-Z0-9]{1,14}$/;
  function nums(a, n) { return Array.isArray(a) && a.length === n ? a.map(function (v) { return +v || 0; }) : undefined; }
  function words(a, n) { return Array.isArray(a) && a.length === n && a.some(Boolean) ? a.map(function (v) { return typeof v === 'string' && v ? v.slice(0, 2000) : null; }) : undefined; }
  function okPlan(q) { // keep a schedule from another device only if every part of it is valid
    if (!q || !ID.test(q.id) || !Array.isArray(q.days) || !Array.isArray(q.dates)) return null; var n = q.rounds, days = q.days.filter(function (d) { return [0, 1, 2, 3, 4, 5, 6].indexOf(d) >= 0; });
    var dd = []; for (var i = 0; i < n && i < 50; i++) dd.push(q.dd ? +q.dd[i] || 0 : 0);
    if (n % 1 || n < 2 || n > 50 || !days.length || dd.some(function (v) { return v % 1 || v < 0 || v > 60; }) || q.dates.length !== n * (q.ach ? 5 : 4) + dd.reduce(function (a, b) { return a + b; }, 0) || !q.dates.every(function (d) { return /^\d{4}-\d\d-\d\d$/.test(d); })) return null;
    return { id: q.id, at: +q.at || 1, level: q.level === 11 ? 11 : 12, full: !!q.full, ach: !!q.ach, lock: !!q.lock, days: days, rounds: n, dates: q.dates, dd: dd, dn: [10, 15, 20].indexOf(q.dn) >= 0 ? q.dn : 10 };
  }
  GB.importCode = function (txt) {
    txt = String(txt).replace(/\s+/g, ''); if (txt.slice(0, 4) !== 'GB1.') throw new Error('That does not look like a GateBuddy backup code. A code starts with “GB1.”');
    var p; try { p = JSON.parse(decodeURIComponent(escape(atob(txt.slice(4))))); } catch (e) { throw new Error('The code is incomplete. Copy the whole code and try again.'); }
    var q = blank(String(p.name || 'Student').slice(0, 24));
    q.sessions = (Array.isArray(p.sessions) ? p.sessions : []).filter(function (s) { return s && Array.isArray(s.refs) && s.refs.every(okRef) && Array.isArray(s.ans) && isFinite(s.at) && isFinite(s.right) && isFinite(s.total); })
      .map(function (s) { return { id: ID.test(s.id) ? s.id : 's' + (+s.at).toString(36) + s.refs.length, type: TYPES.indexOf(s.type) >= 0 ? s.type : 'mix', label: s.label ? String(s.label).slice(0, 70) : undefined, at: +s.at, dur: +s.dur || 0, timed: !!s.timed, mode: s.mode === 'learn' || s.mode === 'rev' ? s.mode : 'test', auto: !!s.auto, examId: ID.test(s.examId) ? s.examId : undefined, rev: ID.test(s.rev) ? s.rev : undefined, l: s.l === 11 ? 11 : 12, c: Array.isArray(s.c) && s.c.length === s.refs.length && s.c.every(function (x) { return CON.test(x); }) ? s.c : undefined, notes: words(s.notes, s.refs.length), took: nums(s.took, s.refs.length), lim: nums(s.lim, s.refs.length), refs: s.refs, ans: s.ans.map(function (a) { return a === null ? null : +a; }), ok: (s.ok || []).map(Boolean), h: (s.h || []).map(String), right: +s.right, total: +s.total }; });
    Object.keys(p.missed || {}).forEach(function (k) { var m = p.missed[k]; if (/^[a-z0-9]+$/.test(k) && m && okRef(m.ref)) q.missed[k] = { ref: m.ref, at: +m.at || 0, fixed: !!m.fixed }; });
    TYPES.forEach(function (t) { var s = (p.seen || {})[t]; if (s) { q.seen[t] = {}; Object.keys(s).forEach(function (k) { if (/^[a-z0-9]+$/.test(k)) q.seen[t][k] = +s[k] || 1; }); } });
    q.tick = +p.tick || 1; q.plan = okPlan(p.plan); if (p.level === 11 || p.level === 12) q.level = p.level;
    var d = GB.store.all(), o = d.profiles[d.cur], have = {}, added = 0; // everything goes into the one set of results on this device; nothing already here is lost
    o.sessions.forEach(function (s) { have[s.id] = have[s.at + '_' + s.type] = s; });
    q.sessions.forEach(function (s) {
      var h = have[s.id] || have[s.at + '_' + s.type]; if (!h) { o.sessions.push(s); added++; return; }
      if (s.notes && h.refs.length === s.refs.length) h.notes = s.refs.map(function (_, i) { return (h.notes && h.notes[i]) || s.notes[i]; });
    });
    o.sessions.sort(function (a, b) { return a.at - b.at; });
    Object.keys(q.missed).forEach(function (k) { if (!o.missed[k] || q.missed[k].at > o.missed[k].at) o.missed[k] = q.missed[k]; });
    Object.keys(q.seen).forEach(function (t) { o.seen[t] = Object.assign({}, q.seen[t], o.seen[t]); }); o.tick = Math.max(o.tick, q.tick);
    if (q.plan && (!o.plan || q.plan.at > o.plan.at || (q.plan.id === o.plan.id && q.plan.dates.length > o.plan.dates.length))) { o.plan = q.plan; if (o.exam && o.exam.plan) o.exam = null; } if (!o.level) o.level = q.level;
    if (!GB.store.write(d)) throw new Error('This browser would not save the results. Check that it is not a private window.'); return added;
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
    var word = GB.meansHtml && !it.optFig, means = word ? GB.meansHtml(it) : '', om = function (i) { return word ? GB.optMeans(it, i) : ''; }, moved = means && /^(va|vc)$/.test(it.type);
    var h = '<div class="fb"><h2 class="' + (right ? 'ok' : 'no') + '">' + (right ? '✓ Correct' : none ? '✕ No answer given' : '✕ Not quite') + '</h2>';
    h += '<p>The correct answer is <b>' + ABC[it.answer] + (it.optFig ? '' : ' (' + a.h + ')') + '</b>. ' + (it.type === 'sc' ? '' : om(it.answer)) + '</p>';
    if (!right && !none) h += '<p><b>Why ' + ABC[chosen] + ' is wrong:</b> ' + om(chosen) + GB.esc(it.opts[chosen].why) + '</p>';
    h += means;
    if (!moved || it.steps.length) h += '<h3>' + (it.type === 'rd' ? 'Where to look' : 'The reasoning') + '</h3>' + (moved ? '' : '<p>' + GB.esc(it.rule) + '</p>');
    if (it.type === 'rd') h += '<p><b>Why ' + ABC[it.answer] + ' is right:</b> ' + GB.esc(a.why) + '</p>';
    if (it.steps.length) h += '<ol class="steps">' + it.steps.map(function (s) { return '<li>' + GB.esc(s) + '</li>'; }).join('') + '</ol>';
    h += '<h3>Why the other options do not work</h3><ul class="whys">' + it.opts.map(function (o, i) {
      if (o.ok || (i === chosen && !right)) return '';
      return '<li><span class="let">' + ABC[i] + '</span>' + (it.optFig ? '<span class="mini">' + o.h + '</span><span>' : '<span><b>' + o.h + '.</b> ') + om(i) + GB.esc(o.why) + '</span></li>';
    }).join('') + '</ul>' + (GB.concepts && GB.concepts[it.con] ? '<p class="con"><b>Concept: ' + GB.esc(GB.concepts[it.con].name) + '.</b> ' + GB.esc(GB.concepts[it.con].tip) + '</p>' + (GB.lessonLink ? GB.lessonLink(it.con) : '') : '') + '</div>';
    return h;
  };
  GB.navMark = function (k) { // shows in the menu which screen is open
    var m = { run: '', setup: '', make: '', newexam: '', exam: 'results', review: 'results', revenge: '', lesson: 'learn' }, h = k in m ? m[k] : k; $$('.nav a[data-r]').forEach(function (a) { if (a.dataset.r === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  };
  GB.dateStr = function (t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };

  /* ---------- page behavior ---------- */
  function header() {
    var b = $('.menu'), n = $('.nav'); if (b) b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
    if (n) n.addEventListener('click', function (e) { if (e.target.closest('a')) { n.classList.remove('open'); b.setAttribute('aria-expanded', false); } });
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
  /* text size: standard, large, largest. The choice is remembered on this device. */
  GB.sizeLabel = function () { size(); };
  function size(step) {
    var k = 'gatebuddy.size', v = 0; try { v = +localStorage.getItem(k) || 0; } catch (e) { /* no storage */ } if (step) v = ((window.GBsize === undefined ? v : window.GBsize) + 1) % 3; window.GBsize = v;
    try { localStorage.setItem(k, v); } catch (e) { /* no storage */ } document.documentElement.style.fontSize = ['', '112.5%', '125%'][v]; document.documentElement.classList.toggle('big', v > 0);
    $$('[data-size]').forEach(function (b) { b.textContent = 'Text size: ' + ['standard', 'large', 'largest'][v]; });
  }
  /* If the open name is empty but results were saved under another one, open the one with the most results. */
  (function () { var d = read(); if (used(d.profiles[d.cur])) return; var b = Object.keys(d.profiles).filter(function (k) { return used(d.profiles[k]); }).sort(function (x, y) { return d.profiles[y].sessions.length - d.profiles[x].sessions.length; })[0]; if (b) GB.store.open(b); })();
  document.addEventListener('DOMContentLoaded', function () {
    header(); dates(); size();
    document.addEventListener('click', function (e) { if (e.target.closest('[data-size]')) size(true); });
  });
})();
