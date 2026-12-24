/* GateBuddy – plan.js
   The schedule (daily practice, practice exam 1, revenge test 1, daily practice, practice exam 2, revenge test 2, …)
   and the revenge test. Daily practice gives feedback after each question; a practice exam gives results at the end.

   Nothing here is stored twice. A step counts as done only when its finished modules are in the saved
   sessions, and "missed concepts" are always worked out from those sessions. */
(function () {
  'use strict';
  var GB = window.GB, $ = GB.$, $$ = GB.$$, esc = GB.esc, T = GB.types, S = GB.store, E;
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var PACE = { va: 25, sc: 30, vc: 30, na: 33, np: 37, ns: 33, fm: 27, pf: 37, fc: 27, rd: 150, ma: 90 }; // seconds per question: 10 minutes ÷ questions in the subtest; reading allows time for the passage
  var MAXTRY = 3, SITTING = 20;
  var cons = {}; // concepts of sessions saved before concepts were recorded

  /* ---------- missed concepts ---------- */
  function conOf(s) {
    if (s.c && s.c.length === s.refs.length) return s.c;
    return cons[s.id] || (cons[s.id] = s.refs.map(function (r, i) { var it = s.ok[i] ? null : E.item(r); return it ? it.con : null; }));
  }
  /* key = 'all', the id of one session, or the id shared by the modules of a practice exam.
     Returns every concept missed there: {con, ref, n: times missed, tries, beat, sid}. */
  function status(p, key) {
    var st = {}, m = /^(.+)e(\d+)$/.exec(key || ''), list = p.sessions.slice().sort(function (a, b) { return a.at - b.at; });
    if (m && +m[2] > 1 && p.plan && p.plan.id === m[1]) status(p, m[1] + 'e' + (m[2] - 1)).forEach(function (c) { if (!c.beat) st[c.con] = { con: c.con, ref: c.ref, n: c.n, tries: 0, beat: false, sid: c.sid, carried: true }; });
    list.forEach(function (s) {
      var c = null;
      if (s.mode === 'rev') {
        if (key !== 'all' && s.rev !== key) return; c = conOf(s); var g = {};
        c.forEach(function (k, i) { if (k && st[k]) g[k] = (g[k] === undefined ? true : g[k]) && s.ok[i]; });
        Object.keys(g).forEach(function (k) { if (g[k]) st[k].beat = true; else st[k].tries++; });
      } else if (key === 'all' || s.id === key || s.examId === key) {
        c = conOf(s); s.ok.forEach(function (ok, i) { var k = c[i]; if (ok || !k || !GB.concepts[k]) return; var z = st[k]; if (!z || z.beat) z = st[k] = { con: k, n: 0, tries: 0, beat: false }; z.n++; z.ref = s.refs[i]; z.sid = s.id; z.carried = false; });
      }
    });
    return Object.keys(st).map(function (k) { return st[k]; }).sort(function (a, b) { return GB.order.indexOf(a.con.slice(0, 2)) - GB.order.indexOf(b.con.slice(0, 2)) || b.n - a.n || (a.con < b.con ? -1 : 1); });
  }
  function left(p, key) { return status(p, key).filter(function (c) { return !c.beat && (key === 'all' || c.tries < MAXTRY); }); }

  /* ---------- schedule ---------- */
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function day(x) { var a = x.split('-'); return new Date(+a[0], a[1] - 1, +a[2], 12); }
  function nice(x) { return day(x).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  function gap(a, b) { return Math.round((day(b) - day(a)) / 864e5); }
  function dates(from, days, n) { var out = [], d = day(from), g = 0; while (out.length < n && g++ < 4000) { if (days.indexOf(d.getDay()) >= 0) out.push(iso(d)); d.setDate(d.getDate() + 1); } return out; }
  function parts(pl) { var l = [['Verbal', ['va', 'sc', 'vc']], ['Quantitative', ['na', 'np', 'ns']], ['Nonverbal', ['fm', 'pf', 'fc']]]; if (pl.ach) l.push(['Reading and Mathematics', ['rd', 'ma']]); return l; }
  function daysIn(pl, n) { return pl.dd && pl.dd[n - 1] || 0; } // daily practice days before exam n (none in schedules from earlier versions)
  function count(pl, dd) { var c = 0; for (var n = 1; n <= pl.rounds; n++) c += (dd[n - 1] || 0) + parts(pl).length + 1; return c; }
  function steps(p) {
    var pl = p.plan, out = [], open = true, today = iso(new Date()), no = 0;
    for (var n = 1; n <= pl.rounds; n++) (function (n) {
      var eid = pl.id + 'e' + n, all = true;
      for (var k = 1; k <= daysIn(pl, n); k++) { var id = eid + 'd' + k, ds = p.sessions.filter(function (s) { return s.examId === id; }); no++; out.push({ kind: 'day', n: n, eid: id, no: no, name: 'Daily practice ' + no, ss: ds, done: !!ds.length }); }
      parts(pl).forEach(function (x) {
        var ss = x[1].map(function (t) { return p.sessions.filter(function (s) { return s.examId === eid && s.type === t; })[0]; }), done = ss.every(Boolean); all = all && done;
        out.push({ kind: 'exam', n: n, eid: eid, name: 'Practice exam ' + n + ': ' + x[0], part: x[0], types: x[1], ss: ss.filter(Boolean), rest: x[1].filter(function (_, i) { return !ss[i]; }), done: done });
      });
      var st = all ? status(p, eid) : [], lf = all ? left(p, eid) : [];
      out.push({ kind: 'rev', n: n, eid: eid, name: 'Revenge test ' + n, done: all && !lf.length, ready: all, st: st, left: lf });
    })(n);
    out.forEach(function (s, i) { s.i = i; s.date = pl.dates[i] || today; s.now = open && !s.done; if (!s.done) open = false; });
    return out;
  }
  function next(p) { return p.plan ? steps(p).filter(function (s) { return s.now; })[0] || null : null; }
  /* Other modules stay locked while a scheduled step is due, if that switch is on. */
  function locked(p) { if (!p.plan || !p.plan.lock) return false; var n = next(p); return !!n && n.date <= iso(new Date()); }
  function of(p, s) { return !!(p.plan && s && String(s.examId || s.rev || '').indexOf(p.plan.id + 'e') === 0); }
  function behind(n) { var g = gap(n.date, iso(new Date())); return g > 0 ? g : 0; }
  function when(n) { var g = gap(iso(new Date()), n.date); return g === 0 ? 'Today' : g === 1 ? 'Tomorrow' : g < 0 ? 'Was due ' + nice(n.date) : nice(n.date); }
  function size(pl, s) { return s.types.reduce(function (a, t) { return a + (pl.full ? T[t].full : T[t].quick); }, 0); }
  function about(p, s) { return s.kind === 'day' ? (p.plan.dn || 10) + ' new questions, with the answer and explanation after each one' : s.kind === 'rev' ? (s.ready ? (s.left.length ? s.left.length + ' missed concept' + (s.left.length === 1 ? '' : 's') + ' to beat, a separate clock on every question' : 'every missed concept') : 'New questions on exactly the concepts missed in practice exam ' + s.n + ', a separate clock on every question') : s.types.map(function (t) { return T[t].name; }).join(', ') + '. ' + size(p.plan, s) + ' questions, ' + s.types.length * 10 + ' minutes, results at the end'; }
  function goBtn(p, s, small) {
    if (p.active && of(p, p.active)) return '<a class="btn' + small + '" href="#run">Continue</a>';
    return s.kind === 'rev' ? '<a class="btn' + small + '" href="#revenge=' + s.eid + '">Open revenge test ' + s.n + '</a>' : '<button class="btn' + small + '" data-plan="go">' + (s.kind === 'day' ? 'Start today’s practice' : s.rest.length < s.types.length ? 'Continue this step' : 'Start this step') + '</button>';
  }

  function card(p) { // top of the portal
    if (!p.plan) return '<div class="card plan"><div><h2>Set up the schedule</h2><p>Daily practice with feedback after every question, then a practice exam, then a revenge test on exactly what you missed. Then all of it again with new questions.</p></div><a class="btn" href="#plan">Create a schedule</a></div>';
    var l = steps(p), n = l.filter(function (s) { return s.now; })[0], d = l.filter(function (s) { return s.done; }).length, b = n ? behind(n) : 0;
    return '<div class="card plan"><div><p class="muted" style="margin:0">Schedule: ' + d + ' of ' + l.length + ' steps done, Level ' + p.plan.level + '</p><div class="bar" style="margin:8px 0 14px"><i style="width:' + 100 * d / l.length + '%"></i></div>' +
      (n ? '<h2><span class="state ' + (b ? 'late' : gap(iso(new Date()), n.date) === 0 ? 'now' : 'soon') + '">' + when(n) + '</span> ' + n.name + '</h2><p>' + about(p, n) + '.</p>' : '<h2>Schedule complete</h2><p>' + 'Your daily practice, ' + p.plan.rounds + ' practice exams, and ' + p.plan.rounds + ' revenge tests are done.</p>') + '</div><div class="acts">' + (n ? goBtn(p, n, '') : '') + '<a class="btn alt" href="#plan">See the schedule</a></div></div>';
  }

  function startStep() {
    var p = S.me(), s = next(p); if (!s) return E.go('plan'); if (s.kind === 'rev') return E.go('revenge=' + s.eid);
    if (E.owed(p.active) >= 0) return E.go('run'); if (s.kind === 'day') return startDay(s);
    if (p.exam && !p.exam.plan && !confirm('This ends your unfinished practice test. The modules you finished stay in My results. Continue?')) return;
    E.stash();
    S.update(function (q) { q.exam = { id: s.eid, plan: q.plan.id, round: s.n, part: s.part, at: Date.now(), types: s.rest, idx: 0, full: q.plan.full, timed: true, sessions: [], l: q.plan.level }; }); E.go('exam');
  }

  /* Daily practice: about a third of the questions go back to concepts that are still being missed. The rest rotate through every type. */
  function startDay(s) {
    var p = S.me(), pl = p.plan, n = pl.dn || 10, refs = [], used = {}, sn = { tick: p.tick, seen: JSON.parse(JSON.stringify(p.seen)) }, types = GB.order.slice(0, pl.ach ? 11 : 9), i;
    function add(r) { if (r) { refs.push(r); E.remember(sn, r, E.item(r)); } return !!r; }
    var weak = status(p, 'all').filter(function (c) { return !c.beat && c.con.slice(0, 2) !== 'rd' && types.indexOf(c.con.slice(0, 2)) >= 0; }).sort(function (a, b) { return b.n - a.n || Math.random() - .5; }).slice(0, Math.round(n / 3));
    weak.forEach(function (c) { var t = c.con.slice(0, 2); add(GB.pickConcept(c.con, { d: c.ref.d, l: pl.level }, sn.seen[t] || {}, E.seed(), used)); });
    for (i = (s.no - 1) * n; refs.length < n && i < s.no * n + 60; i++) { var t = types[i % types.length]; add(GB.pickOne(t, { l: pl.level }, sn.seen[t] || {}, E.seed())); }
    refs.sort(function (a, b) { return types.indexOf(a.t) - types.indexOf(b.t); });
    E.begin({ type: 'mix', label: s.name, refs: refs, mode: 'learn', timed: false, examId: s.eid, l: pl.level });
  }

  function form(p, edit) {
    var pl = p.plan, dd = edit ? pl.days : [1, 2, 3, 4, 6], all = edit ? steps(p) : [], fin = all.filter(function (s) { return s.done; }).length, left = all.length - fin, today = iso(new Date());
    /* daily days for each round when v is chosen; a round whose exam has started keeps what it has */
    function plan(v) { var o = []; for (var n = 1; n <= pl.rounds; n++) { var x = all.filter(function (s) { return s.n === n; }), began = x.some(function (s) { return s.kind === 'exam' && s.ss.length; }), dn = x.filter(function (s) { return s.kind === 'day' && s.done; }).length; o.push(began ? daysIn(pl, n) : Math.max(dn, v)); } return o; }
    var can = !edit || all.some(function (s) { return s.kind === 'exam' && s.n === pl.rounds && !s.ss.length; }), cur = edit ? daysIn(pl, pl.rounds) : 5, opt = [[5, 'Five days', 'About a week'], [3, 'Three days', 'A quick warm-up'], [8, 'Eight days', 'The most practice'], [0, 'None', 'Exams only']];
    E.show('<div class="narrow portal"><p class="crumb"><a href="#' + (edit ? 'plan' : '') + '">← ' + (edit ? 'Schedule' : 'Practice') + '</a></p><form class="card" id="set"><h1 style="font-size:1.8rem">' + (edit ? 'Change the schedule' : 'Create a schedule') + '</h1>' +
      (edit ? '<p>Finished steps stay finished. The steps that are left will be placed on the days you choose.</p>' : '<ol class="steps"><li><b>Daily practice:</b> new questions every day. You see right away if you were right, and you explain each miss in your own words.</li><li><b>Practice exam 1:</b> different new questions, one battery a day, 10 minutes per module. Detailed results at the end.</li><li><b>Revenge test 1:</b> new questions on exactly what you missed, with a separate clock on every question.</li><li><b>Then all three again,</b> with all new questions.</li></ol>' +
        E.radios('level', 'Level', [[11, 'Level 11', 'Usual level for Grade 5'], [12, 'Level 12', 'Usual level for Grade 6']]) + E.radios('len', 'Exam length', [['f', 'Full length', '176 questions, like the real test'], ['q', 'Short', '86 questions, about half']])) +
      (can ? E.radios('dd', 'Daily practice before each exam', opt) + E.radios('dn', 'Questions each day', [[10, '10 questions', 'About 15 minutes'], [15, '15 questions', 'About 25 minutes'], [20, '20 questions', 'About 35 minutes']]) : '') +
      '<fieldset><legend>Practice days</legend><div class="days">' + DAY.map(function (d, i) { return '<label><input type="checkbox" name="day" value="' + i + '"' + (dd.indexOf(i) >= 0 ? ' checked' : '') + '><span aria-hidden="true">' + d.slice(0, 3) + '</span><span class="sr">' + d + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<label class="f" for="from">' + (edit ? 'Continue on' : 'Start on') + '</label><input type="date" id="from" min="' + today + '" value="' + today + '" required style="max-width:220px">' +
      (edit ? '' : '<label class="sw"><span><b>Add reading and mathematics</b><small class="muted">In daily practice, and one more day in each practice exam.</small></span><input type="checkbox" role="switch" id="ach" checked></label>') +
      '<label class="sw"><span><b>Scheduled step comes first</b><small class="muted">Keeps everything else locked while a scheduled step is due.</small></span><input type="checkbox" role="switch" id="lock"' + (!edit || pl.lock ? ' checked' : '') + '></label>' +
      '<p class="note" id="end" aria-live="polite"></p><div class="acts"><button class="btn">' + (edit ? 'Save' : 'Create schedule') + '</button></div></form></div>');
    function pick(k, v) { var e = $('[name=' + k + '][value="' + v + '"]'); if (e) e.checked = true; } pick('level', E.level()); pick('dd', cur); pick('dn', edit && pl.dn || 10);
    function get() {
      var c = $('[name=dd]:checked'), v = c ? +c.value : cur, g = { days: $$('[name=day]:checked').map(function (x) { return +x.value; }), from: /^\d{4}-\d\d-\d\d$/.test($('#from').value) ? $('#from').value : today, dn: +($('[name=dn]:checked') || {}).value || (edit && pl.dn) || 10 };
      g.dd = edit ? (can ? plan(v) : (pl.dd || [])) : [v, v]; g.n = edit ? count(pl, g.dd) - fin : count({ rounds: 2, ach: $('#ach').checked }, g.dd); if (g.from < today) g.from = today; return g;
    }
    function prev() { var g = get(), b = $('#set .btn'); b.disabled = !g.days.length; if (!g.days.length) { $('#end').textContent = 'Choose at least one practice day.'; return; } var l = dates(g.from, g.days, g.n); $('#end').textContent = l.length ? g.n + ' step' + (g.n === 1 ? '' : 's') + ', one each practice day, from ' + nice(l[0]) + ' to ' + nice(l[l.length - 1]) + '.' : ''; }
    $('#set').addEventListener('change', prev); prev();
    $('#set').onsubmit = function (e) {
      e.preventDefault(); var g = get(); if (!g.days.length) return;
      S.update(function (q) {
        if (edit) { var had = steps(q).slice(0, fin).map(function (s) { return s.date; }); q.plan.dd = g.dd; q.plan.dn = g.dn; q.plan.days = g.days; q.plan.dates = had.concat(dates(g.from, g.days, g.n)); q.plan.lock = $('#lock').checked; return; }
        q.level = +$('[name=level]:checked').value; if (q.exam && q.exam.plan) q.exam = null;
        q.plan = { id: 'p' + E.uid().slice(1), at: Date.now(), level: q.level, full: $('[name=len]:checked').value === 'f', ach: $('#ach').checked, lock: $('#lock').checked, days: g.days, rounds: 2, dd: g.dd, dn: g.dn, dates: dates(g.from, g.days, g.n) };
      }); E.go('plan');
    };
  }
  function redate(q, from, days) { // place the unfinished steps on new days; finished steps keep their dates
    var l = steps(q), k = l.filter(function (s) { return s.done; }).length; q.plan.days = days; q.plan.dates = l.slice(0, k).map(function (s) { return s.date; }).concat(dates(from, days, l.length - k));
  }

  function compare(p) { // percent correct in each practice exam, by battery
    var pl = p.plan, ns = []; for (var n = 1; n <= pl.rounds; n++) if (p.sessions.some(function (s) { return s.examId === pl.id + 'e' + n; })) ns.push(n); if (!ns.length) return '';
    return '<h2>Practice exam scores</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Battery</th>' + ns.map(function (n) { return '<th>Exam ' + n + '</th>'; }).join('') + '</tr></thead><tbody>' + GB.batteries.slice(0, pl.ach ? 4 : 3).map(function (b) {
      return '<tr><th>' + E.part(b) + '</th>' + ns.map(function (n) { var t = p.sessions.filter(function (s) { return s.examId === pl.id + 'e' + n && T[s.type] && T[s.type].bat === b; }).reduce(function (a, s) { return { right: a.right + s.right, total: a.total + s.total }; }, { right: 0, total: 0 }); return '<td class="num">' + (t.total ? E.pct(t) + '% <span class="muted small">' + t.right + ' of ' + t.total + '</span>' : '–') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div><p class="small muted">These are practice percentages, not CogAT® scores.</p>';
  }

  function page(v) {
    var p = S.me(); if (!p.plan) return form(p, false); if (v === 'edit' && next(p)) return form(p, true); if (v === 'new' && !next(p)) return form(p, false);
    var pl = p.plan, l = steps(p), n = l.filter(function (s) { return s.now; })[0], d = l.filter(function (s) { return s.done; }).length, b = n ? behind(n) : 0;
    E.show('<div class="wrap portal" style="max-width:980px">' + E.saveNote() + '<p class="crumb"><a href="#">← Practice</a></p><h1 style="font-size:1.9rem">Schedule</h1><p class="muted">Level ' + pl.level + ', ' + (pl.full ? 'full-length' : 'short') + ' practice exams. ' + d + ' of ' + l.length + ' steps done.</p><div class="bar" style="margin-bottom:22px"><i style="width:' + 100 * d / l.length + '%"></i></div>' +
      (b ? '<div class="note warn row"><span style="flex:1">The next step was due ' + nice(n.date) + ', ' + b + ' day' + (b === 1 ? '' : 's') + ' ago.</span><button class="btn small" data-plan="move">Move remaining steps to start today</button></div>' : '') +
      (n && !l.some(function (s) { return s.kind === 'day'; }) && l.some(function (s) { return s.kind === 'exam' && s.n === pl.rounds && !s.ss.length; }) ? '<div class="note row"><span style="flex:1">This schedule has exams only. You can add daily practice, with feedback after every question.</span><a class="btn small" href="#plan=edit">Add daily practice</a></div>' : '') +
      (n ? '' : '<div class="card" style="margin-bottom:24px"><h2>Schedule complete</h2><p>' + pl.rounds + ' practice exams and ' + pl.rounds + ' revenge tests are done. All results stay saved.</p><div class="row"><button class="btn" data-plan="more">Add another round</button><a class="btn alt" href="#plan=new">Create a new schedule</a></div></div>') +
      '<ol class="sched">' + l.map(function (s) {
        var st = s.done ? '<span class="state done">✓ Done</span>' : s.now ? '<span class="state ' + (b ? 'late' : 'now') + '">' + when(s) + '</span>' : '<span class="state">' + nice(s.date) + '</span>';
        var tail = s.kind === 'day' ? s.ss.slice(0, 1).map(function (x) { return '<a href="#review=' + x.id + '">' + x.right + ' of ' + x.total + ' correct, see the questions</a>'; }).join('') : s.kind === 'exam' ? s.ss.map(function (x) { return '<a href="#review=' + x.id + '">' + T[x.type].name + ': ' + E.pct(x) + '%</a>'; }).join('') + (s.done ? '<a href="#exam=' + s.eid + '"><b>Exam results</b></a>' : '') : s.ready && s.done ? '<span class="small">' + tally(s) + '</span>' : '';
        return '<li class="' + (s.done ? 'done' : s.now ? 'cur' : 'lock') + '"' + (s.now ? ' aria-current="step"' : '') + '><span class="no">' + (s.i + 1) + '</span><div class="what"><h2>' + s.name + ' ' + st + '</h2><p>' + (s.kind === 'rev' && s.done ? (s.st.length ? 'Concepts missed in the exam, tested again with new questions.' : 'Nothing was missed in this exam, so there was nothing to retest.') : about(p, s) + '.') + '</p>' + (tail ? '<div class="links">' + tail + '</div>' : '') + (s.now ? '<div class="acts">' + goBtn(p, s, '') + '</div>' : !s.done ? '<p class="small muted">Opens after step ' + s.i + '.</p>' : '') + '</div></li>';
      }).join('') + '</ol>' + compare(p) +
      '<div class="row" style="margin-top:26px">' + (n ? '<a class="btn alt small" href="#plan=edit">Change the schedule</a>' : '') + '<button class="link" data-plan="del">Delete schedule</button></div></div>');
  }
  function tally(s) { var b = s.st.filter(function (c) { return c.beat; }).length, r = s.st.length - b; return s.st.length ? b + ' of ' + s.st.length + ' concepts beaten' + (r ? '. Still to work on: ' + s.st.filter(function (c) { return !c.beat; }).map(function (c) { return GB.concepts[c.con].name; }).join(', ') : '') + '.' : ''; }

  /* ---------- revenge test ---------- */
  function rows(l) { return l.map(function (c) { var t = c.con.slice(0, 2), N = GB.concepts[c.con]; return '<details class="rev"><summary><span><b>' + esc(N.name) + '</b> <span class="muted small" style="font-weight:400">' + T[t].name + ' · missed ' + (c.n === 1 ? 'once' : c.n + ' times') + (c.carried ? ' · carried over' : '') + (c.tries ? ' · ' + c.tries + ' revenge ' + (c.tries === 1 ? 'try' : 'tries') : '') + '</span></span></summary><div class="in"><p><b>How to beat it:</b> ' + esc(N.tip) + '</p><p><a href="#review=' + c.sid + '">See the missed question and its explanation</a></p></div></details>'; }).join(''); }
  function revenge(key) {
    key = key || 'all'; var p = S.me(), pm = p.plan && key.indexOf(p.plan.id + 'e') === 0 ? steps(p).filter(function (s) { return s.kind === 'rev' && s.eid === key; })[0] : null;
    if (p.plan && key.indexOf(p.plan.id + 'e') === 0 && (!pm || !(pm.now || pm.done))) return E.go('plan');
    if (!pm && locked(p)) return E.go('plan');
    var st = status(p, key), l = left(p, key), per = l.length > 10 ? 1 : 2, now = l.slice().sort(function (a, b) { return a.tries - b.tries; }).slice(0, SITTING), n = now.length * per, won = st.filter(function (c) { return c.beat; });
    var back = pm ? '<a href="#plan">← Schedule</a>' : '<a href="#">← Practice</a>', title = pm ? pm.name : 'Revenge test', all = p.sessions.filter(function (s) { return s.mode !== 'rev' && (key === 'all' || s.id === key || s.examId === key); }).length;
    if (!l.length) return E.show('<div class="narrow portal"><p class="crumb">' + back + '</p><div class="card"><h1 style="font-size:1.8rem">' + title + '</h1><p>' + (won.length ? 'Every missed concept here has been retested. ' + won.length + ' of ' + st.length + ' beaten.' : all ? 'Nothing was missed, so there is nothing to retest.' : 'Finish some practice first. The concepts you miss will show up here.') + '</p><a class="btn" href="#' + (pm ? 'plan' : '') + '">' + (pm ? 'Back to the schedule' : 'Go to practice') + '</a></div></div>');
    var ts = []; now.forEach(function (c) { var t = c.con.slice(0, 2); if (ts.indexOf(t) < 0) ts.push(t); });
    E.show('<div class="narrow portal">' + E.saveNote() + '<p class="crumb">' + back + '</p><div class="card"><h1 style="font-size:1.8rem">' + title + '</h1><p>This test covers exactly the ' + (l.length === 1 ? 'concept' : l.length + ' concepts') + ' you missed' + (pm ? ' in practice exam ' + pm.n + (l.some(function (c) { return c.carried; }) ? ', plus those carried over' : '') : '') + '. The questions are new, and <b>every question has its own clock</b>.</p>' +
      '<ul class="tick"><li>The clock stops while you read an explanation. The next clock starts when you press the button.</li><li>If a clock runs out, that question closes and counts as missed, unless you had already chosen the right answer.</li><li>' + (per === 2 ? 'You get two new questions per concept. Get both right to beat it.' : 'You get one new question per concept. Get it right to beat it.') + (l.length > SITTING ? ' There are ' + l.length + ' concepts, so this takes more than one sitting.' : '') + '</li>' + (pm ? '<li>A concept missed ' + MAXTRY + ' times here moves on to the next round, so you never get stuck.</li>' : '') + '</ul>' +
      '<h2 style="font-size:1.15rem;margin-top:22px">Concepts to beat (' + l.length + ')</h2>' + rows(l) + (won.length ? '<p class="small muted" style="margin-top:12px">Already beaten: ' + won.map(function (c) { return esc(GB.concepts[c.con].name); }).join(', ') + '.</p>' : '') +
      E.radios('pace', 'Time for each question', [['1', 'Test pace', ts.slice(0, 3).map(function (t) { return T[t].name + ' ' + PACE[t] + ' s'; }).join(', ') + (ts.length > 3 ? ', and so on' : '')], ['2', 'Extra time', 'Twice as long for every question']]) +
      E.stashNote(p) + '<div class="acts"><button class="btn" id="go">Start: ' + n + ' question' + (n === 1 ? '' : 's') + '</button><span class="small muted">The first clock starts right away.</span></div></div></div>');
    $('#go').onclick = function () { var x = +$('[name=pace]:checked').value; this.disabled = true; this.textContent = 'Writing new questions…'; setTimeout(function () { startRevenge(key, now, per, x, pm ? pm.name : 'Revenge test'); }, 30); };
  }
  function startRevenge(key, list, per, pace, title) {
    var p = S.me(), used = {}, refs = [];
    list.forEach(function (c) { for (var i = 0; i < per; i++) { var t = c.con.slice(0, 2), r = GB.pickConcept(c.con, c.ref, p.seen[t] || {}, E.seed(), used); if (r) refs.push(r); } });
    for (var i = refs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), z = refs[i]; refs[i] = refs[j]; refs[j] = z; }
    if (!refs.length) return E.go('');
    E.begin({ type: 'mix', label: title, refs: refs, mode: 'rev', rev: key, lim: refs.map(function (r) { return PACE[r.t] * 1000 * pace; }), l: list[0].ref.l });
  }
  /* Shown above the review of a finished revenge test */
  function after(p, s) {
    var g = {}; conOf(s).forEach(function (k, i) { if (k) g[k] = (g[k] === undefined ? true : g[k]) && s.ok[i]; });
    var names = function (v) { return Object.keys(g).filter(function (k) { return g[k] === v; }).map(function (k) { return esc((GB.concepts[k] || {}).name || k); }); }, y = names(true), n = names(false), l = left(p, s.rev), pl = of(p, s);
    return '<div class="note"><p><b>' + (y.length ? 'Beaten: ' : 'No concept beaten this time.') + '</b>' + y.join(', ') + (y.length ? '.' : '') + '</p>' + (n.length ? '<p><b>Not yet: </b>' + n.join(', ') + '.</p>' : '') + '<p>' + (l.length ? l.length + ' concept' + (l.length === 1 ? ' is' : 's are') + ' left. The next questions will be new again.' : pl ? 'This revenge test is finished.' : 'Nothing is left to beat here.') + '</p></div>' +
      (l.length ? '<div class="row" style="margin-bottom:14px"><a class="btn" href="#revenge=' + esc(s.rev) + '">Continue the revenge test</a></div>' : '');
  }

  GB.plan = { status: status, left: left, steps: function () { return steps(S.me()); }, card: card, locked: locked, of: of, page: page, revenge: revenge, after: after, PACE: PACE };
  document.addEventListener('DOMContentLoaded', function () {
    E = GB.eng; var app = $('#app'); if (!app) return;
    app.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plan]'); if (!b) return; var k = b.dataset.plan;
      if (k === 'go') startStep();
      if (k === 'move') { S.update(function (q) { redate(q, iso(new Date()), q.plan.days); }); page(); }
      if (k === 'more') { S.update(function (q) { var z = q.plan, d = daysIn(z, z.rounds), dd = []; for (var i = 1; i <= z.rounds; i++) dd.push(daysIn(z, i)); z.dd = dd.concat(d); z.rounds++; z.dates = z.dates.concat(dates(iso(new Date()), z.days, d + parts(z).length + 1)); }); page(); }
      if (k === 'del' && confirm('Delete this schedule? Everything you finished stays in My results.')) { S.update(function (q) { q.plan = null; if (q.exam && q.exam.plan) q.exam = null; }); E.go(''); }
    });
  });
})();
