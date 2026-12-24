/* GateBuddy – tools.js
   On-demand questions, the skills map, and printable worksheets. */
(function () {
  'use strict';
  var GB = window.GB, $ = GB.$, $$ = GB.$$, esc = GB.esc, T = GB.types, S = GB.store, ABC = GB.ABC, E = GB.eng, MAXQ = 100;
  var CRUMB = '<p class="crumb"><a href="#">← All modules</a></p>';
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
    E.show('<div class="narrow portal">' + CRUMB + '<form class="card" id="set"><h1 style="font-size:1.8rem">' + (con ? esc(GB.concepts[con].name) : 'Questions on demand') + '</h1><p>' + (con ? '<b>' + T[t].name + '.</b> ' + esc(GB.concepts[con].tip) : 'Press the button and GateBuddy writes a new question, checks its answer, and shows it. Keep going for as long as you like. Nothing repeats, and every question is saved with its explanation.') + '</p>' +
      (p.active ? '<div class="note warn"><p>Starting this will discard the unfinished ' + esc(E.label(p.active)) + ' module.</p></div>' : '') +
      (con ? '<p><a href="#make">Choose a different type</a></p>' : '<label class="f" for="mt">Question type</label><select id="mt"><option value="any">Surprise me (all types)</option>' + GB.batteries.map(function (b) { return '<optgroup label="' + b + '">' + GB.order.filter(function (k) { return T[k].bat === b; }).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + T[k].name + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>') +
      '<div style="height:16px"></div>' + E.radios('md', 'Difficulty', [[0, 'Mixed', 'A blend for Level ' + L], [1, 'Medium', 'One rule at a time'], [2, 'Hard', 'Two steps or a trap'], [3, 'Very hard', 'Several rules together']]) +
      '<div class="acts"><button class="btn">Generate a question</button></div></form></div>');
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
      var b = $('#set .btn'); b.disabled = true; b.textContent = 'Checking questions…';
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
  GB.tools = { page: page, more: more, skills: skills, sheet: sheet };
})();
