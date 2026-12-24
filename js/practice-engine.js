/* GateBuddy – practice-engine.js
   The practice portal: module picker, timer, questions, feedback, saved results.
   Screens are chosen by the part of the address after # (for example #setup=ns). */
(function () {
  'use strict';
  var GB = window.GB, $ = GB.$, $$ = GB.$$, esc = GB.esc, T = GB.types, ABC = GB.ABC, S = GB.store;
  var app, tick = null, cache = {}, spoken = {};
  var LIMIT = 10 * 60 * 1000; // ten minutes, exactly

  function uid() { return 's' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function seed() { return Math.floor(Math.random() * 4294967295); }
  function pct(s) { return s.total ? Math.round(100 * s.right / s.total) : 0; }
  function clock(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function item(ref) { var k = [ref.t, ref.s, ref.d, ref.k, ref.l].join('_'); return cache[k] || (cache[k] = GB.build(ref)); }
  function label(x) { return x.label || T[x.type].name; }
  function level() { return S.me().level === 11 ? 11 : 12; }
  function lvName(l, t) { return t === 'rd' || t === 'ma' ? (l === 11 ? 'Grade 5' : 'Grade 6') : 'Level ' + (l === 11 ? 11 : 12); }
  function full(x) { return label(x) + (x.type === 'mix' ? '' : ' – ' + lvName(x.l, x.type)); }
  function saveNote() { return GB.saveFailed ? '<div class="note warn" role="alert"><p>This browser is not saving results. It may be a private window. You can keep practicing, but results will be lost when you close the page.</p></div>' : ''; }
  function show(html, focus) { app.innerHTML = html; GB.sizeLabel(); window.scrollTo(0, 0); var h = $(focus || 'h1', app); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

  /* ---------- starting a session ---------- */
  function remember(p, r, it) { // note that a question has been used, so that it is not asked again
    var m = p.seen[r.t] = p.seen[r.t] || {}; [it.sig, it.alt, it.alt2].forEach(function (x) { if (x) m[GB.sigKey(x)] = p.tick; });
    var ks = Object.keys(m); if (ks.length > 2000) ks.sort(function (a, b) { return m[a] - m[b]; }).slice(0, ks.length - 2000).forEach(function (k) { delete m[k]; });
  }
  function begin(o) { // {type,label,refs,mode,timed,examId,l} and, for a revenge test, {rev,lim}
    var its = o.refs.map(item), keys = its.map(function (it) { return GB.sigKey(it.sig); }), now = Date.now();
    S.update(function (p) {
      p.tick++;
      o.refs.forEach(function (r, i) { // remember every question so that it is not used again
        remember(p, r, its[i]);
      });
      p.active = { id: uid(), type: o.type, label: o.label, refs: o.refs, h: keys, c: its.map(function (it) { return it.con; }), ans: o.refs.map(function () { return null; }), done: [], flag: [], i: 0, start: now, end: o.timed ? now + LIMIT : null, mode: o.mode, examId: o.examId || null, l: o.l === 11 ? 11 : 12 };
      if (o.gen) p.active.gen = o.gen;
      if (o.mode === 'rev') { p.active.rev = o.rev; p.active.lim = o.lim; p.active.took = []; p.active.qEnd = now + o.lim[0]; }
    });
    spoken = {}; go('run');
  }
  function startModule(type, full, mode, timed, hard, examId, l) {
    var p = S.me(), t = T[type]; l = l || level();
    begin({ type: type, refs: GB.pickSet(type, full ? t.full : t.quick, p.seen[type] || {}, seed(), hard, l), mode: mode, timed: timed, examId: examId, l: l });
  }
  function startFree() { // two questions from each battery, no sign-in
    var p = S.me(), refs = [];
    [['va', 'sc', 'vc'], ['na', 'np', 'ns'], ['fm', 'pf', 'fc']].forEach(function (g) {
      g.slice().sort(function () { return Math.random() - .5; }).slice(0, 2).forEach(function (t) { refs.push(GB.pickOne(t, { d: 1 + Math.floor(Math.random() * 2), l: level() }, p.seen[t] || {}, seed())); });
    });
    begin({ type: 'mix', label: 'Free sample', refs: refs, mode: 'learn', timed: false, l: level() });
  }
  function finish(auto) {
    clearInterval(tick); var a = S.me().active; if (!a) return go('');
    if (a.gen) { // an on-demand session ends whenever the student likes, so questions left open do not count
      var kp = a.refs.map(function (_, i) { return i; }).filter(function (i) { return a.done[i]; }); if (!kp.length) { S.update(function (p) { p.active = null; }); return go('make'); }
      ['refs', 'h', 'c', 'ans'].forEach(function (k) { var l = a[k]; a[k] = kp.map(function (i) { return l[i]; }); });
    }
    var ok = a.refs.map(function (r, i) { return a.ans[i] !== null && item(r).answer === a.ans[i]; }), now = Date.now();
    if (a.end && now > a.end) now = a.end;
    var s = { id: a.id, type: a.type, label: a.label, at: now, dur: now - a.start, timed: !!a.end, mode: a.mode, auto: !!auto, refs: a.refs, h: a.h, ans: a.ans, ok: ok, right: ok.filter(Boolean).length, total: a.refs.length, examId: a.examId || undefined, l: a.l, c: a.c || a.refs.map(function (r) { return item(r).con; }) };
    if (a.mode === 'rev') { s.rev = a.rev; s.took = a.took; s.lim = a.lim; s.dur = a.took.reduce(function (x, y) { return x + y; }, 0); }
    S.update(function (p) {
      p.sessions.push(s); p.active = null;
      a.refs.forEach(function (r, i) { var k = a.h[i]; if (!ok[i]) p.missed[k] = { ref: r, at: now, fixed: false }; else if (p.missed[k]) p.missed[k].fixed = true; });
      if (a.examId && p.exam && p.exam.id === a.examId) { p.exam.sessions.push(s.id); p.exam.idx++; }
    });
    if (a.examId) go('exam'); else go('review=' + s.id);
  }

  /* ---------- portal ---------- */
  function portal() {
    var p = S.me(), last = {}, best = {}; p.sessions.forEach(function (s) { last[s.type] = s; best[s.type] = Math.max(best[s.type] || 0, pct(s)); });
    var weak = GB.order.filter(function (t) { return last[t]; }).sort(function (a, b) { return pct(last[a]) - pct(last[b]); })[0], untried = GB.order.filter(function (t) { return !last[t]; });
    var miss = Object.keys(p.missed).filter(function (k) { return !p.missed[k].fixed; }).length;
    var next = weak && pct(last[weak]) < 80 ? [weak, 'Your last score here was ' + pct(last[weak]) + '%, the lowest so far.'] : untried.length && p.sessions.length ? [untried[0], 'You have not tried this module yet.'] : null;
    var lk = GB.plan.locked(p), L = level(), open = GB.plan.status(p, 'all').filter(function (c) { return !c.beat; }).length;
    function mod(t) { var s = last[t]; return '<a class="mod' + (lk ? ' off' : '') + '" href="#setup=' + t + '"><span><b>' + T[t].name + '</b><small>' + (s ? 'Last ' + pct(s) + '%, best ' + best[t] + '%' : T[t].full + ' questions, 10 minutes') + '</small></span><i>' + (lk ? 'Locked' : 'Start') + '</i></a>'; }
    show('<div class="wrap portal">' + saveNote() + '<div class="row" style="justify-content:space-between;margin-bottom:20px"><div><h1 style="font-size:2rem;margin:0">Practice portal</h1><p style="margin:0" class="muted">' + (S.id() === 'guest' ? 'Practicing as a guest. <a href="../account.html">Sign in with a nickname</a> to keep each student’s results separate.' : 'Signed in as ' + esc(p.name) + '.') + '</p></div><div class="row"><a class="btn alt small" href="#results">My results</a><a class="btn alt small" href="#skills">Skills map</a>' + (miss ? '<a class="btn alt small" href="#missed">Missed questions (' + miss + ')</a>' : '') + '</div></div>' +
      '<fieldset class="lvpick"><legend>Practice level</legend><div class="seg">' + [[11, 'Level 11', 'Usual level for Grade 5'], [12, 'Level 12', 'Usual level for Grade 6']].map(function (o) { return '<label><input type="radio" name="lv" value="' + o[0] + '"' + (L === o[0] ? ' checked' : '') + '><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div></fieldset>' +
      (p.active ? '<div class="note row"><span style="flex:1"><b>' + esc(label(p.active)) + '</b> is in progress' + (p.active.end || p.active.qEnd ? ', and its timer is still running' : '') + '.</span><a class="btn small" href="#run">Continue</a></div>' : '') +
      (p.exam && !p.active && !p.exam.plan ? '<div class="note row"><span style="flex:1">Your practice test is in progress: ' + p.exam.idx + ' of ' + p.exam.types.length + ' modules done.</span><a class="btn small" href="#exam">Continue the test</a></div>' : '') +
      GB.plan.card(p) +
      '<div class="card plan"><div><h2>Questions on demand</h2><p>Press a button and get a brand-new question, as many times as you like. Pick any type, skill, or difficulty.</p></div><div class="acts">' + (lk ? '<span class="muted">Opens when today’s scheduled step is done.</span>' : '<a class="btn" href="#make">Generate questions</a>') + '<a class="btn alt" href="#sheet">Print a worksheet</a></div></div>' +
      (next && !p.active && !lk ? '<div class="note row"><span style="flex:1"><b>Suggested next: ' + T[next[0]].name + '.</b> ' + next[1] + '</span><a class="btn small" href="#setup=' + next[0] + '">Practice it</a></div>' : '') +
      '<h2 style="margin-top:30px">Practice by module</h2>' + (lk ? '<p class="muted">These open again when today’s scheduled step is done.</p>' : '') +
      '<div class="bats">' + GB.batteries.slice(0, 3).map(function (b) { return '<div class="card bat"><h3>' + b + ' battery</h3>' + GB.order.filter(function (t) { return T[t].bat === b; }).map(mod).join('') + '</div>'; }).join('') + '</div>' +
      '<div class="bats" style="margin-top:20px"><div class="card bat"><h3>Achievement practice</h3>' + mod('rd') + mod('ma') + '</div><div class="card bat"><h3>Revenge test</h3><p>New questions on exactly the concepts you missed, with a separate clock on every question.</p>' + (lk && open ? '<p class="muted">' + open + ' concept' + (open === 1 ? '' : 's') + ' to beat. Locked until today’s step is done.</p>' : open ? '<p><b class="num">' + open + '</b> concept' + (open === 1 ? '' : 's') + ' to beat.</p><a class="btn" href="#revenge=all">Take revenge</a>' : '<p class="muted">' + (p.sessions.length ? 'No missed concepts right now.' : 'Finish a module first. Anything you miss will show up here.') + '</p>') + '</div>' +
      '<div class="card bat"><h3>Full practice test</h3><p>All nine reasoning modules in test order, with a pause between modules. Every test uses new questions.</p><div class="row">' + (lk ? '<span class="muted">Locked until today’s step is done.</span>' : '<a class="btn" href="#newexam">Set up a test</a><a class="btn alt" href="#free">Free sample</a>') + '</div></div></div></div>');
    $$('[name=lv]').forEach(function (r) { r.onchange = function () { var v = +r.value; S.update(function (q) { q.level = v; }); portal(); var e = $('[name=lv][value="' + v + '"]'); if (e) e.focus({ preventScroll: true }); }; });
  }

  /* ---------- module setup ---------- */
  function radios(name, legend, list) { return '<fieldset><legend>' + legend + '</legend><div class="seg">' + list.map(function (o, i) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div></fieldset>'; }
  var TIMER = '<label class="sw"><span><b>Enable 10-minute timer</b><small class="muted">Counts down from 10:00 and submits the module when time runs out.</small></span><input type="checkbox" role="switch" id="timed"></label>';
  function setup(t) {
    var x = T[t], p = S.me(), L = level(), lv = lvName(L, t); if (!x) return go(''); if (GB.plan.locked(p)) return go('plan');
    show('<div class="narrow portal"><p class="crumb"><a href="#">← All modules</a></p><form class="card" id="set"><span class="badge">' + x.bat + '</span><h1 style="font-size:1.8rem;margin-top:12px">' + x.name + ' – ' + lv + '</h1><p>' + x.how + '</p><p class="note"><b>Strategy:</b> ' + x.tip + '</p>' +
      (p.active ? '<div class="note warn"><p>Starting this will discard the unfinished ' + esc(label(p.active)) + ' module.</p></div>' : '') +
      radios('len', 'Length', [['q', 'Short set', x.quick + ' questions'], ['f', x.bat === 'Achievement' ? 'Longer set' : 'Full module', x.full + ' questions' + (x.bat === 'Achievement' ? '' : ', the same number as the real ' + lv + ' subtest')]]) + TIMER +
      radios('mode', 'When to show explanations', [['learn', 'After each question', 'Best for learning a question type'], ['test', 'At the end', 'Best for practicing test conditions']]) +
      (t === 'rd' ? '' : '<label class="sw"><span><b>Challenge mode</b><small class="muted">Skips the easier questions wherever possible.</small></span><input type="checkbox" role="switch" id="hard"></label>') + '<div class="acts"><button class="btn">Start module</button></div></form></div>');
    var tm = $('#timed'); tm.onchange = function () { if (tm.checked) $('[name=mode][value=test]').checked = true; };
    $('#set').onsubmit = function (e) { e.preventDefault(); var b = $('#set .btn'); b.disabled = true; b.textContent = 'Checking questions…'; var o = [t, $('[name=len]:checked').value === 'f', $('[name=mode]:checked').value, tm.checked, !!($('#hard') && $('#hard').checked)]; setTimeout(function () { startModule.apply(null, o); }, 30); };
  }

  /* ---------- running ---------- */
  function run() {
    var a = S.me().active; if (!a) return go('');
    clearInterval(tick);
    if (a.end && Date.now() >= a.end) return finish(true);
    if (!a.refs.every(item)) { S.update(function (p) { p.active = null; }); return go(''); }
    if (a.mode === 'rev') return runRev(a);
    var n = a.refs.length, i = a.i, ref = a.refs[i], it = item(ref), x = T[ref.t], rev = !!a.done[i], G = a.gen, good = G ? a.refs.filter(function (r, j) { return a.done[j] && item(r).answer === a.ans[j]; }).length : 0, learn = a.mode === 'learn', ans = a.ans.filter(function (v) { return v !== null; }).length;
    var ach = x.bat === 'Achievement', name = x.name, lv = lvName(ref.l, ref.t), gr = ref.l === 11 ? 'Grade 5' : 'Grade 6';
    show('<div class="runbar"><div class="wrap"><div class="line"><strong>' + (a.label ? esc(a.label) : name + ' – ' + lv) + '</strong>' + (a.end ? '<span class="timer" id="clock" role="timer" aria-label="Time left"></span>' : '<span class="muted small">' + (G ? good + ' of ' + a.done.filter(Boolean).length + ' correct' : 'Untimed') + '</span>') + '<button class="link" data-a="quit">Exit</button></div><div class="bar" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + ans + '"><i style="width:' + 100 * ans / n + '%"></i></div></div></div><p class="sr" id="say" aria-live="assertive"></p>' +
      '<div class="wrap">' + saveNote() + '<article class="card q"><p class="meta">Question ' + (i + 1) + (G ? '' : ' of ' + n) + '</p><h1 class="qh">' + name + ' Practice Question</h1><p class="meta">' + gr + ' · ' + (ach ? '' : lv + ' · ') + GB.DIFF[it.d] + '</p><span class="badge">' + (x.bat === 'Nonverbal' ? 'Non-Verbal' : x.bat) + '</span><hr>' +
      '<div class="qtools">' + (window.speechSynthesis ? '<button class="link" type="button" data-say>Read aloud</button>' : '') + '<button class="link" type="button" data-size>Text size</button></div>' + (it.pre || '') + '<p class="prompt">' + it.prompt + '</p><div class="stem">' + it.stem + '</div><p class="choose">Choose the best answer:</p>' + GB.optionsHtml(it, 'ans', a.ans[i], rev) +
      '<div class="acts">' + (learn ? (rev ? (G && i === n - 1 ? '<button class="btn" data-a="next">Generate next question</button><button class="btn alt" data-a="like">One more like this</button><button class="link" data-a="submit">Finish and save</button>' : '<button class="btn" data-a="next">' + (i === n - 1 ? 'Finish module' : 'Next question') + '</button>') : '<button class="btn" data-a="check"' + (a.ans[i] === null ? ' disabled' : '') + '>Check Answer</button>') :
        '<button class="btn alt" data-a="prev"' + (i ? '' : ' disabled') + '>Back</button>' + (i < n - 1 ? '<button class="btn" data-a="next">Next</button>' : '<button class="btn" data-a="submit">Submit module</button>')) +
      (G ? '' : '<button class="btn alt push" data-a="flag" aria-pressed="' + !!a.flag[i] + '">' + (a.flag[i] ? '⚑ Flagged' : '⚐ Flag for review') + '</button>') + '</div>' +
      '<div id="fb" aria-live="polite">' + (rev ? GB.feedbackHtml(it, a.ans[i]) : '') + '</div>' +
      '<p class="checked">' + (ref.k === undefined ? 'This question was generated just for you. Its answer' + (it.optFig ? ' and diagrams were' : ' was') + ' checked before it was shown.' : 'From the GateBuddy question bank.') + ' Keyboard: A–' + ABC[it.opts.length - 1] + ' to choose, Enter to continue.</p></article>' +
      '<nav class="dots" aria-label="Questions">' + a.refs.map(function (_, j) { var c = a.done[j] ? (item(a.refs[j]).answer === a.ans[j] ? 'right' : 'wrong') : a.ans[j] !== null ? 'has' : ''; return '<button data-a="jump" data-i="' + j + '" class="' + c + (a.flag[j] ? ' flag' : '') + '"' + (j === i ? ' aria-current="true"' : '') + ' aria-label="Question ' + (j + 1) + (c === 'right' ? ', correct' : c === 'wrong' ? ', incorrect' : c ? ', answered' : ', not answered') + (a.flag[j] ? ', flagged' : '') + '">' + (j + 1) + '</button>'; }).join('') + '</nav>' +
      (!learn || (!G && ans && !(rev && i === n - 1)) ? '<p style="text-align:center;margin-top:16px"><button class="link" data-a="submit">Submit module now</button></p>' : '') + '</div>', '.qh');
    if (a.end) { showTime(a.end); tick = setInterval(function () { showTime(a.end); }, 250); }
  }
  /* Revenge test: one question at a time, each with its own clock. The clock stops while the explanation is open. */
  function runRev(a) {
    if (!a.done[a.i] && Date.now() >= a.qEnd) { lock(true); a = S.me().active; }
    var n = a.refs.length, i = a.i, ref = a.refs[i], it = item(ref), x = T[ref.t], rev = !!a.done[i], N = GB.concepts[it.con] || { name: x.name, tip: '' }, sec = Math.round(a.lim[i] / 1000), late = rev && a.took[i] >= a.lim[i], dn = a.done.filter(Boolean).length;
    show('<div class="runbar"><div class="wrap"><div class="line"><strong>' + esc(a.label) + '</strong>' + (rev ? '<span class="muted small">Clock stopped</span>' : '<span class="timer" id="clock" role="timer" aria-label="Time left for this question"></span>') + '<button class="link" data-a="quit">Exit</button></div><div class="bar qbar' + (rev ? ' off' : '') + '" aria-hidden="true"><i id="qbar"></i></div></div></div><p class="sr" id="say" aria-live="assertive"></p>' +
      '<div class="wrap">' + saveNote() + '<article class="card q"><p class="meta">Question ' + (i + 1) + ' of ' + n + ' · ' + sec + ' seconds for this question</p><h1 class="qh">Revenge: ' + esc(N.name) + '</h1><p class="meta">' + x.name + ' · ' + lvName(ref.l, ref.t) + ' · ' + GB.DIFF[it.d] + '</p><span class="badge">' + (x.bat === 'Nonverbal' ? 'Non-Verbal' : x.bat) + '</span><hr>' +
      '<div class="qtools">' + (window.speechSynthesis ? '<button class="link" type="button" data-say>Read aloud</button>' : '') + '<button class="link" type="button" data-size>Text size</button></div>' + (it.pre || '') + '<p class="prompt">' + it.prompt + '</p><div class="stem">' + it.stem + '</div><p class="choose">Choose the best answer:</p>' + GB.optionsHtml(it, 'ans', a.ans[i], rev) +
      '<div class="acts">' + (rev ? '<button class="btn" data-a="next">' + (i === n - 1 ? 'See results' : 'Start next question') + '</button><span class="small muted">' + (i === n - 1 ? '' : 'The next clock starts when you press the button.') + '</span>' : '<button class="btn" data-a="check"' + (a.ans[i] === null ? ' disabled' : '') + '>Lock in answer</button>') + '</div>' +
      '<div id="fb" aria-live="polite">' + (rev ? (late ? '<p class="note"><b>Time ran out.</b> ' + (a.ans[i] === null ? 'This question counts as missed.' : 'The option you had chosen was used as your answer.') + '</p>' : '') + GB.feedbackHtml(it, a.ans[i]) : '') + '</div>' +
      '<p class="checked">' + (ref.k === undefined ? 'New question, generated for this test on a concept you missed. Its answer was checked before it was shown.' : 'New question from the GateBuddy question bank, on a concept you missed.') + ' Keyboard: A–' + ABC[it.opts.length - 1] + ' to choose, Enter to continue.</p></article>' +
      '<div class="dots" role="img" aria-label="' + dn + ' of ' + n + ' questions done">' + a.refs.map(function (_, j) { return '<span class="' + (a.done[j] ? (item(a.refs[j]).answer === a.ans[j] ? 'right' : 'wrong') : '') + (j === i ? ' cur' : '') + '">' + (j + 1) + '</span>'; }).join('') + '</div></div>', '.qh');
    if (!rev) { qTime(a); tick = setInterval(function () { qTime(a); }, 200); }
  }
  function qTime(a) {
    var left = a.qEnd - Date.now(), c = $('#clock'); if (left <= 0) { clearInterval(tick); lock(true); return run(); } if (!c) return clearInterval(tick);
    c.textContent = clock(left); c.className = 'timer' + (left <= 5000 ? ' crit' : left <= 10000 ? ' warn' : ''); $('#qbar').style.width = 100 * left / a.lim[a.i] + '%';
    if (left <= 10000 && !spoken['q' + a.qEnd]) { spoken['q' + a.qEnd] = 1; $('#say').textContent = '10 seconds left'; }
  }
  function lock(auto) { // close the current question and stop its clock
    setA(function (z) { if (z.mode !== 'rev' || z.done[z.i]) return; z.done[z.i] = true; z.took[z.i] = auto ? z.lim[z.i] : Math.min(z.lim[z.i] - 1, Math.max(0, z.lim[z.i] - (z.qEnd - Date.now()))); z.qEnd = null; });
  }
  function showTime(end) {
    var left = end - Date.now(), c = $('#clock'); if (left <= 0) return finish(true); if (!c) return clearInterval(tick);
    c.textContent = clock(left); c.className = 'timer' + (left <= 30000 ? ' crit' : left <= 120000 ? ' warn' : '');
    [[120000, '2 minutes left'], [30000, '30 seconds left']].forEach(function (w) { if (left <= w[0] && left > w[0] - 5000 && !spoken[w[0] + '_' + end]) { spoken[w[0] + '_' + end] = 1; $('#say').textContent = w[1]; } });
  }
  function setA(fn) { S.update(function (p) { if (p.active) fn(p.active); }); }
  function act(k, b) {
    var a = S.me().active; if (window.speechSynthesis) speechSynthesis.cancel();
    if (a && a.mode === 'rev') {
      if (k === 'check' && a.ans[a.i] !== null && !a.done[a.i]) { lock(Date.now() >= a.qEnd); var w = window.scrollY; run(); window.scrollTo(0, w); $('#fb').scrollIntoView({ block: 'nearest' }); $('[data-a=next]').focus({ preventScroll: true }); }
      else if (k === 'next' && a.done[a.i]) { if (a.i === a.refs.length - 1) return finish(false); setA(function (z) { z.i++; z.qEnd = Date.now() + z.lim[z.i]; }); run(); }
      else if (k === 'quit') { if (!a.done[a.i] && !confirm('Leave the revenge test? The clock for this question keeps running. The other questions wait for you.')) return; clearInterval(tick); go(''); }
      return;
    }
    if (k === 'check' && a && a.ans[a.i] !== null && !a.done[a.i]) { setA(function (z) { z.done[z.i] = true; }); var y = window.scrollY; run(); window.scrollTo(0, y); $('#fb').scrollIntoView({ block: 'nearest' }); $('[data-a=next]').focus({ preventScroll: true }); }
    else if (k === 'like' && a && a.gen) GB.tools.more(true);
    else if (k === 'next' && a) { if (a.gen && a.i === a.refs.length - 1) return a.done[a.i] ? GB.tools.more(false) : null; if (a.i === a.refs.length - 1) return a.mode === 'learn' ? submit(a) : null; setA(function (z) { z.i++; }); run(); }
    else if (k === 'prev') { setA(function (z) { z.i = Math.max(0, z.i - 1); }); run(); }
    else if (k === 'jump') { setA(function (z) { z.i = +b.dataset.i; }); run(); }
    else if (k === 'flag') { setA(function (z) { z.flag[z.i] = !z.flag[z.i]; }); var s = window.scrollY; run(); window.scrollTo(0, s); $('[data-a=flag]').focus({ preventScroll: true }); }
    else if (k === 'submit') submit(a);
    else if (k === 'quit') { clearInterval(tick); if (a && a.end) { if (!confirm('Leave this module? Your answers are saved, but the timer keeps running.')) return run(); } go(''); }
  }
  function submit(a) {
    if (!a) return; if (a.gen) return finish(false); var left = a.ans.filter(function (v) { return v === null; }).length, x = S.me().exam;
    if (x && x.plan && x.id === a.examId && left > a.refs.length / 2) { alert('This module counts toward the schedule. Answer at least ' + Math.ceil(a.refs.length / 2) + ' of the ' + a.refs.length + ' questions, or keep working until the clock runs out.'); return; }
    if (left && !confirm(left + (left === 1 ? ' question has' : ' questions have') + ' no answer. Submit anyway?')) return; finish(false);
  }

  /* ---------- results of one module ---------- */
  function reviewList(s) {
    return s.refs.map(function (r, i) {
      var it = item(r), x = T[r.t]; if (!it || (s.h && s.h[i] && GB.sigKey(it.sig) !== s.h[i])) return '<details class="rev" data-ok="' + s.ok[i] + '"><summary>' + (i + 1) + '. ' + x.name + '</summary><div class="in">This question came from an earlier version of GateBuddy and can no longer be shown. Its score is still counted.</div></details>';
      return '<details class="rev" data-ok="' + s.ok[i] + '" data-i="' + i + '"><summary><span class="mark ' + (s.ok[i] ? 'ok">✓' : 'no">✕') + '</span><span>Question ' + (i + 1) + (s.type === 'mix' ? ': ' + x.name : '') + ' <span class="muted small" style="font-weight:400">' + (GB.concepts[it.con] ? esc(GB.concepts[it.con].name) + ' · ' : '') + GB.DIFF[it.d] + ' · ' + (s.ok[i] ? 'Correct' : s.ans[i] === null ? (s.mode === 'rev' ? 'Time ran out' : 'No answer') + ', correct was ' + ABC[it.answer] : 'You chose ' + ABC[s.ans[i]] + ', correct was ' + ABC[it.answer]) + '</span></span></summary><div class="in"></div></details>';
    }).join('');
  }
  function wireReview(s) {
    $$('.rev[data-i]').forEach(function (d) {
      d.addEventListener('toggle', function () { var b = $('.in', d); if (d.open && !b.innerHTML) { var i = +d.dataset.i, it = item(s.refs[i]); b.innerHTML = (it.pre || '') + '<p class="prompt">' + it.prompt + '</p><div class="stem">' + it.stem + '</div>' + GB.optionsHtml(it, 'r' + i, s.ans[i], true) + GB.feedbackHtml(it, s.ans[i]) + (GB.concepts[it.con] && !GB.plan.locked(S.me()) ? '<p style="margin:16px 0 0"><a class="btn alt small" href="#make=' + it.con + '">Generate new questions like this</a></p>' : ''); } });
    });
  }
  function review(id) {
    var p = S.me(), s = p.sessions.filter(function (z) { return z.id === id; })[0]; if (!s) return go('results');
    var wrong = s.total - s.right, prev = p.sessions.filter(function (z) { return z.type === s.type && s.type !== 'mix' && z.at < s.at && (z.l || 12) === (s.l || 12); }).pop(), pl = GB.plan.of(p, s);
    show('<div class="wrap portal" style="max-width:980px">' + saveNote() + '<p class="crumb"><a href="#">← All modules</a></p><h1 style="font-size:1.9rem">' + esc(full(s)) + ' results</h1>' + (s.auto ? '<div class="note"><p>Time ran out, so the module was submitted automatically. Questions without an answer are counted as missed.</p></div>' : '') +
      '<div class="score"><div><b class="num">' + s.right + ' of ' + s.total + '</b><span>correct</span></div><div><b class="num">' + pct(s) + '%</b><span>' + (s.mode === 'rev' ? 'of the new questions' : prev ? 'last time ' + pct(prev) + '%' : s.type === 'mix' ? 'of this set' : 'first score in this module') + '</span></div><div><b class="num">' + clock(s.dur) + '</b><span>' + (s.mode === 'rev' ? 'on the question clocks' : s.timed ? 'of 10:00 used' : 'time spent, untimed') + '</span></div><div><b class="num">' + clock(s.dur / s.total) + '</b><span>average per question</span></div></div>' +
      (s.mode === 'rev' ? GB.plan.after(p, s) : '') +
      '<div class="row" style="margin-bottom:26px">' + (pl ? '<a class="btn" href="#plan">Back to the schedule</a>' : s.mode === 'rev' ? '' : (wrong ? '<a class="btn" href="#revenge=' + s.id + '">Revenge test on what you missed</a>' : '') + (s.type === 'mix' ? '<a class="btn alt" href="#make">Questions on demand</a>' : '<a class="btn alt" href="#setup=' + s.type + '">New set of questions</a>')) + (s.examId ? '<a class="btn alt" href="#exam=' + esc(s.examId) + '">Test summary</a>' : '') + '<a class="btn alt" href="#results">My results</a></div>' +
      '<div class="row" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0">Every question explained</h2><label class="row small" style="gap:8px;min-height:44px"><input type="checkbox" id="only" style="width:20px;height:20px"' + (wrong ? '' : ' disabled') + '> Show missed only (' + wrong + ')</label></div><div id="list">' + reviewList(s) + '</div><p class="small muted">This score shows progress in GateBuddy practice. It is not a CogAT® score and cannot predict one.</p></div>');
    wireReview(s); $('#only').onchange = function (e) { $$('.rev').forEach(function (d) { d.hidden = e.target.checked && d.dataset.ok === 'true'; }); };
    var f = $('.rev[data-ok=false][data-i]'); if (f) f.open = true;
  }

  /* ---------- full practice test ---------- */
  function newExam() {
    var p = S.me(), L = level(); if (GB.plan.locked(p)) return go('plan');
    show('<div class="narrow portal"><p class="crumb"><a href="#">← All modules</a></p><form class="card" id="set"><h1 style="font-size:1.8rem">Full practice test – Level ' + L + '</h1><p>The nine reasoning modules come in order: Verbal, Quantitative, then Nonverbal. You choose when to start each one, so you can take a break or spread the test over several days.</p>' +
      (p.active || p.exam ? '<div class="note warn"><p>Starting a new test will replace the unfinished ' + (p.exam ? 'test' : 'module') + '. Completed modules stay in My results.</p></div>' : '') +
      radios('len', 'Length', [['f', 'Full length', '176 questions, like Level ' + L], ['q', 'Short', '86 questions']]) + TIMER + '<label class="sw"><span><b>Add reading and mathematics</b><small class="muted">Two achievement modules at the end.</small></span><input type="checkbox" role="switch" id="ach" checked></label><div class="acts"><button class="btn">Create test</button></div></form></div>');
    $('#timed').checked = true;
    $('#set').onsubmit = function (e) {
      e.preventDefault(); var full = $('[name=len]:checked').value === 'f', timed = $('#timed').checked, types = GB.order.slice(0, $('#ach').checked ? 11 : 9);
      S.update(function (q) { q.active = null; q.exam = { id: uid(), at: Date.now(), types: types, idx: 0, full: full, timed: timed, sessions: [], l: L }; }); go('exam');
    };
  }
  function exam(id) {
    var p = S.me(), x = p.exam;
    if (!id && x && p.active && p.active.examId === x.id) return go('run');
    if (!id && x && x.idx >= x.types.length) { var done = x.id; S.update(function (q) { q.exam = null; }); return go(x.plan ? 'plan' : 'exam=' + done); }
    if (id) { // summary
      var ss = p.sessions.filter(function (s) { return s.examId === id; }); if (!ss.length) return go('');
      function tot(l) { return { right: l.reduce(function (a, s) { return a + s.right; }, 0), total: l.reduce(function (a, s) { return a + s.total; }, 0) }; }
      show('<div class="wrap portal" style="max-width:980px"><p class="crumb"><a href="#">← All modules</a></p><h1 style="font-size:1.9rem">Practice test summary</h1><div class="score">' + GB.batteries.map(function (b) { var l = ss.filter(function (s) { return T[s.type].bat === b; }), t = tot(l); return l.length ? '<div><b class="num">' + pct(t) + '%</b><span>' + b + ', ' + t.right + ' of ' + t.total + '</span></div>' : ''; }).join('') + '</div><div class="tablewrap" tabindex="0"><table><thead><tr><th>Module</th><th>Correct</th><th>Time</th><th>Explanations</th></tr></thead><tbody>' + ss.map(function (s) { return '<tr><th>' + full(s) + '</th><td class="num">' + s.right + ' of ' + s.total + ' (' + pct(s) + '%)</td><td class="num">' + clock(s.dur) + '</td><td><a href="#review=' + s.id + '">Review answers</a></td></tr>'; }).join('') + '</tbody></table></div><div class="row" style="margin-bottom:20px">' + (GB.plan.of(p, ss[0]) ? '<a class="btn" href="#plan">Back to the schedule</a>' : ss.some(function (s) { return s.right < s.total; }) ? '<a class="btn" href="#revenge=' + esc(id) + '">Revenge test on what you missed</a>' : '') + '</div><p class="small muted">These are practice percentages, not CogAT® scores. A real score compares a student with others of the same age and grade.</p></div>');
      return;
    }
    if (!x) return go('');
    var t = x.types[x.idx], y = T[t], lastS = x.sessions.length ? p.sessions.filter(function (s) { return s.id === x.sessions[x.sessions.length - 1]; })[0] : null;
    show('<div class="narrow portal"><div class="card"><p class="muted">' + (x.plan ? 'Practice exam ' + x.round + ', ' + x.part + ': module ' : 'Practice test, module ') + (x.idx + 1) + ' of ' + x.types.length + '</p><div class="bar" style="margin-bottom:20px"><i style="width:' + 100 * x.idx / x.types.length + '%"></i></div>' + (lastS ? '<p class="note">' + label(lastS) + ' is saved. You will see scores and explanations at the end of ' + (x.plan ? 'this part' : 'the test') + '.</p>' : '') + '<span class="badge">' + y.bat + '</span><h1 style="font-size:1.8rem;margin-top:12px">' + y.name + ' – ' + lvName(x.l, t) + '</h1><p>' + y.how + '</p><p><b>' + (x.full ? y.full : y.quick) + ' questions, ' + (x.timed ? '10 minutes' : 'untimed') + '.</b>' + (x.timed ? ' The clock starts when you press Start.' : '') + '</p><div class="acts"><button class="btn" id="go">Start</button><a class="btn alt" href="#">Take a break</a>' + (x.plan ? '' : '<button class="link push" id="stop">End the test here</button>') + '</div></div></div>');
    $('#go').onclick = function () { this.disabled = true; this.textContent = 'Checking questions…'; setTimeout(function () { startModule(t, x.full, 'test', x.timed, false, x.id, x.l); }, 30); };
    if ($('#stop')) $('#stop').onclick = function () { if (!confirm('End this practice test? Completed modules stay in your results.')) return; S.update(function (q) { q.exam = null; }); go(x.sessions.length ? 'exam=' + x.id : ''); };
  }

  /* ---------- my results ---------- */
  function chart(list) { // percent correct by session, one series
    var W = 860, H = 230, L = 44, R = 50, Tp = 16, B = 30, n = list.length, x = function (i) { return n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1); }, y = function (v) { return Tp + (H - Tp - B) * (1 - v / 100); };
    var g = [0, 50, 100].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#dde5ee"/><text x="' + (L - 9) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="13" fill="#5b6b7d">' + v + '%</text>'; }).join('');
    var pts = list.map(function (s, i) { return [x(i), y(pct(s))]; }), e = pts[n - 1];
    return '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Percent correct in each session, oldest to newest. The table below has the same numbers.">' + g + '<text x="' + L + '" y="' + (H - 6) + '" font-size="13" fill="#5b6b7d">' + GB.dateStr(list[0].at) + '</text>' + (n > 1 ? '<text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" font-size="13" fill="#5b6b7d">' + GB.dateStr(list[n - 1].at) + '</text>' : '') +
      '<polyline points="' + pts.map(function (q) { return q.join(','); }).join(' ') + '" fill="none" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + pts.map(function (q, i) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="5" fill="#2563eb" stroke="#fff" stroke-width="2"/><circle data-p="' + i + '" cx="' + q[0] + '" cy="' + q[1] + '" r="17" fill="transparent"/>'; }).join('') + '<text x="' + (e[0] + 11) + '" y="' + (e[1] + 5) + '" font-size="14" font-weight="650" fill="#1a2b3c">' + pct(list[n - 1]) + '%</text></svg><div class="tip" hidden></div></div>';
  }
  function results(filter) {
    var p = S.me(), all = p.sessions.slice().sort(function (a, b) { return a.at - b.at; });
    if (!all.length) return show('<div class="narrow portal"><p class="crumb"><a href="#">← All modules</a></p><div class="card"><h1 style="font-size:1.8rem">My results</h1><p>No results yet. Finish a module and its score, date, and explanations will be saved here.</p><a class="btn" href="#">Choose a module</a></div></div>');
    var types = GB.order.filter(function (t) { return all.some(function (s) { return s.type === t; }); }), f = types.indexOf(filter) >= 0 ? filter : '', list = f ? all.filter(function (s) { return s.type === f; }) : all;
    var q = list.reduce(function (a, s) { return a + s.total; }, 0), r = list.reduce(function (a, s) { return a + s.right; }, 0), miss = Object.keys(p.missed).filter(function (k) { return !p.missed[k].fixed && (!f || p.missed[k].ref.t === f); }).length;
    show('<div class="wrap portal" style="max-width:980px">' + saveNote() + '<p class="crumb"><a href="#">← All modules</a></p><div class="row" style="justify-content:space-between;margin-bottom:18px"><h1 style="font-size:1.9rem;margin:0">' + (S.id() === 'guest' ? 'My results' : 'Results for ' + esc(p.name)) + '</h1><label class="row small" style="gap:8px">Module <select id="flt" style="width:auto"><option value="">All modules</option>' + types.map(function (t) { return '<option value="' + t + '"' + (t === f ? ' selected' : '') + '>' + T[t].name + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="score"><div><b class="num">' + list.length + '</b><span>modules completed</span></div><div><b class="num">' + q + '</b><span>questions answered</span></div><div><b class="num">' + Math.round(100 * r / q) + '%</b><span>correct overall</span></div><div><b class="num">' + miss + '</b><span>' + (miss ? '<a href="#missed">missed, to retry</a>' : 'missed, to retry') + '</span></div></div>' +
      '<div class="card" style="margin-bottom:24px"><h2 style="font-size:1.15rem">Percent correct by session' + (f ? ', ' + T[f].name : '') + '</h2>' + chart(list.slice(-20)) + (f ? '' : '<p class="small muted" style="margin:10px 0 0">Modules differ in difficulty. Choose one module above to see its own trend.</p>') + '</div>' +
      (f ? '' : '<h2>By module</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Module</th><th>Times</th><th>First</th><th>Best</th><th>Latest</th></tr></thead><tbody>' + types.map(function (t) { var l = all.filter(function (s) { return s.type === t; }); return '<tr><th>' + T[t].name + '</th><td class="num">' + l.length + '</td><td class="num">' + pct(l[0]) + '%</td><td class="num">' + Math.max.apply(null, l.map(pct)) + '%</td><td class="num">' + pct(l[l.length - 1]) + '%</td></tr>'; }).join('') + '</tbody></table></div>') +
      '<h2>History</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Date</th><th>Module</th><th>Correct</th><th>Time</th><th>Explanations</th></tr></thead><tbody>' + list.slice().reverse().map(function (s) { return '<tr><td>' + new Date(s.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '</td><td>' + esc(full(s)) + '</td><td class="num">' + s.right + ' of ' + s.total + ' (' + pct(s) + '%)</td><td class="num">' + clock(s.dur) + (s.timed ? ' <span class="muted small">timed</span>' : '') + '</td><td><a href="#review=' + s.id + '">Review answers</a></td></tr>'; }).join('') + '</tbody></table></div><p class="small muted">Results are saved in this browser only. To move them, use <a href="../account.html#connect">Connect a device</a>.</p></div>');
    $('#flt').onchange = function (e) { go('results' + (e.target.value ? '=' + e.target.value : '')); };
    var tip = $('.tip'), sv = $('.chart svg'), shown = list.slice(-20);
    function over(e) { var c = e.target.closest('[data-p]'); if (!c) { tip.hidden = true; return; } var s = shown[+c.dataset.p], k = sv.getBoundingClientRect().width / 860; tip.hidden = false; tip.textContent = full(s) + ': ' + pct(s) + '% on ' + GB.dateStr(s.at); tip.style.left = Math.min(Math.max(+c.getAttribute('cx') * k, 90), sv.getBoundingClientRect().width - 90) + 'px'; tip.style.top = c.getAttribute('cy') * k + 'px'; }
    sv.addEventListener('pointermove', over); sv.addEventListener('pointerdown', over); sv.addEventListener('pointerleave', function () { tip.hidden = true; });
  }
  function missed() {
    var p = S.me(), l = Object.keys(p.missed).map(function (k) { return p.missed[k]; }).filter(function (m) { return !m.fixed && item(m.ref); }).sort(function (a, b) { return b.at - a.at; });
    var by = {}; l.forEach(function (m) { by[m.ref.t] = (by[m.ref.t] || 0) + 1; });
    show('<div class="narrow portal"><p class="crumb"><a href="#">← All modules</a></p><div class="card"><h1 style="font-size:1.8rem">Missed questions</h1>' + (l.length ? '<p>Try the exact questions you missed. A question leaves this list once you answer it correctly.</p><div class="tablewrap" tabindex="0"><table><tbody>' + GB.order.filter(function (t) { return by[t]; }).map(function (t) { return '<tr><th>' + T[t].name + '</th><td class="num">' + by[t] + '</td></tr>'; }).join('') + '</tbody></table></div>' + (p.active ? '<div class="note warn"><p>Starting this will discard the unfinished ' + esc(label(p.active)) + ' module.</p></div>' : '') + '<button class="btn" id="go">Retry ' + (l.length > 10 ? 'the 10 most recent' : l.length === 1 ? 'this question' : 'these ' + l.length) + '</button>' : '<p>Nothing to retry right now.</p><a class="btn" href="#">Choose a module</a>') + '</div></div>');
    if (l.length) $('#go').onclick = function () { begin({ type: 'mix', label: 'Missed questions', refs: l.slice(0, 10).map(function (m) { return m.ref; }), mode: 'learn', timed: false, l: level() }); };
  }

  /* shared with plan.js */
  GB.eng = { show: show, go: go, item: item, begin: begin, radios: radios, label: label, pct: pct, clock: clock, uid: uid, seed: seed, level: level, lvName: lvName, saveNote: saveNote, finish: finish, remember: remember };

  /* ---------- wiring ---------- */
  function route() {
    clearInterval(tick); if (window.speechSynthesis) speechSynthesis.cancel(); var h = location.hash.slice(1).split('='), k = h[0], v = h[1];
    ({ setup: setup, run: run, review: review, results: results, missed: missed, newexam: newExam, exam: exam, plan: GB.plan.page, revenge: GB.plan.revenge, make: GB.tools.page, skills: GB.tools.skills, sheet: GB.tools.sheet, free: function () { if (GB.plan.locked(S.me())) return go('plan'); if (S.me().active && !confirm('Discard the unfinished module and start the free sample?')) return go(''); startFree(); } }[k] || portal)(v);
  }
  document.addEventListener('DOMContentLoaded', function () {
    app = $('#app'); if (!app) return;
    app.addEventListener('click', function (e) {
      if (!e.target.closest('[data-say]')) return; if (speechSynthesis.speaking) return speechSynthesis.cancel(); // a second press stops it
      function txt(x) { if (!x) return ''; var c = x.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('.blank'), function (b) { b.textContent = ' blank '; }); Array.prototype.forEach.call(c.querySelectorAll('svg'), function (b) { b.remove(); }); return c.textContent.replace(/\s+/g, ' ').trim(); }
      var a = S.me().active, it = a && item(a.refs[a.i]); if (!it) return;
      [txt($('.passage')), txt($('.prompt'))].concat(it.optFig ? [] : [$$('.stem .words span').map(function (w) { return w.textContent; }).join(', ') || txt($('.stem'))], it.optFig ? [] : $$('.q .opt').map(function (o, i) { return ABC[i] + '. ' + o.children[2].textContent; })).filter(Boolean).forEach(function (t) { var u = new SpeechSynthesisUtterance(t.replace(/[\[\]]/g, ', ').replace(/→/g, ' becomes ').replace(/(^|\s)\?(?=\s|$)/g, ' what number ').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ')); u.lang = 'en-US'; u.rate = .95; speechSynthesis.speak(u); });
    });
    app.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b); });
    app.addEventListener('change', function (e) {
      if (e.target.name !== 'ans') return; var v = +e.target.value; setA(function (z) { z.ans[z.i] = v; });
      var c = $('[data-a=check]'); if (c) c.disabled = false; var a = S.me().active; if (!a) return;
      var n = a.ans.filter(function (q) { return q !== null; }).length; $('.runbar .bar i').style.width = 100 * n / a.refs.length + '%'; $('.runbar .bar').setAttribute('aria-valuenow', n);
      var d = $$('.dots button')[a.i]; if (d && a.mode === 'test') d.classList.add('has');
    });
    document.addEventListener('keydown', function (e) {
      if (location.hash !== '#run' || e.ctrlKey || e.metaKey || e.altKey) return; var i = ABC.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && i >= 0) { var r = $$('input[name=ans]')[i]; if (r && !r.disabled) { r.checked = true; r.focus({ preventScroll: true }); r.dispatchEvent(new Event('change', { bubbles: true })); } }
      else if (e.key === 'Enter' && !/^(BUTTON|A)$/.test(e.target.tagName)) { var b = $('[data-a=check]:not(:disabled)') || $('.acts [data-a=next]') || $('.acts [data-a=submit]'); if (b) { e.preventDefault(); b.click(); } }
    });
    window.addEventListener('hashchange', route); route();
  });
})();
