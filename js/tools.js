/* GateBuddy – tools.js
   On-demand questions, the list of missed questions, the skills map, printable worksheets, and the backup screen. */
(function () {
  'use strict';
  var GB = window.GB, $ = GB.$, $$ = GB.$$, esc = GB.esc, T = GB.types, S = GB.store, ABC = GB.ABC, E = GB.eng, MAXQ = 100;
  var CRUMB = '<p class="crumb"><a href="#">← Practice</a></p>';
  function pickType(o, last) { if (o.con) return o.con.slice(0, 2); if (o.t !== 'any') return o.t; var l = GB.order.filter(function (t) { return t !== last; }); return l[Math.floor(Math.random() * l.length)]; }
  function make(o, last, con) { // one brand-new question that this student has not seen
    var x = { t: o.t, d: o.d, con: con || o.con, l: o.l }, t = pickType(x, last); return GB.pickOne(t, x, S.me().seen[t] || {}, E.seed());
  }
  function start(o) { var r = make(o); if (r) E.begin({ type: 'mix', label: 'On demand: ' + (o.con ? GB.concepts[o.con].name : o.t === 'any' ? 'all types' : T[o.t].name), refs: [r], mode: 'learn', timed: false, l: o.l, gen: o }); }
  /* add one more question to the running session */
  function more(like) {
    var a = S.me().active; if (!a || !a.gen) return; if (a.refs.length >= MAXQ) return E.finish(false);
    var i = a.refs.length - 1, r = make(a.gen, a.refs[i].t, like ? a.c[i] : null); if (!r) return;
    var it = E.item(r); S.update(function (p) { p.tick++; E.remember(p, r, it); var z = p.active; z.refs.push(r); z.h.push(GB.sigKey(it.sig)); z.c.push(it.con); z.ans.push(null); z.i = z.refs.length - 1; });
    E.go('run');
  }

  /* ---------- on-demand page ---------- */
  function page(v) {
    if (GB.plan.locked(S.me())) return E.go('plan'); var p = S.me(), L = E.level(), con = v && GB.concepts[v] ? v : null, t = con ? con.slice(0, 2) : T[v] ? v : 'any', lastD = 0;
    E.show('<div class="narrow portal">' + CRUMB + '<form class="card" id="set"><h1 style="font-size:1.8rem">' + (con ? esc(GB.concepts[con].name) : 'Practice on demand') + '</h1><p>' + (con ? '<b>' + T[t].name + '.</b> ' + esc(GB.concepts[con].tip) : 'Every question is new. Keep going for as long as you like.') + '</p><ul class="tick"><li>You see right away if you were right, with the explanation.</li><li>If you miss one, a text box opens. Write why you got it wrong and how you know the correct answer is correct, in at least 15 words. Then the next question opens.</li><li>What you write is saved with the question, so you can read it again.</li></ul>' + (t === 'any' ? '<p class="watch"><a href="#learn"><span aria-hidden="true">▶</span> Watch a video lesson first</a></p>' : GB.lessonLink(con || t)) +
      E.stashNote(p) +
      (con ? '<p><a href="#make">Choose a different type</a></p>' : '<label class="f" for="mt">Question type</label><select id="mt"><option value="any">Surprise me (all types)</option>' + GB.batteries.map(function (b) { return '<optgroup label="' + b + '">' + GB.order.filter(function (k) { return T[k].bat === b; }).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + T[k].name + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>') +
      '<div style="height:16px"></div>' + E.radios('md', 'Difficulty', [[0, 'Mixed', 'A blend for Level ' + L], [1, 'Medium', 'One rule at a time'], [2, 'Hard', 'Two steps or a trap'], [3, 'Very hard', 'Several rules together']]) +
      '<div class="acts"><button class="btn">Start</button></div></form></div>');
    $('#set').onsubmit = function (e) { e.preventDefault(); lastD = +$('[name=md]:checked').value; $('#set .btn').disabled = true; start({ t: con ? t : $('#mt').value, con: con, d: lastD, l: L }); };
  }

  /* ---------- skills map ---------- */
  function skills() {
    var p = S.me(), m = {}, lk = GB.plan.locked(p); p.sessions.forEach(function (s) { s.refs.forEach(function (r, i) { var c = s.c ? s.c[i] : (E.item(r) || {}).con; if (!c || !GB.concepts[c]) return; var z = m[c] = m[c] || { n: 0, ok: 0, last: [] }; z.n++; if (s.ok[i]) z.ok++; z.last.push(s.ok[i] ? 1 : 0); }); });
    var all = Object.keys(GB.concepts), tried = all.filter(function (c) { return m[c]; }), strong = tried.filter(function (c) { return state(m[c])[0] === 'done'; });
    function state(z) { if (!z) return ['', 'Not tried']; var l = z.last.slice(-4), q = l.reduce(function (a, b) { return a + b; }, 0) / l.length; return z.n < 3 ? ['soon', 'Just started'] : q >= .75 ? ['done', 'Strong'] : q >= .5 ? ['soon', 'Getting there'] : ['late', 'Needs work']; }
    E.show('<div class="wrap portal" style="max-width:980px">' + CRUMB + '<h1 style="font-size:1.9rem">Skills map</h1><p>Every question practices one of ' + all.length + ' skills. ' + (tried.length ? 'You have tried ' + tried.length + ', and ' + strong.length + (strong.length === 1 ? ' is' : ' are') + ' strong right now.' : 'Finish a set and your progress appears here.') + ' The label comes from the last four questions on each skill.</p>' +
      GB.order.map(function (t) {
        return '<h2 style="font-size:1.25rem;margin-top:28px">' + T[t].name + '</h2><div class="tablewrap" tabindex="0"><table class="skills"><thead><tr><th>Skill</th><th>Correct</th><th>Now</th><th>Practice</th></tr></thead><tbody>' + all.filter(function (c) { return c.slice(0, 2) === t; }).map(function (c) { var z = m[c], s = state(z); return '<tr><th>' + esc(GB.concepts[c].name) + '</th><td class="num">' + (z ? z.ok + ' of ' + z.n : '–') + '</td><td><span class="state ' + s[0] + '">' + s[1] + '</span></td><td>' + (lk ? '<span class="muted">Locked</span>' : '<a href="#make=' + c + '" aria-label="Practice ' + esc(GB.concepts[c].name) + '">Practice</a>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      }).join('') + '</div>');
  }

  /* ---------- printable worksheet ---------- */
  function sheet(id) {
    var p = S.me(), old = p.sheets || [], w = id && old.filter(function (x) { return x.id === id; })[0], L = E.level(); if (w) return paper(w);
    E.show('<div class="narrow portal">' + CRUMB + '<form class="card" id="set"><h1 style="font-size:1.8rem">Printable worksheet</h1><p>Creates a new Level ' + L + ' worksheet to print or save as a PDF. The answer key with explanations starts on its own page.</p><fieldset><legend>Question types</legend><div class="checks">' + GB.order.map(function (t, i) { return '<label><input type="checkbox" name="wt" value="' + t + '"' + (i < 9 ? ' checked' : '') + '> ' + T[t].name + '</label>'; }).join('') + '</div></fieldset>' +
      E.radios('wn', 'Questions of each type', [[2, 'Two', 'A quick page'], [4, 'Four', 'One sitting'], [8, 'Eight', 'A longer packet']]) + '<div class="acts"><button class="btn">Create worksheet</button></div><p class="small muted" id="werr" role="alert" style="margin:12px 0 0"></p></form>' +
      (old.length ? '<h2 style="margin-top:30px;font-size:1.25rem">Earlier worksheets</h2><ul>' + old.slice().reverse().map(function (x) { return '<li><a href="#sheet=' + x.id + '">' + GB.dateStr(x.at) + ', ' + x.refs.length + ' questions</a></li>'; }).join('') + '</ul>' : '') + '</div>');
    $('#set').onsubmit = function (e) {
      e.preventDefault(); var ts = $$('[name=wt]:checked').map(function (c) { return c.value; }), n = +$('[name=wn]:checked').value; if (!ts.length) { $('#werr').textContent = 'Choose at least one question type.'; return; }
      var b = $('#set .btn'); b.disabled = true; b.textContent = 'Writing questions…';
      setTimeout(function () {
        var x = { id: E.uid(), at: Date.now(), l: L, refs: [] }, me = S.me(); ts.forEach(function (t) { x.refs = x.refs.concat(GB.pickSet(t, n, me.seen[t] || {}, E.seed(), false, L)); });
        S.update(function (q) { q.tick++; x.refs.forEach(function (r) { E.remember(q, r, E.item(r)); }); q.sheets = (q.sheets || []).concat(x).slice(-10); }); E.go('sheet=' + x.id);
      }, 30);
    };
  }
  function paper(w) {
    var its = w.refs.map(E.item), prev = null, pas = null;
    function q(it, i) {
      var h = '', t = it.type; if (t !== prev) { h += '<h2>' + T[t].name + '</h2><p>' + T[t].how + '</p>'; prev = t; }
      if (it.pre && it.passage !== pas) { h += it.pre; } pas = it.passage;
      return h + '<section class="wq"><h3>' + (i + 1) + '.</h3><div class="stem">' + it.stem + '</div><div class="wopts' + (it.optFig ? ' figs' : it.opts.some(function (o) { return o.k.length > 34; }) ? ' long' : '') + '">' + it.opts.map(function (o, j) { return '<div><b>' + ABC[j] + '</b> ' + (it.optFig ? '<span class="ofig">' + o.h + '</span>' : '<span>' + o.h + '</span>') + '</div>'; }).join('') + '</div></section>';
    }
    E.show('<div class="wrap portal sheet" style="max-width:900px"><div class="noprint"><p class="crumb"><a href="#sheet">← Worksheets</a></p><div class="row" style="margin-bottom:20px"><button class="btn" id="pr">Print or save as PDF</button><label class="row small" style="gap:8px;min-height:44px"><input type="checkbox" id="key" checked style="width:20px;height:20px"> Include the answer key</label></div></div>' +
      '<h1 style="font-size:1.7rem">GateBuddy worksheet – Level ' + (w.l === 11 ? 11 : 12) + '</h1><p>Name ______________________ &nbsp; Date ______________ &nbsp; Correct ______ of ' + its.length + '</p>' + its.map(q).join('') +
      '<div id="keyp" class="key"><h2>Answer key</h2><ol>' + its.map(function (it) { var a = it.opts[it.answer]; return '<li><b>' + ABC[it.answer] + (it.optFig ? '' : ' (' + a.h + ')') + '.</b> ' + esc(it.rule) + '</li>'; }).join('') + '</ol></div></div>');
    $('#pr').onclick = function () { window.print(); }; $('#key').onchange = function (e) { $('#keyp').hidden = !e.target.checked; };
  }
  /* ---------- every missed question ----------
     Worked out from the saved sessions (and the one in progress), so nothing can be left out.
     One entry per question: {k, t, con, n: times missed, open: not answered correctly since, won: date fixed, s, i: the latest miss, notes} */
  function missList(p) {
    var m = {}, a = p.active, l = p.sessions.slice().sort(function (x, y) { return x.at - y.at; });
    if (a && a.mode !== 'test' && a.refs.every(E.item)) { // questions already checked in the open set
      var z = { id: a.id, type: a.type, label: a.label, at: Date.now(), mode: a.mode, refs: a.refs, h: a.h, c: a.c, ans: a.ans, notes: a.notes, ok: a.refs.map(function (_, i) { return E.right(a, i); }), skip: a.refs.map(function (_, i) { return !a.done[i]; }) }; l.push(z);
    }
    l.forEach(function (s, o) { s.refs.forEach(function (r, i) {
      if (s.skip && s.skip[i]) return; var k = s.h && s.h[i] || s.id + 'q' + i;
      if (s.ok[i]) { if (m[k]) { m[k].open = false; m[k].won = s.at; } return; }
      var e = m[k] || (m[k] = { k: k, t: r.t, n: 0, notes: [] }); e.n++; e.open = true; e.s = s; e.i = i; e.o = o; e.con = s.c ? s.c[i] : null; if (s.notes && s.notes[i]) e.notes.push([s.at, s.notes[i]]);
    }); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (x, y) { return y.o - x.o || y.i - x.i; });
  }
  function short(it) { // one line that tells which question it was
    if (it.optFig) return ''; var d = document.createElement('div'); d.innerHTML = it.stem; var w = $$('.words span', d).map(function (b) { return b.textContent; }); if (w.length) return w.join(', '); $$('.blank', d).forEach(function (b) { b.textContent = '___'; }); $$('.tbl', d).forEach(function (b) { b.remove(); }); $$('.pair, .series span', d).forEach(function (b) { b.appendChild(document.createTextNode('  ')); });
    var t = d.textContent.replace(/\s+/g, ' ').trim(); return t.length > 110 ? t.slice(0, 107).replace(/\s\S*$/, '') + '…' : t;
  }
  function badge(m) { return '<span class="state ' + (m.open ? 'late' : 'done') + '">' + (m.open ? 'Still to fix' : '✓ Fixed ' + GB.dateStr(m.won)) + '</span>'; }
  function name(m, it) { var c = it ? it.con : m.con; return T[m.t].name + (GB.concepts[c] ? ' · ' + esc(GB.concepts[c].name) : ''); }
  function missRow(m) { var it = E.shown(m.s, m.i); return '<a class="mrow" href="#missed=' + m.k + '"><span><b>' + name(m, it) + '</b><small>' + (it ? (short(it) ? esc(short(it)) + '<br>' : '') + E.picked(m.s, m.i, it) : 'From an earlier version') + '</small></span>' + badge(m) + '</a>'; }
  function missCard(m, lk) {
    var s = m.s, i = m.i, it = E.shown(s, i), src = E.label(s), head = '<div class="row mhead">' + badge(m) + '<h2>' + name(m, it) + '</h2></div><p class="meta">' + GB.dateStr(s.at) + ' · ' + esc(src) + (it ? ' · ' + GB.DIFF[it.d] : '') + (m.n > 1 ? ' · missed ' + m.n + ' times' : '') + '</p>';
    if (!it) return '<article class="card miss">' + head + '<p>This question came from an earlier version of GateBuddy and can no longer be shown.</p></article>';
    return '<article class="card miss" data-k="' + m.k + '">' + head + (it.pre ? '<details class="pas"><summary>Show the passage</summary>' + it.pre + '</details>' : '') + '<p class="prompt">' + it.prompt + '</p><div class="stem">' + it.stem + '</div>' + GB.optionsHtml(it, 'm' + m.k, s.ans[i], true) +
      '<p class="said">' + (s.ans[i] === null ? E.picked(s, i, it) : 'You chose <b>' + ABC[s.ans[i]] + '</b>. The correct answer is <b>' + ABC[it.answer] + '</b>') + '.</p>' +
      '<div class="own">' + own(m) + '</div><details class="rev ex"><summary>Why ' + ABC[it.answer] + ' is right and the others are wrong</summary><div class="in"></div></details>' +
      (lk ? '' : '<div class="acts"><button class="btn small" data-m="again">Try this question again</button>' + (GB.concepts[it.con] ? '<a class="btn alt small" href="#make=' + it.con + '">New questions like this</a>' : '') + '</div>') + '</article>';
  }
  function own(m) {
    var now = m.s.notes && m.s.notes[m.i], old = m.notes.slice(0, now ? -1 : undefined);
    return (now ? GB.noteHtml(now) : '') + old.map(function (x) { return '<div class="mine"><h3>What you wrote on ' + GB.dateStr(x[0]) + '</h3><p>' + esc(x[1]).replace(/\n+/g, '<br>') + '</p></div>'; }).join('') + (m.s.skip ? '' : '<button class="link" data-m="write">' + (now ? 'Change what you wrote' : 'Write why you missed it') + '</button>');
  }
  function missed(v) {
    var STEP = 10, all = missList(S.me()), lk = GB.plan.locked(S.me()), one = v && all.filter(function (m) { return m.k === v; })[0], by = {}, f = { t: T[v] ? v : '', w: 'all' }, n = STEP; all.forEach(function (m) { by[m.t] = (by[m.t] || 0) + 1; });
    if (one) { E.show('<div class="wrap portal" style="max-width:980px"><p class="crumb"><a href="#missed">← All missed questions</a></p><h1 style="font-size:1.9rem">Missed question</h1>' + missCard(one, lk) + '</div>'); return wire([one]); }
    if (!all.length) return E.show('<div class="narrow portal">' + CRUMB + '<div class="card"><h1 style="font-size:1.8rem">Missed questions</h1><p>Nothing here yet. Every question you miss, in any kind of practice or test, is saved here with the correct answer, the explanation, and what you wrote about it.</p><a class="btn" href="#">Start practicing</a></div></div>');
    var still = all.filter(function (m) { return m.open; }).length;
    E.show('<div class="wrap portal" style="max-width:980px">' + E.saveNote() + CRUMB + '<h1 style="font-size:1.9rem">Missed questions</h1><p>Every question you missed is here, newest first. <b class="num">' + still + '</b> still to fix, <b class="num">' + (all.length - still) + '</b> fixed. A question counts as fixed when you try it again and get it right.</p>' +
      '<div class="row filt"><label>Type <select id="mf"><option value="">All types (' + all.length + ')</option>' + GB.order.filter(function (t) { return by[t]; }).map(function (t) { return '<option value="' + t + '"' + (t === f.t ? ' selected' : '') + '>' + T[t].name + ' (' + by[t] + ')</option>'; }).join('') + '</select></label><label>Show <select id="mw"><option value="all">All</option><option value="open">Still to fix</option><option value="fixed">Fixed</option></select></label>' + (lk ? '<span class="muted">Trying them again opens when today’s step is done.</span>' : '<button class="btn small" id="re"></button>') + '</div>' + (lk ? '' : E.stashNote(S.me())) + '<div id="ml"></div><p style="text-align:center"><button class="btn alt" id="mm"></button></p></div>');
    function list() { return all.filter(function (m) { return (!f.t || m.t === f.t) && (f.w === 'all' || m.open === (f.w === 'open')); }); }
    function redo() { return list().filter(function (m) { return m.open && E.shown(m.s, m.i); }).slice(0, 10); }
    function draw(from) {
      var l = list(), q = redo().length, box = $('#ml'), h = l.slice(from, n).map(function (m) { return missCard(m, lk); }).join(''); if (from) box.insertAdjacentHTML('beforeend', h); else box.innerHTML = h || '<div class="card"><p style="margin:0">Nothing here.</p></div>';
      $('#mm').hidden = l.length <= n; $('#mm').textContent = 'Show ' + Math.min(STEP, l.length - n) + ' more of ' + (l.length - n); if ($('#re')) { $('#re').hidden = !q; $('#re').textContent = 'Try ' + (q === 1 ? 'this one' : 'the latest ' + q) + ' again'; }
    }
    $('#mf').onchange = $('#mw').onchange = function () { f.t = $('#mf').value; f.w = $('#mw').value; n = STEP; draw(0); }; $('#mm').onclick = function () { n += STEP; draw(n - STEP); }; if ($('#re')) $('#re').onclick = function () { again(redo()); };
    draw(0); wire(all);
  }
  function again(l) { if (l.length) E.begin({ type: 'mix', label: 'Missed questions again', refs: l.map(function (m) { return m.s.refs[m.i]; }), mode: 'learn', timed: false, l: E.level() }); }
  function wire(all) {
    var root = $('.portal'); function of(e) { var c = e.target.closest('.miss'); return c && all.filter(function (m) { return m.k === c.dataset.k; })[0]; }
    root.addEventListener('toggle', function (e) { if (!e.target.classList.contains('ex') || !e.target.open) return; var m = of(e), b = $('.in', e.target); if (!b.innerHTML) b.innerHTML = GB.feedbackHtml(E.item(m.s.refs[m.i]), m.s.ans[m.i]); }, true);
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return; var m = of(e), box = e.target.closest('.miss').querySelector('.own'), k = b.dataset.m, now = m.s.notes && m.s.notes[m.i];
      if (k === 'again') return again([m]);
      if (k === 'write') { box.innerHTML = '<label class="f" for="n' + m.k + '">Why did you get it wrong, and how do you know the correct answer is correct?</label><textarea class="say" id="n' + m.k + '" rows="4" maxlength="2000">' + esc(now || '') + '</textarea><div class="row" style="margin-top:8px"><button class="btn small" data-m="save">Save</button><button class="link" data-m="cancel">Cancel</button></div>'; $('textarea', box).focus(); return; }
      if (k === 'save') { var t = $('textarea', box).value.trim() || null; S.update(function (p) { p.sessions.forEach(function (s) { if (s.id !== m.s.id) return; s.notes = s.refs.map(function (_, i) { return i === m.i ? t : s.notes && s.notes[i] || null; }); }); }); if (now) m.notes.pop(); m.s.notes = m.s.refs.map(function (_, i) { return i === m.i ? t : m.s.notes && m.s.notes[i] || null; }); if (t) m.notes.push([m.s.at, t]); }
      box.innerHTML = own(m); $('[data-m=write]', box).focus();
    });
  }

  /* ---------- backup ---------- */
  function backup(v, msg, err) {
    var l = S.names();
    E.show('<div class="narrow portal">' + CRUMB + '<h1 style="font-size:1.9rem">Backup</h1><p>Your results are saved in this browser, on this device only. Clearing the browser’s data deletes them, so make a backup now and then. You can also use it to move your results to another device.</p>' + (msg ? '<div class="note' + (err ? ' warn' : '') + '" role="status"><p>' + esc(msg) + '</p></div>' : '') +
      '<div class="card" style="margin-bottom:20px"><h2 style="font-size:1.25rem">Save a backup</h2><p>It holds your results, missed questions, written explanations, and schedule. An unfinished set is not included.</p><div class="row"><button class="btn" id="bf">Download backup file</button><button class="btn alt" id="bc">Show it as a code</button></div><div id="bx" hidden style="margin-top:14px"><label class="f" for="code">Backup code</label><textarea id="code" readonly></textarea><button class="btn small" id="by" style="margin-top:8px">Copy code</button></div></div>' +
      '<div class="card" style="margin-bottom:20px"><h2 style="font-size:1.25rem">Bring results back</h2><p>Choose a backup file, or paste a code. The results are added to what is already here.</p><label class="f" for="bup">Backup file</label><input type="file" id="bup" accept=".txt,text/plain"><form id="bi" style="margin-top:16px"><label class="f" for="paste">Or paste a code</label><textarea id="paste" required></textarea><button class="btn small" style="margin-top:8px">Add these results</button></form></div>' +
      (l.length > 1 ? '<div class="card" style="margin-bottom:20px"><h2 style="font-size:1.25rem">Results saved under other names</h2><p>An earlier version kept results under nicknames. Choose which ones to use.</p>' + l.map(function (x) { return '<div class="row"><span style="flex:1"><b>' + esc(x.name) + '</b>, ' + x.n + ' finished set' + (x.n === 1 ? '' : 's') + '</span>' + (x.cur ? '<span class="state done">In use</span>' : '<button class="link" data-open="' + x.id + '">Use these</button>') + '</div>'; }).join('') + '</div>' : '') +
      '<div class="card"><h2 style="font-size:1.25rem">Start over</h2><p>Deletes every result, missed question, and schedule from this device.</p><button class="btn alt danger" id="be">Erase everything</button></div></div>');
    function add(t) { try { var n = GB.importCode(t); backup('', n ? n + ' set' + (n === 1 ? ' was' : 's were') + ' added to this device.' : 'Everything in this backup was already here.'); } catch (x) { backup('', x.message, true); } }
    $('#bf').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([GB.exportCode()], { type: 'text/plain' })); a.download = 'gatebuddy-backup.txt'; document.body.appendChild(a); a.click(); a.remove(); };
    $('#bc').onclick = function () { $('#bx').hidden = false; $('#code').value = GB.exportCode(); $('#code').select(); };
    $('#by').onclick = function () { var c = $('#code'), b = this; c.select(); (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.reject()).catch(function () { document.execCommand('copy'); }).then(function () { b.textContent = 'Copied'; }); };
    $('#bup').onchange = function () { var r = new FileReader(); r.onload = function () { add(r.result); }; if (this.files[0]) r.readAsText(this.files[0]); }; $('#bi').onsubmit = function (e) { e.preventDefault(); add($('#paste').value); };
    $$('[data-open]').forEach(function (b) { b.onclick = function () { S.open(b.dataset.open); backup('', 'Now using these results.'); }; });
    $('#be').onclick = function () { if (confirm('Erase all results, missed questions, and the schedule from this device? This cannot be undone.')) { S.erase(); backup('', 'Everything was erased.'); } };
  }
  GB.tools = { page: page, more: more, skills: skills, sheet: sheet, missList: missList, missRow: missRow, missed: missed, backup: backup };
})();
