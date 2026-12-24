/* GateBuddy – practice-engine.js
   The practice portal: home screen, questions, written explanations, timer, tests, saved results.
   (The schedule is in plan.js, the missed-question list and on-demand questions are in tools.js.)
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
  function saveNote() { return GB.saveFailed ? '<div class="note warn" role="alert"><p>This browser is not saving results. It may be a private window. You can keep practicing, but your results will be lost when you close the page.</p></div>' : ''; }
  function show(html, focus) { app.innerHTML = html; var t = $('h1', app); document.title = (t ? t.textContent + ' – ' : '') + 'GateBuddy'; GB.sizeLabel(); window.scrollTo(0, 0); var h = $(focus || 'h1', app); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  function isDay(id) { return /e\d+d\d+$/.test(id || ''); } // the id of a daily practice step
  function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

  /* ---------- starting a session ---------- */
  function remember(p, r, it) { // note that a question has been used, so that it is not asked again
    var m = p.seen[r.t] = p.seen[r.t] || {}; [it.sig, it.alt, it.alt2].forEach(function (x) { if (x) m[GB.sigKey(x)] = p.tick; });
    var ks = Object.keys(m); if (ks.length > 2000) ks.sort(function (a, b) { return m[a] - m[b]; }).slice(0, ks.length - 2000).forEach(function (k) { delete m[k]; });
  }
  function begin(o) { // {type,label,refs,mode,timed,examId,l} and, for a revenge test, {rev,lim}
    if (owed(S.me().active) >= 0) return go('run'); stash();
    var its = o.refs.map(item), keys = its.map(function (it) { return GB.sigKey(it.sig); }), now = Date.now();
    S.update(function (p) {
      p.tick++;
      o.refs.forEach(function (r, i) { // remember every question so that it is not used again
        remember(p, r, its[i]);
      });
      p.active = { id: uid(), type: o.type, label: o.label, refs: o.refs, h: keys, c: its.map(function (it) { return it.con; }), notes: [], sp: [], ans: o.refs.map(function () { return null; }), done: [], flag: [], i: 0, start: now, end: o.timed ? now + LIMIT : null, mode: o.mode, examId: o.examId || null, l: o.l === 11 ? 11 : 12 };
      if (o.gen) p.active.gen = o.gen;
      if (o.mode === 'rev') { p.active.rev = o.rev; p.active.lim = o.lim; p.active.took = []; p.active.qEnd = now + o.lim[0]; }
    });
    spoken = {}; go('run');
  }
  function startModule(type, full, mode, timed, hard, examId, l) {
    var p = S.me(), t = T[type]; l = l || level();
    begin({ type: type, refs: GB.pickSet(type, full ? t.full : t.quick, p.seen[type] || {}, seed(), hard, l), mode: mode, timed: timed, examId: examId, l: l });
  }

  /* ---------- the written explanation ----------
     With feedback after each question, a wrong answer has to be explained in writing (at least 15 words)
     before the next question opens. Practice tests and revenge tests never ask for it. */
  var NEED = 15, VARIED = 8;
  function words(t) { return String(t || '').split(/\s+/).filter(function (w) { return /[a-z0-9]/i.test(w); }); }
  function plain(t) { return words(t).join(' ').toLowerCase().replace(/[^a-z0-9 ]/g, ''); }
  function owed(a) { // the question that still needs an explanation, or -1
    if (!a || a.mode !== 'learn' || !a.notes) return -1;
    for (var i = 0; i < a.refs.length; i++) if (a.done[i] && !a.notes[i] && a.notes[i] !== '' && item(a.refs[i]).answer !== a.ans[i]) return i;
    return -1;
  }
  function noteProblem(t, a) { // '' when the text can be saved
    var w = words(t), n = w.length; if (n < NEED) return (NEED - n) + ' more word' + (NEED - n === 1 ? '' : 's') + ' to go.';
    var u = {}; w.forEach(function (x) { u[plain(x) || x] = 1; }); if (Object.keys(u).length < VARIED) return 'Use full sentences. Too many of these words are the same.';
    var me = plain(t), same = (a.notes || []).some(function (x, i) { return x && i !== a.i && plain(x) === me; }) || S.me().sessions.slice(-40).some(function (s) { return (s.notes || []).some(function (x) { return x && plain(x) === me; }); });
    return same ? 'You already used this exact answer for another question. Write about this one.' : '';
  }
  GB.noteHtml = function (t) { return '<div class="mine"><h3>What you wrote</h3><p>' + esc(t).replace(/\n+/g, '<br>') + '</p></div>'; };

  /* ---------- ending a session ---------- */
  var live = ''; // the session on screen since this page was opened, so that time away is not counted
  function spend(z) { if (live === z.id && z.t0 && !z.done[z.i] && z.sp) z.sp[z.i] = (z.sp[z.i] || 0) + Math.min(6e5, Math.max(0, Date.now() - z.t0)); z.t0 = 0; } // time on the open question
  function packed(a, kp, auto) { // the saved form of a session; kp = positions of the questions to keep
    function k(l) { return kp.map(function (i) { return l[i]; }); }
    var now = Date.now(), refs = k(a.refs), ans = k(a.ans), ok = refs.map(function (r, i) { return ans[i] !== null && item(r).answer === ans[i]; }); if (a.end && now > a.end) now = a.end;
    var s = { id: a.id, type: a.type, label: a.label, at: now, dur: now - a.start, timed: !!a.end, mode: a.mode, auto: !!auto, refs: refs, h: k(a.h), ans: ans, ok: ok, right: ok.filter(Boolean).length, total: refs.length, examId: a.examId || undefined, l: a.l, c: a.c ? k(a.c) : refs.map(function (r) { return item(r).con; }) };
    if (a.notes && k(a.notes).some(Boolean)) s.notes = k(a.notes).map(function (x) { return x || null; });
    if (a.mode === 'rev') { s.rev = a.rev; s.took = k(a.took); s.lim = k(a.lim); s.dur = s.took.reduce(function (x, y) { return x + y; }, 0); }
    else if (a.sp && a.sp.some(Boolean)) { s.took = k(a.sp).map(function (x) { return Math.round(x || 0); }); if (!a.end) s.dur = s.took.reduce(function (x, y) { return x + y; }, 0); }
    return s;
  }
  function keep(p, s) { p.sessions.push(s); p.active = null; s.refs.forEach(function (r, i) { var k = s.h[i]; if (!s.ok[i]) p.missed[k] = { ref: r, at: s.at, fixed: false }; else if (p.missed[k]) p.missed[k].fixed = true; }); }
  function posns(a, f) { return a.refs.map(function (_, i) { return i; }).filter(f); }
  /* Something else is starting: save the questions already answered instead of throwing them away.
     They stay in the results and in the missed questions, but do not count as a finished step or module. */
  function stash() {
    var a = S.me().active; if (!a) return; if (!a.refs.every(item)) return S.update(function (p) { p.active = null; });
    var kp = posns(a, function (i) { return a.mode === 'test' ? a.ans[i] !== null : a.done[i]; });
    S.update(function (p) {
      if (!kp.length) { p.active = null; return; } var s = packed(a, kp, false);
      if (!a.gen) { s.label = label(a) + ' (not finished)'; s.type = 'mix'; } if (a.mode === 'rev') { s.mode = 'learn'; delete s.rev; delete s.lim; } delete s.examId; keep(p, s);
    });
  }
  function stashNote(p) { return p.active ? '<div class="note"><p>You have an unfinished set: ' + esc(label(p.active)) + '. If you start this, the questions you already answered there are saved and that set ends.</p></div>' : ''; }
  function finish(auto) {
    clearInterval(tick); S.update(function (p) { if (p.active) spend(p.active); }); var a = S.me().active; if (!a) return go('');
    var kp = posns(a, function (i) { return a.mode !== 'learn' || a.done[i]; }); // with feedback after each question, only answered questions count
    if (!kp.length) { S.update(function (p) { p.active = null; }); return go(a.gen ? 'make' : ''); }
    var s = packed(a, kp, auto);
    S.update(function (p) { keep(p, s); if (a.examId && p.exam && p.exam.id === a.examId) { p.exam.sessions.push(s.id); p.exam.idx++; } });
    if (a.examId && !isDay(a.examId)) go('exam'); else go('review=' + s.id);
  }

  /* ---------- portal ---------- */
  function portal() {
    var p = S.me(), last = {}, best = {}; p.sessions.forEach(function (s) { last[s.type] = s; best[s.type] = Math.max(best[s.type] || 0, pct(s)); });
    var lk = GB.plan.locked(p), L = level(), open = GB.plan.status(p, 'all').filter(function (c) { return !c.beat; }).length, miss = GB.tools.missList(p), still = miss.filter(function (m) { return m.open; }).length, wait = owed(p.active) >= 0;
    function mod(t) { var s = last[t]; return '<a class="mod' + (lk ? ' off' : '') + '" href="#setup=' + t + '"><span><b>' + T[t].name + '</b><small>' + (s ? 'Last ' + pct(s) + '%, best ' + best[t] + '%' : T[t].full + ' questions, or a short set of ' + T[t].quick) + '</small></span><i>' + (lk ? 'Locked' : 'Start') + '</i></a>'; }
    var later = '<span class="muted">Opens when today’s scheduled step is done.</span>';
    show('<div class="wrap portal">' + saveNote() + '<div class="row" style="justify-content:space-between;margin-bottom:22px"><h1 style="font-size:2rem;margin:0">Practice</h1><fieldset class="lvl"><legend class="sr">Level</legend>' + [[11, 'Level 11', 'Grade 5'], [12, 'Level 12', 'Grade 6']].map(function (o) { return '<label><input type="radio" name="lv" value="' + o[0] + '"' + (L === o[0] ? ' checked' : '') + '><span>' + o[1] + ' <small>' + o[2] + '</small></span></label>'; }).join('') + '</fieldset></div>' +
      (p.active ? '<div class="note row' + (wait ? ' warn' : '') + '"><span style="flex:1"><b>' + esc(label(p.active)) + '</b> ' + (wait ? 'is waiting for your written explanation' : 'is in progress' + (p.active.end || p.active.qEnd ? ', and its timer is still running' : '')) + '.</span><a class="btn small" href="#run">Continue</a></div>' : '') +
      (p.exam && !p.active && !p.exam.plan ? '<div class="note row"><span style="flex:1">Your practice test is in progress: ' + p.exam.idx + ' of ' + p.exam.types.length + ' modules done.</span><a class="btn small" href="#exam">Continue the test</a></div>' : '') +
      GB.plan.card(p) +
      '<div class="duo"><div class="card"><h2>Practice on demand</h2><p>A new question every time you press the button. You see right away if you got it, and why. If you miss one, you explain it in your own words before the next question.</p><div class="acts">' + (lk ? later : '<a class="btn" href="#make">Start practicing</a>') + '</div></div>' +
      '<div class="card"><h2>Practice test</h2><p>All nine question types in test order, with new questions and a 10-minute timer for each one. Results and explanations come at the end.</p><div class="acts">' + (lk ? later : '<a class="btn" href="#newexam">Set up a test</a>') + '</div></div></div>' +
      '<div class="card row learncard"><div style="flex:1 1 320px"><h2>Video lessons</h2><p>New to a question type? Watch the lesson first. Each one teaches the question step by step, shows the traps, and gives you some to try.</p></div><a class="btn" href="#learn">Watch a lesson</a></div>' +
      '<div class="card" style="margin-bottom:20px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Questions you missed</h2>' + (miss.length ? '<a href="#missed">See all ' + miss.length + '</a>' : '') + '</div>' +
      (miss.length ? '<p class="muted" style="margin:6px 0 10px">' + (still ? still + ' still to fix' : 'All of them fixed') + (miss.length > still && still ? ', ' + (miss.length - still) + ' fixed' : '') + '.</p>' + miss.slice(0, 5).map(GB.tools.missRow).join('') : '<p class="muted" style="margin:8px 0 0">Every question you miss is saved here, with the right answer, the explanation, and what you wrote about it.</p>') + '</div>' +
      '<h2 style="margin-top:34px">Practice one question type</h2>' + (lk ? '<p class="muted">These open when today’s scheduled step is done.</p>' : '') +
      '<div class="bats">' + GB.batteries.slice(0, 3).map(function (b) { return '<div class="card bat"><h3>' + b + '</h3>' + GB.order.filter(function (t) { return T[t].bat === b; }).map(mod).join('') + '</div>'; }).join('') + '</div>' +
      '<div class="bats" style="margin-top:20px"><div class="card bat"><h3>Reading and math</h3>' + mod('rd') + mod('ma') + '</div><div class="card bat"><h3>Revenge test</h3><p>New questions on exactly the concepts you missed, with a separate clock on every question.</p>' + (lk && open ? '<p class="muted">' + open + ' concept' + (open === 1 ? '' : 's') + ' to beat. Opens when today’s step is done.</p>' : open ? '<p><b class="num">' + open + '</b> concept' + (open === 1 ? '' : 's') + ' to beat.</p><a class="btn" href="#revenge=all">Take revenge</a>' : '<p class="muted">' + (p.sessions.length ? 'No missed concepts right now.' : 'Nothing to beat yet.') + '</p>') + '</div>' +
      '<div class="card bat"><h3>Print a worksheet</h3><p>New questions on paper, with an answer key on its own page.</p><a class="btn alt" href="#sheet">Create a worksheet</a></div></div></div>');
    $$('[name=lv]').forEach(function (r) { r.onchange = function () { var v = +r.value; S.update(function (q) { q.level = v; }); portal(); var e = $('[name=lv][value="' + v + '"]'); if (e) e.focus({ preventScroll: true }); }; });
  }

  /* ---------- module setup ---------- */
  function radios(name, legend, list) { return '<fieldset><legend>' + legend + '</legend><div class="seg">' + list.map(function (o, i) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div></fieldset>'; }
  var TIMER = '<label class="sw"><span><b>Enable 10-minute timer</b><small class="muted">Counts down from 10:00 and submits the module when time runs out.</small></span><input type="checkbox" role="switch" id="timed"></label>';
  function setup(t) {
    var x = T[t], p = S.me(), L = level(), lv = lvName(L, t); if (!x) return go(''); if (GB.plan.locked(p)) return go('plan');
    show('<div class="narrow portal"><p class="crumb"><a href="#">← Practice</a></p><form class="card" id="set"><span class="badge">' + x.bat + '</span><h1 style="font-size:1.8rem;margin-top:12px">' + x.name + ' – ' + lv + '</h1><p>' + x.how + '</p><p class="note"><b>Strategy:</b> ' + x.tip + '</p>' + GB.lessonLink(t) + stashNote(p) +
      radios('mode', 'How do you want to practice?', [['learn', 'Practice', 'Right or wrong after each question, with the explanation. If you miss one, you write why before the next question.'], ['test', 'Test', 'No help until the end. Then you get your results and every explanation.']]) +
      radios('len', 'Length', [['q', 'Short set', x.quick + ' questions'], ['f', x.bat === 'Achievement' ? 'Longer set' : 'Full module', x.full + ' questions' + (x.bat === 'Achievement' ? '' : ', the same number as the real ' + lv + ' subtest')]]) +
      '<div id="tmr" hidden>' + TIMER + '</div>' +
      (t === 'rd' ? '' : '<label class="sw"><span><b>Challenge mode</b><small class="muted">Skips the easier questions wherever possible.</small></span><input type="checkbox" role="switch" id="hard"></label>') + '<div class="acts"><button class="btn">Start</button></div></form></div>');
    function test() { return $('[name=mode]:checked').value === 'test'; }
    $$('[name=mode]').forEach(function (m) { m.onchange = function () { $('#tmr').hidden = !test(); $('#timed').checked = test(); }; });
    $('#set').onsubmit = function (e) { e.preventDefault(); var b = $('#set .btn'); b.disabled = true; b.textContent = 'Writing questions…'; var o = [t, $('[name=len]:checked').value === 'f', test() ? 'test' : 'learn', test() && $('#timed').checked, !!($('#hard') && $('#hard').checked)]; setTimeout(function () { startModule.apply(null, o); }, 30); };
  }

  /* ---------- running ---------- */
  function run() {
    var a = S.me().active; if (!a) return go('');
    clearInterval(tick);
    if (a.end && Date.now() >= a.end) return finish(true);
    if (!a.refs.every(item)) { S.update(function (p) { p.active = null; }); return go(''); }
    if (a.mode === 'rev') return runRev(a);
    var due = owed(a); if (due >= 0 && a.i !== due) { setA(function (z) { z.i = due; }); a = S.me().active; }
    var n = a.refs.length, i = a.i, ref = a.refs[i], it = item(ref), x = T[ref.t], rev = !!a.done[i], G = a.gen, D = isDay(a.examId), learn = a.mode === 'learn', wait = due === i, ans = learn ? a.done.filter(Boolean).length : a.ans.filter(function (v) { return v !== null; }).length, good = a.refs.filter(function (r, j) { return a.done[j] && item(r).answer === a.ans[j]; }).length;
    var ach = x.bat === 'Achievement', name = x.name, lv = lvName(ref.l, ref.t), gr = ref.l === 11 ? 'Grade 5' : 'Grade 6', off = wait ? ' disabled' : '', last = i === n - 1, note = a.notes && a.notes[i];
    live = a.id; if (!rev) setA(function (z) { z.t0 = Date.now(); });
    var acts = '<div class="acts">' + (learn ? (rev ? (G && last ? '<button class="btn" data-a="next"' + off + '>' + (wait ? 'Save and get the next question' : 'Next question') + '</button><button class="btn alt" data-a="like"' + off + '>One more like this</button><button class="link" data-a="submit"' + off + '>Finish and save</button>' : '<button class="btn" data-a="next"' + off + '>' + (wait ? 'Save and go on' : last ? 'Finish' : 'Next question') + '</button>') : '<button class="btn" data-a="check"' + (a.ans[i] === null ? ' disabled' : '') + '>Check Answer</button>') :
        '<button class="btn alt" data-a="prev"' + (i ? '' : ' disabled') + '>Back</button>' + (last ? '<button class="btn" data-a="submit">Submit module</button>' : '<button class="btn" data-a="next">Next</button>')) +
      (learn ? '' : '<button class="btn alt push" data-a="flag" aria-pressed="' + !!a.flag[i] + '">' + (a.flag[i] ? '⚑ Flagged' : '⚐ Flag for review') + '</button>') + '</div>';
    var write = wait ? '<section class="why" aria-labelledby="whyh"><h2 id="whyh">Now explain it yourself</h2><label for="note">Why did you get it wrong, and how do you know that ' + ABC[it.answer] + ' is correct?</label><textarea id="note" rows="4" maxlength="2000" aria-describedby="wc" placeholder="I picked ' + (a.ans[i] === null ? 'nothing' : ABC[a.ans[i]]) + ' because… The correct answer is ' + ABC[it.answer] + ' because…">' + esc(a.draft || '') + '</textarea><p id="wc" class="wc"></p></section>' : note ? GB.noteHtml(note) + '<button class="link" data-a="edit">Change what you wrote</button>' : '';
    show('<div class="runbar"><div class="wrap"><div class="line"><strong>' + (a.label ? esc(a.label) : name + ' – ' + lv) + '</strong>' + (a.end ? '<span class="timer" id="clock" role="timer" aria-label="Time left"></span>' : '<span class="muted small">' + (learn ? good + ' of ' + ans + ' correct' : 'Untimed') + '</span>') + '<button class="link" data-a="quit">Exit</button></div><div class="bar" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + ans + '"><i style="width:' + 100 * ans / n + '%"></i></div></div></div><p class="sr" id="say" aria-live="assertive"></p>' +
      '<div class="wrap">' + saveNote() + '<article class="card q"><p class="meta">Question ' + (i + 1) + (G ? '' : ' of ' + n) + '</p><h1 class="qh">' + name + '</h1><p class="meta">' + gr + ' · ' + (ach ? '' : lv + ' · ') + GB.DIFF[it.d] + '</p><span class="badge">' + (x.bat === 'Nonverbal' ? 'Non-Verbal' : x.bat) + '</span><hr>' +
      '<div class="qtools">' + (window.speechSynthesis ? '<button class="link" type="button" data-say>Read aloud</button>' : '') + '<button class="link" type="button" data-size>Text size</button></div>' + (it.pre || '') + '<p class="prompt">' + it.prompt + '</p><div class="stem">' + it.stem + '</div><p class="choose">Choose the best answer:</p>' + GB.optionsHtml(it, 'ans', a.ans[i], rev) +
      (wait || note ? '' : acts) + '<div id="fb" aria-live="polite">' + (rev ? GB.feedbackHtml(it, a.ans[i]) : '') + '</div>' + write + (wait || note ? acts : '') +
      '<p class="checked">' + (ref.k === undefined ? 'A new question, written for you just now. Its answer' + (it.optFig ? ' and diagrams were' : ' was') + ' checked before it was shown.' : 'From the GateBuddy question bank.') + ' Keyboard: A–' + ABC[it.opts.length - 1] + ' to choose, Enter to continue.</p></article>' +
      '<nav class="dots" aria-label="Questions">' + a.refs.map(function (_, j) { var c = a.done[j] ? (item(a.refs[j]).answer === a.ans[j] ? 'right' : 'wrong') : a.ans[j] !== null ? 'has' : ''; return '<button data-a="jump" data-i="' + j + '" class="' + c + (a.flag[j] ? ' flag' : '') + '"' + (j === i ? ' aria-current="true"' : off) + ' aria-label="Question ' + (j + 1) + (c === 'right' ? ', correct' : c === 'wrong' ? ', incorrect' : c ? ', answered' : ', not answered') + (a.flag[j] ? ', flagged' : '') + '">' + (j + 1) + '</button>'; }).join('') + '</nav>' +
      (!learn ? '<p style="text-align:center;margin-top:16px"><button class="link" data-a="submit">Submit module now</button></p>' : !G && !D && ans && ans < n && !wait ? '<p style="text-align:center;margin-top:16px"><button class="link" data-a="submit">Finish now and save the ' + ans + ' answered</button></p>' : '') + '</div>', '.qh');
    if (wait) counted();
    if (a.end) { showTime(a.end); tick = setInterval(function () { showTime(a.end); }, 250); }
  }
  var typing = 0;
  function counted() { // live word count under the text box; the buttons open when the explanation is long enough
    var a = S.me().active, b = $('#note'), n, bad; if (!a || !b) return false; n = words(b.value).length; bad = noteProblem(b.value, a);
    $('#wc').innerHTML = '<b class="num">' + n + ' of ' + NEED + ' words</b> ' + (bad ? n ? esc(bad) : 'Write at least ' + NEED + ' words to open the next question.' : '✓ Ready. You can go on.'); $('#wc').className = 'wc' + (bad ? '' : ' ok');
    var was = $('.q .acts [data-a=next]').disabled; $$('.q .acts button').forEach(function (x) { x.disabled = !!bad; }); if (was && !bad) $('#say').textContent = 'Your explanation is long enough. You can go on.';
    return !bad;
  }
  function drafted() { clearTimeout(typing); var b = $('#note'); if (b) setA(function (z) { if (z.mode === 'learn') z.draft = b.value; }); }
  function noted() { // save the explanation; false when it is not good enough yet
    var a = S.me().active, b = $('#note'); if (owed(a) < 0) return true; if (!b || !counted()) return false;
    clearTimeout(typing); setA(function (z) { z.notes[z.i] = b.value.trim(); z.draft = ''; }); return true;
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
      '<p class="checked">' + (ref.k === undefined ? 'A new question on a concept you missed. Its answer was checked before it was shown.' : 'New question from the GateBuddy question bank, on a concept you missed.') + ' Keyboard: A–' + ABC[it.opts.length - 1] + ' to choose, Enter to continue.</p></article>' +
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
    if (!a) return go(''); drafted();
    if (k === 'quit') { clearInterval(tick); if (a.end && !confirm('Leave this module? Your answers are saved, but the timer keeps running.')) return run(); return go(''); }
    if (!noted()) return; // nothing else works until the explanation is written
    setA(spend); a = S.me().active; var y = window.scrollY;
    if (k === 'check') { if (a.ans[a.i] === null || a.done[a.i]) return; setA(function (z) { z.done[z.i] = true; z.draft = ''; }); run(); window.scrollTo(0, y); var h = $('#fb h2'); h.tabIndex = -1; if ($('#note')) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'center' }); } else { $('#fb').scrollIntoView({ block: 'nearest' }); $('[data-a=next]').focus({ preventScroll: true }); } }
    else if (k === 'edit') { setA(function (z) { z.draft = z.notes[z.i]; z.notes[z.i] = null; }); run(); $('#note').focus(); $('#note').scrollIntoView({ block: 'center' }); }
    else if (k === 'like' && a.gen) GB.tools.more(true);
    else if (k === 'next') {
      if (a.i < a.refs.length - 1) { setA(function (z) { z.i++; }); return run(); }
      if (a.gen) return a.done[a.i] ? GB.tools.more(false) : null; if (a.mode === 'learn') submit(a);
    }
    else if (k === 'prev') { setA(function (z) { z.i = Math.max(0, z.i - 1); }); run(); }
    else if (k === 'jump') { setA(function (z) { z.i = +b.dataset.i; }); run(); }
    else if (k === 'flag') { setA(function (z) { z.flag[z.i] = !z.flag[z.i]; }); run(); window.scrollTo(0, y); $('[data-a=flag]').focus({ preventScroll: true }); }
    else if (k === 'submit') submit(a);
  }
  function submit(a) {
    if (!a) return; if (a.gen) return finish(false);
    if (a.mode === 'learn') { // go back to a question that was skipped, unless the student wants to stop here
      var gap = -1; a.refs.forEach(function (_, i) { if (!a.done[i] && gap < 0) gap = i; });
      if (gap < 0 || (!isDay(a.examId) && confirm('Some questions are not answered yet. Finish now and save the ones you answered?'))) return finish(false);
      setA(function (z) { z.i = gap; }); return run();
    }
    var left = a.ans.filter(function (v) { return v === null; }).length, x = S.me().exam;
    if (x && x.plan && x.id === a.examId && left > a.refs.length / 2) { alert('This test counts toward the schedule. Answer at least ' + Math.ceil(a.refs.length / 2) + ' of the ' + a.refs.length + ' questions, or keep working until the clock runs out.'); return; }
    if (left && !confirm(left + (left === 1 ? ' question has' : ' questions have') + ' no answer. Submit anyway?')) return; finish(false);
  }

  /* ---------- questions with explanations, used by every results screen ---------- */
  function secs(ms) { return ms >= 60000 ? clock(ms) : Math.max(1, Math.round(ms / 1000)) + ' s'; }
  function shown(s, i) { var it = item(s.refs[i]); return it && !(s.h && s.h[i] && GB.sigKey(it.sig) !== s.h[i]) ? it : null; } // null: made by an earlier version and no longer the same
  function picked(s, i, it) { return s.ok[i] ? 'Correct' : s.ans[i] === null ? (s.mode === 'rev' ? 'Time ran out' : 'No answer') + ', correct was ' + ABC[it.answer] : 'You chose ' + ABC[s.ans[i]] + ', correct was ' + ABC[it.answer]; }
  /* list = [[session, position], …] */
  function reviewList(list, names) {
    return list.map(function (q, n) {
      var s = q[0], i = q[1], x = T[s.refs[i].t], it = shown(s, i), no = names ? n + 1 : i + 1; if (!it) return '<details class="rev" data-ok="' + s.ok[i] + '"><summary>' + no + '. ' + x.name + '</summary><div class="in">This question came from an earlier version of GateBuddy and can no longer be shown. Its score is still counted.</div></details>';
      return '<details class="rev" data-ok="' + s.ok[i] + '" data-n="' + n + '"><summary><span class="mark ' + (s.ok[i] ? 'ok">✓' : 'no">✕') + '</span><span>' + (names ? no + '. ' + x.name : 'Question ' + no + (s.type === 'mix' ? ': ' + x.name : '')) + ' <span class="muted small" style="font-weight:400">' + (GB.concepts[it.con] ? esc(GB.concepts[it.con].name) + ' · ' : '') + GB.DIFF[it.d] + ' · ' + picked(s, i, it) + (s.took && s.took[i] ? ' · ' + secs(s.took[i]) : '') + '</span></span></summary><div class="in"></div></details>';
    }).join('');
  }
  function wireReview(list) {
    $$('.rev[data-n]').forEach(function (d) {
      d.addEventListener('toggle', function () { var b = $('.in', d); if (d.open && !b.innerHTML) { var q = list[+d.dataset.n], s = q[0], i = q[1], it = item(s.refs[i]); b.innerHTML = (it.pre || '') + '<p class="prompt">' + it.prompt + '</p><div class="stem">' + it.stem + '</div>' + GB.optionsHtml(it, 'r' + d.dataset.n, s.ans[i], true) + GB.feedbackHtml(it, s.ans[i]) + (s.notes && s.notes[i] ? GB.noteHtml(s.notes[i]) : '') + (GB.concepts[it.con] && !GB.plan.locked(S.me()) ? '<p style="margin:16px 0 0"><a class="btn alt small" href="#make=' + it.con + '">Practice more like this</a></p>' : ''); } });
    });
  }
  function all(ss) { var l = []; ss.forEach(function (s) { s.refs.forEach(function (_, i) { l.push([s, i]); }); }); return l; }
  function bad(l) { return l.filter(function (q) { return !q[0].ok[q[1]]; }); }
  /* Right and wrong for each skill, weakest first */
  function skillTable(ss) {
    var m = {}; all(ss).forEach(function (q) { var s = q[0], i = q[1], c = s.c ? s.c[i] : (item(s.refs[i]) || {}).con; if (!GB.concepts[c]) return; var z = m[c] = m[c] || { c: c, n: 0, ok: 0 }; z.n++; if (s.ok[i]) z.ok++; });
    var l = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.ok / a.n - b.ok / b.n || b.n - a.n; }), lk = GB.plan.locked(S.me()); if (l.length < 2) return '';
    return '<h2>Skills in this ' + (ss.length > 1 ? 'test' : 'set') + '</h2><div class="tablewrap" tabindex="0"><table class="skills"><thead><tr><th>Skill</th><th>Correct</th><th>Result</th><th>Practice</th></tr></thead><tbody>' + l.map(function (z) { var v = z.ok / z.n, st = v === 1 ? ['done', 'All correct'] : v >= .75 ? ['done', 'Strong'] : v >= .5 ? ['soon', 'Getting there'] : ['late', 'Needs work']; return '<tr><th>' + esc(GB.concepts[z.c].name) + ' <span class="muted small" style="font-weight:400">' + T[z.c.slice(0, 2)].name + '</span></th><td class="num">' + z.ok + ' of ' + z.n + '</td><td><span class="state ' + st[0] + '">' + st[1] + '</span></td><td>' + (lk ? '<span class="muted">Later</span>' : '<a href="#make=' + z.c + '" aria-label="Practice ' + esc(GB.concepts[z.c].name) + '">Practice</a>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  /* What the clock shows: blanks, quick misses, and the slowest questions */
  function pace(ss) {
    var l = all(ss), blank = 0, quick = 0, slow = [], timed = false; l.forEach(function (q) {
      var s = q[0], i = q[1], t = s.took && s.took[i], P = GB.plan.PACE[s.refs[i].t] * 1000; if (s.ans[i] === null) blank++; if (!t) return; timed = true;
      if (!s.ok[i] && s.ans[i] !== null && t < P / 3) quick++; if (t > P * 1.5) slow.push([t, q]);
    });
    slow.sort(function (a, b) { return b[0] - a[0]; }); var out = [];
    if (blank) out.push('<b>' + blank + ' question' + (blank === 1 ? ' was' : 's were') + ' left blank.</b> The CogAT® has no penalty for guessing, so always choose something before time runs out.');
    if (quick) out.push('<b>' + quick + ' wrong answer' + (quick === 1 ? ' was' : 's were') + ' chosen very quickly.</b> Check the rule against every part of the question before you choose.');
    if (slow.length) out.push('<b>' + slow.length + ' question' + (slow.length === 1 ? '' : 's') + ' took much longer than the usual pace.</b> The longest was ' + secs(slow[0][0]) + ' in ' + T[slow[0][1][0].refs[slow[0][1][1]].t].name + '. If you are stuck, choose your best answer, flag it, and come back.');
    if (!out.length && timed) out.push('Your pace was steady, and you answered every question.');
    return out.length ? '<h2>Time and pace</h2><ul class="tick">' + out.map(function (o) { return '<li>' + o + '</li>'; }).join('') + '</ul>' : '';
  }

  /* ---------- results of one module ---------- */
  function review(id) {
    var p = S.me(), s = p.sessions.filter(function (z) { return z.id === id; })[0]; if (!s) return go('results');
    var wrong = s.total - s.right, prev = p.sessions.filter(function (z) { return z.type === s.type && s.type !== 'mix' && z.at < s.at && (z.l || 12) === (s.l || 12); }).pop(), pl = GB.plan.of(p, s), day = isDay(s.examId), list = all([s]);
    show('<div class="wrap portal" style="max-width:980px">' + saveNote() + '<p class="crumb"><a href="#">← Practice</a></p><h1 style="font-size:1.9rem">' + esc(full(s)) + ' results</h1>' + (s.auto ? '<div class="note"><p>Time ran out, so the module was submitted automatically. Questions without an answer are counted as missed.</p></div>' : '') +
      '<div class="score"><div><b class="num">' + s.right + ' of ' + s.total + '</b><span>correct</span></div><div><b class="num">' + pct(s) + '%</b><span>' + (s.mode === 'rev' ? 'of the new questions' : prev ? 'last time ' + pct(prev) + '%' : s.type === 'mix' ? 'of this set' : 'first score in this module') + '</span></div><div><b class="num">' + clock(s.dur) + '</b><span>' + (s.mode === 'rev' ? 'on the question clocks' : s.timed ? 'of 10:00 used' : 'answering, untimed') + '</span></div><div><b class="num">' + clock(s.dur / s.total) + '</b><span>average per question</span></div></div>' +
      (s.mode === 'rev' ? GB.plan.after(p, s) : '') +
      '<div class="row" style="margin-bottom:26px">' + (pl ? '<a class="btn" href="#plan">Back to the schedule</a>' : s.mode === 'rev' ? '' : (wrong ? '<a class="btn" href="#revenge=' + s.id + '">Revenge test on what you missed</a>' : '') + (s.type === 'mix' ? '<a class="btn alt" href="#make">Practice on demand</a>' : '<a class="btn alt" href="#setup=' + s.type + '">New set of questions</a>')) + (s.examId && !day ? '<a class="btn alt" href="#exam=' + esc(s.examId) + '">Whole test results</a>' : '') + '<a class="btn alt" href="#missed">Missed questions</a></div>' +
      '<div class="row" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0">Every question explained</h2><label class="row small" style="gap:8px;min-height:44px"><input type="checkbox" id="only" style="width:20px;height:20px"' + (wrong ? '' : ' disabled') + '> Show missed only (' + wrong + ')</label></div><div id="list">' + reviewList(list) + '</div>' + (s.mode === 'test' ? pace([s]) : '') + (s.mode === 'rev' ? '' : skillTable([s])) + '<p class="small muted">This score shows progress in GateBuddy practice. It is not a CogAT® score and cannot predict one.</p></div>');
    wireReview(list); $('#only').onchange = function (e) { $$('.rev').forEach(function (d) { d.hidden = e.target.checked && d.dataset.ok === 'true'; }); };
    var f = $('.rev[data-ok=false][data-n]'); if (f) f.open = true;
  }

  /* ---------- full practice test ---------- */
  function newExam() {
    var p = S.me(), L = level(); if (GB.plan.locked(p)) return go('plan');
    show('<div class="narrow portal"><p class="crumb"><a href="#">← Practice</a></p><form class="card" id="set"><h1 style="font-size:1.8rem">Practice test – Level ' + L + '</h1><p>The nine question types come in test order: Verbal, Quantitative, then Nonverbal. Every question is new. There is no help during the test. At the end you get your results in detail and an explanation for every question.</p><p>You choose when to start each module, so you can take a break or spread the test over several days.</p>' + stashNote(p) +
      (p.exam ? '<div class="note warn"><p>Starting a new test ends the unfinished one. The modules you finished stay in My results.</p></div>' : '') +
      radios('len', 'Length', [['f', 'Full length', '176 questions, like Level ' + L], ['q', 'Short', '86 questions']]) + TIMER + '<label class="sw"><span><b>Add reading and mathematics</b><small class="muted">Two more modules at the end.</small></span><input type="checkbox" role="switch" id="ach" checked></label><div class="acts"><button class="btn">Create test</button></div></form></div>');
    $('#timed').checked = true;
    $('#set').onsubmit = function (e) {
      e.preventDefault(); var full = $('[name=len]:checked').value === 'f', timed = $('#timed').checked, types = GB.order.slice(0, $('#ach').checked ? 11 : 9); stash();
      S.update(function (q) { q.exam = { id: uid(), at: Date.now(), types: types, idx: 0, full: full, timed: timed, sessions: [], l: L }; }); go('exam');
    };
  }
  function tot(l) { return { right: l.reduce(function (a, s) { return a + s.right; }, 0), total: l.reduce(function (a, s) { return a + s.total; }, 0) }; }
  function part(b) { return b === 'Achievement' ? 'Reading and math' : b; }
  function ofBat(ss, b) { return ss.filter(function (s) { return T[s.type] && T[s.type].bat === b; }); }
  /* Results of a whole practice test */
  function summary(id) {
    var p = S.me(), ss = p.sessions.filter(function (s) { return s.examId === id; }); if (!ss.length || isDay(id)) return go('results');
    var pl = GB.plan.of(p, ss[0]), A = tot(ss), list = bad(all(ss)), ids = [], per = {}; ss.sort(function (a, b) { return GB.order.indexOf(a.type) - GB.order.indexOf(b.type); });
    var want = pl ? (p.plan.ach ? 11 : 9) : 0, bats = GB.batteries.map(function (b) { return [b, ofBat(ss, b)]; }).filter(function (b) { return b[1].length; }), rank = bats.slice().sort(function (a, b) { return pct(tot(b[1])) - pct(tot(a[1])); }), mods = ss.slice().sort(function (a, b) { return pct(a) - pct(b); });
    p.sessions.forEach(function (s) { if (!s.examId || isDay(s.examId) || (s.l || 12) !== (ss[0].l || 12)) return; if (!per[s.examId]) { per[s.examId] = []; ids.push(s.examId); } per[s.examId].push(s); }); ids = ids.slice(-5);
    show('<div class="wrap portal" style="max-width:980px"><p class="crumb"><a href="#">← Practice</a></p><h1 style="font-size:1.9rem">Practice test results</h1>' + (want && ss.length < want ? '<p class="note">' + ss.length + ' of ' + want + ' modules are done so far. The rest of this test is on your schedule.</p>' : '') +
      '<div class="score"><div><b class="num">' + pct(A) + '%</b><span>overall, ' + A.right + ' of ' + A.total + '</span></div>' + bats.map(function (b) { var t = tot(b[1]); return '<div><b class="num">' + pct(t) + '%</b><span>' + part(b[0]) + ', ' + t.right + ' of ' + t.total + '</span></div>'; }).join('') + '</div>' +
      '<div class="card" style="margin-bottom:26px"><h2 style="font-size:1.2rem">What this test shows</h2><ul class="tick" style="margin:0">' +
        (rank.length > 1 && pct(tot(rank[0][1])) !== pct(tot(rank[rank.length - 1][1])) ? '<li>Your strongest part was <b>' + part(rank[0][0]) + '</b> (' + pct(tot(rank[0][1])) + '%). ' + part(rank[rank.length - 1][0]) + ' was the lowest (' + pct(tot(rank[rank.length - 1][1])) + '%).</li>' : '') +
        (pct(mods[0]) < 100 ? '<li>The module to work on first is <b>' + T[mods[0].type].name + '</b>, with ' + mods[0].right + ' of ' + mods[0].total + ' correct.</li>' : '<li>You got every question right.</li>') +
        (list.length ? '<li>You missed ' + list.length + ' question' + (list.length === 1 ? '' : 's') + '. Each one is explained below and saved in <a href="#missed">Missed questions</a>.</li>' : '') + '</ul></div>' +
      '<div class="row" style="margin-bottom:26px">' + (pl ? '<a class="btn" href="#plan">Back to the schedule</a>' : list.length ? '<a class="btn" href="#revenge=' + esc(id) + '">Revenge test on what you missed</a>' : '') + '<a class="btn alt" href="#">Practice</a></div>' +
      '<h2>By module</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Module</th><th>Correct</th><th>Blank</th><th>Time</th><th>Per question</th><th>Answers</th></tr></thead><tbody>' + ss.map(function (s) { return '<tr><th>' + T[s.type].name + '</th><td class="num">' + s.right + ' of ' + s.total + ' (' + pct(s) + '%)</td><td class="num">' + s.ans.filter(function (v) { return v === null; }).length + '</td><td class="num">' + clock(s.dur) + (s.auto ? ' <span class="muted small">time ran out</span>' : '') + '</td><td class="num">' + clock(s.dur / s.total) + '</td><td><a href="#review=' + s.id + '">See all ' + s.total + '</a></td></tr>'; }).join('') + '</tbody></table></div>' +
      pace(ss) + skillTable(ss) +
      (ids.length > 1 ? '<h2>Compared with your other Level ' + (ss[0].l === 11 ? 11 : 12) + ' tests</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Part</th>' + ids.map(function (k) { return '<th>' + GB.dateStr(per[k][0].at) + (k === id ? '<br><span class="muted small">this test</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' + GB.batteries.map(function (b) { return '<tr><th>' + part(b) + '</th>' + ids.map(function (k) { var l = ofBat(per[k], b); return '<td class="num">' + (l.length ? pct(tot(l)) + '%' : '–') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '') +
      '<h2>Every question you missed</h2>' + (list.length ? '<p>Open a question to see your answer, the correct answer, and why.</p><div id="list">' + reviewList(list, true) + '</div>' : '<p>None. Every answer was correct.</p>') + '<p class="small muted">These are practice percentages, not CogAT® scores. A real score compares a student with others of the same age.</p></div>');
    wireReview(list); var f = $('.rev[data-n]'); if (f) f.open = true;
  }
  function exam(id) {
    if (id) return summary(id); var p = S.me(), x = p.exam;
    if (x && p.active && p.active.examId === x.id) return go('run');
    if (x && x.idx >= x.types.length) { S.update(function (q) { q.exam = null; }); return go('exam=' + x.id); }
    if (!x) return go('');
    var t = x.types[x.idx], y = T[t], lastS = x.sessions.length ? p.sessions.filter(function (s) { return s.id === x.sessions[x.sessions.length - 1]; })[0] : null;
    show('<div class="narrow portal"><div class="card"><p class="muted">' + (x.plan ? 'Practice exam ' + x.round + ', ' + x.part + ': module ' : 'Practice test, module ') + (x.idx + 1) + ' of ' + x.types.length + '</p><div class="bar" style="margin-bottom:20px"><i style="width:' + 100 * x.idx / x.types.length + '%"></i></div>' + (lastS ? '<p class="note">' + label(lastS) + ' is saved. You will see your results and explanations at the end of ' + (x.plan ? 'this part' : 'the test') + '.</p>' : '') + '<span class="badge">' + y.bat + '</span><h1 style="font-size:1.8rem;margin-top:12px">' + y.name + ' – ' + lvName(x.l, t) + '</h1><p>' + y.how + '</p><p><b>' + (x.full ? y.full : y.quick) + ' questions, ' + (x.timed ? '10 minutes' : 'untimed') + '.</b>' + (x.timed ? ' The clock starts when you press Start.' : '') + '</p><div class="acts"><button class="btn" id="go">Start</button><a class="btn alt" href="#">Take a break</a>' + (x.plan ? '' : '<button class="link push" id="stop">End the test here</button>') + '</div></div></div>');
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
    if (!all.length) return show('<div class="narrow portal"><p class="crumb"><a href="#">← Practice</a></p><div class="card"><h1 style="font-size:1.8rem">My results</h1><p>No results yet. Everything you finish is saved here with its score, date, and explanations.</p><a class="btn" href="#">Start practicing</a></div></div>');
    var types = GB.order.filter(function (t) { return all.some(function (s) { return s.type === t; }); }), f = types.indexOf(filter) >= 0 ? filter : '', list = f ? all.filter(function (s) { return s.type === f; }) : all;
    var q = list.reduce(function (a, s) { return a + s.total; }, 0), r = list.reduce(function (a, s) { return a + s.right; }, 0), miss = GB.tools.missList(p).filter(function (m) { return m.open && (!f || m.t === f); }).length;
    show('<div class="wrap portal" style="max-width:980px">' + saveNote() + '<p class="crumb"><a href="#">← Practice</a></p><div class="row" style="justify-content:space-between;margin-bottom:18px"><h1 style="font-size:1.9rem;margin:0">' + 'My results' + '</h1><label class="row small" style="gap:8px">Module <select id="flt" style="width:auto"><option value="">All modules</option>' + types.map(function (t) { return '<option value="' + t + '"' + (t === f ? ' selected' : '') + '>' + T[t].name + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="score"><div><b class="num">' + list.length + '</b><span>sets finished</span></div><div><b class="num">' + q + '</b><span>questions answered</span></div><div><b class="num">' + Math.round(100 * r / q) + '%</b><span>correct overall</span></div><div><b class="num">' + miss + '</b><span>' + (miss ? '<a href="#missed' + (f ? '=' + f : '') + '">missed, still to fix</a>' : 'missed, still to fix') + '</span></div></div>' +
      '<div class="card" style="margin-bottom:24px"><h2 style="font-size:1.15rem">Percent correct by session' + (f ? ', ' + T[f].name : '') + '</h2>' + chart(list.slice(-20)) + (f ? '' : '<p class="small muted" style="margin:10px 0 0">Modules differ in difficulty. Choose one module above to see its own trend.</p>') + '</div>' +
      (f ? '' : '<h2>By module</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Module</th><th>Times</th><th>First</th><th>Best</th><th>Latest</th></tr></thead><tbody>' + types.map(function (t) { var l = all.filter(function (s) { return s.type === t; }); return '<tr><th>' + T[t].name + '</th><td class="num">' + l.length + '</td><td class="num">' + pct(l[0]) + '%</td><td class="num">' + Math.max.apply(null, l.map(pct)) + '%</td><td class="num">' + pct(l[l.length - 1]) + '%</td></tr>'; }).join('') + '</tbody></table></div>') +
      '<h2>History</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>Date</th><th>Module</th><th>Correct</th><th>Time</th><th>Explanations</th></tr></thead><tbody>' + list.slice().reverse().map(function (s) { return '<tr><td>' + new Date(s.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '</td><td>' + esc(full(s)) + '</td><td class="num">' + s.right + ' of ' + s.total + ' (' + pct(s) + '%)</td><td class="num">' + clock(s.dur) + (s.timed ? ' <span class="muted small">timed</span>' : '') + '</td><td><a href="#review=' + s.id + '">Review answers</a></td></tr>'; }).join('') + '</tbody></table></div><p class="small muted">Results are saved in this browser only. <a href="#backup">Back them up or move them to another device</a>.</p></div>');
    $('#flt').onchange = function (e) { go('results' + (e.target.value ? '=' + e.target.value : '')); };
    var tip = $('.tip'), sv = $('.chart svg'), shown = list.slice(-20);
    function over(e) { var c = e.target.closest('[data-p]'); if (!c) { tip.hidden = true; return; } var s = shown[+c.dataset.p], k = sv.getBoundingClientRect().width / 860; tip.hidden = false; tip.textContent = full(s) + ': ' + pct(s) + '% on ' + GB.dateStr(s.at); tip.style.left = Math.min(Math.max(+c.getAttribute('cx') * k, 90), sv.getBoundingClientRect().width - 90) + 'px'; tip.style.top = c.getAttribute('cy') * k + 'px'; }
    sv.addEventListener('pointermove', over); sv.addEventListener('pointerdown', over); sv.addEventListener('pointerleave', function () { tip.hidden = true; });
  }
  /* shared with plan.js */
  GB.eng = { show: show, go: go, item: item, begin: begin, radios: radios, label: label, pct: pct, clock: clock, uid: uid, seed: seed, level: level, lvName: lvName, saveNote: saveNote, finish: finish, remember: remember, part: part, secs: secs, shown: shown, picked: picked, stash: stash, stashNote: stashNote, owed: owed, isDay: isDay, words: words, right: function (a, i) { return item(a.refs[i]).answer === a.ans[i]; } };

  /* ---------- wiring ---------- */
  function route() {
    clearInterval(tick); drafted(); S.update(function (p) { if (p.active) spend(p.active); }); if (window.speechSynthesis) speechSynthesis.cancel(); var h = location.hash.slice(1).split('='), k = h[0], v = h[1];
    if (/^(setup|newexam|make|revenge)$/.test(k) && owed(S.me().active) >= 0) return go('run'); // the explanation comes first
    if (GB.navMark) GB.navMark(k); ({ setup: setup, run: run, review: review, results: results, missed: GB.tools.missed, backup: GB.tools.backup, newexam: newExam, exam: exam, plan: GB.plan.page, revenge: GB.plan.revenge, make: GB.tools.page, skills: GB.tools.skills, sheet: GB.tools.sheet, learn: GB.learn.list, lesson: GB.learn.lesson }[k] || portal)(v);
  }
  document.addEventListener('DOMContentLoaded', function () {
    app = $('#app'); if (!app) return;
    setA(function (z) { // a set left open by an earlier version: earlier misses need no explanation, new ones do
      if (z.notes) return; z.notes = z.refs.map(function (_, i) { return z.done[i] ? '' : null; }); z.sp = [];
    });
    app.addEventListener('input', function (e) { if (e.target.id !== 'note' || location.hash !== '#run') return; counted(); clearTimeout(typing); typing = setTimeout(drafted, 400); });
    window.addEventListener('pagehide', drafted);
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
      if (a.mode !== 'test') return; var n = a.ans.filter(function (q) { return q !== null; }).length; $('.runbar .bar i').style.width = 100 * n / a.refs.length + '%'; $('.runbar .bar').setAttribute('aria-valuenow', n);
      var d = $$('.dots button')[a.i]; if (d && a.mode === 'test') d.classList.add('has');
    });
    document.addEventListener('keydown', function (e) {
      if (location.hash !== '#run' || /^(TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; var i = ABC.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && i >= 0) { var r = $$('input[name=ans]')[i]; if (r && !r.disabled) { r.checked = true; r.focus({ preventScroll: true }); r.dispatchEvent(new Event('change', { bubbles: true })); } }
      else if (e.key === 'Enter' && !/^(BUTTON|A)$/.test(e.target.tagName)) { var b = $('[data-a=check]:not(:disabled)') || $('.acts [data-a=next]') || $('.acts [data-a=submit]'); if (b) { e.preventDefault(); b.click(); } }
    });
    window.addEventListener('hashchange', route); route();
  });
})();
