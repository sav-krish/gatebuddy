/* GateBuddy – questions.js
   Question registry, generators and the pre-display checker.

   How "check before showing" works
   --------------------------------
   1. A generator proposes a question (stem, answer, wrong answers, explanation).
   2. audit() re-solves it with separate code that does not know the intended answer:
        number items   – every rule in a rule library is fitted to the numbers shown
        number puzzles – the printed equations are parsed and each option is substituted
        figure items   – every consistent change (read across and down) is applied
        paper folding  – each hole is folded forward again to see if it meets the punch
   3. If any wrong option can also be justified, or anything is malformed, the draft is
      thrown away and a new one is generated. Only a question that passes is returned. */
(function () {
  'use strict';
  var GB = window.GB, F = GB.fig, RNG = GB.RNG, esc = GB.esc;

  /* ---------- small helpers ---------- */
  function fmt(n) {
    var v = Math.round(n * 1000) / 1000;
    var s = Math.abs(v) >= 10000 ? Math.abs(v).toLocaleString('en-US') : String(Math.abs(v));
    return (v < 0 ? '−' : '') + s;
  }
  function eq(a, b) { return Math.abs(a - b) < 1e-6; }
  function sgn(n) { return (n < 0 ? '− ' : '+ ') + fmt(Math.abs(n)); }
  function tight(n) { return (n < 0 ? '−' : '+') + fmt(Math.abs(n)); }
  function hash(a, b) { var h = Math.imul((a ^ 0x9E3779B9) >>> 0, 2654435761) ^ Math.imul(b + 1, 1597334677); h ^= h >>> 15; return h >>> 0; }
  function copy(o, more) { var r = {}, k; for (k in o) r[k] = o[k]; for (k in more || {}) r[k] = more[k]; return r; }
  function decimals(n) { var s = String(Math.round(n * 1000) / 1000).split('.')[1]; return s ? s.length : 0; }

  /* Build number options: common mistakes first, then near misses. */
  function numOpts(r, ans, cands, o) {
    o = o || {};
    var count = o.count || 5, out = [{ v: ans, h: (o.show || fmt)(ans), k: fmt(ans), ok: true, why: o.right || '' }], used = [ans];
    var dec = Math.max(decimals(ans), o.dec || 0), avoid = o.avoid || [];
    function ok(v) {
      return isFinite(v) && decimals(v) <= dec && (o.neg || v > 0 || (v === 0 && ans < 6 && !o.nozero)) &&
        !used.some(function (u) { return eq(u, v); }) && !avoid.some(function (u) { return eq(u, v); }) &&
        (!o.max || v <= o.max);
    }
    function add(v, why) { v = Math.round(v * 1000) / 1000; if (out.length < count && ok(v)) { used.push(v); out.push({ v: v, h: (o.show || fmt)(v), k: fmt(v), ok: false, why: why }); } }
    r.shuffle(cands).forEach(function (c) { add(c[0], c[1]); });
    var step = o.step || (dec ? Math.pow(10, -dec) * (dec === 1 ? 5 : 25) : Math.max(1, Math.round(Math.abs(ans) * 0.06)));
    var tries = r.shuffle([1, -1, 2, -2]).concat([3, -3, 4, -4, 5, -5]);
    for (var i = 0; i < tries.length && out.length < count; i++) {
      var v = ans + tries[i] * step; add(v, (o.pad || function (x) { return 'Close, but working the steps gives ' + fmt(ans) + ', not ' + fmt(x) + '.'; })(Math.round(v * 1000) / 1000));
    }
    return out;
  }

  /* =====================================================================
     QUANTITATIVE
     ===================================================================== */

  /* ---- Number analogies ---- */
  /* Independent solver: fit each rule shape to pair 1, keep it if pair 2 agrees. */
  function analogyPredictions(p, e) {
    var a = p[0][0], b = p[0][1], c = p[1][0], d = p[1][1], out = [];
    function test(rule) { if (eq(rule(a), b) && eq(rule(c), d)) out.push(rule(e)); }
    var m = (d - b) / (c - a), k = b - m * a; test(function (x) { return m * x + k; });
    var q = b - a * a; test(function (x) { return x * x + q; });
    var q2 = b + a * a; test(function (x) { return q2 - x * x; });
    var q3 = b - a * a * a; test(function (x) { return x * x * x + q3; });
    var s = b / (a * a); test(function (x) { return s * x * x; });
    var t = b / a - a; test(function (x) { return x * (x + t); });
    if (b >= 0) { var u = Math.sqrt(b) - a; test(function (x) { return (x + u) * (x + u); }); }
    var w = a * b; test(function (x) { return w / x; });
    return out;
  }
  function genNA(r, d) {
    var f, words, work, near = [], xs, kind, k, m, tell;
    if (d === 1) kind = r.pick(['lin', 'lin', 'div', 'grp']);
    else if (d === 2) kind = r.pick(['frac', 'minus', 'sq', 'div', 'grp']);
    else kind = r.pick(['sq', 'self', 'grpsq', 'dec', 'fracplus', 'minus']);
    function three(lo, hi, step) {
      var pool = []; for (var i = lo; i <= hi; i++) pool.push(i * (step || 1));
      return r.sample(pool, 3);
    }
    if (kind === 'lin') {
      k = r.int(3, 7); m = r.int(2, 11) * (r.chance(.5) ? 1 : -1); xs = three(4, 13);
      f = function (x) { return k * x + m; };
      words = 'multiply by ' + k + ', then ' + (m > 0 ? 'add ' : 'subtract ') + Math.abs(m);
      work = function (x) { return x + ' × ' + k + ' = ' + fmt(k * x) + ', then ' + fmt(k * x) + ' ' + sgn(m) + ' = ' + fmt(f(x)); };
      near.push(function (x) { return [k * x, 'This multiplies by ' + k + ' but leaves out the second step (' + sgn(m) + ').']; });
      near.push(function (x) { return [k * x - m, 'This multiplies by ' + k + ' but then moves ' + Math.abs(m) + ' in the wrong direction.']; });
      near.push(function (x) { return [k * (x + m), 'This does the two steps in the wrong order. Test it on the first pair and it fails.']; });
    } else if (kind === 'div') {
      k = r.int(3, 6); m = r.int(2, 9) * (r.chance(.6) ? 1 : -1); xs = three(m < 0 ? 10 : 3, 15 + (m < 0 ? 4 : 0), k);
      f = function (x) { return x / k + m; };
      words = 'divide by ' + k + ', then ' + (m > 0 ? 'add ' : 'subtract ') + Math.abs(m);
      work = function (x) { return x + ' ÷ ' + k + ' = ' + fmt(x / k) + ', then ' + fmt(x / k) + ' ' + sgn(m) + ' = ' + fmt(f(x)); };
      near.push(function (x) { return [x / k, 'This divides by ' + k + ' but leaves out the second step (' + sgn(m) + ').']; });
      near.push(function (x) { return [x / k - m, 'This divides correctly but then moves ' + Math.abs(m) + ' in the wrong direction.']; });
    } else if (kind === 'grp') {
      k = r.int(3, 6); m = r.int(1, 5) * (r.chance(.5) ? 1 : -1); xs = three(6, 15);
      f = function (x) { return (x + m) * k; };
      words = (m > 0 ? 'add ' : 'subtract ') + Math.abs(m) + ', then multiply by ' + k;
      work = function (x) { return x + ' ' + sgn(m) + ' = ' + (x + m) + ', then ' + (x + m) + ' × ' + k + ' = ' + fmt(f(x)); };
      near.push(function (x) { return [k * x + m, 'This multiplies first and then uses ' + tight(m) + '. In that order the first pair does not work.']; });
      near.push(function (x) { return [k * x, 'This multiplies by ' + k + ' but skips the ' + tight(m) + ' step.']; });
      near.push(function (x) { return [(x - m) * k, 'This moves ' + Math.abs(m) + ' in the wrong direction before multiplying.']; });
    } else if (kind === 'frac' || kind === 'fracplus') {
      var fr = r.pick([[2, 3], [3, 4], [3, 5], [5, 2], [3, 2], [4, 3], [5, 4], [5, 3], [2, 5]]), p = fr[0], q = fr[1];
      m = kind === 'frac' ? 0 : r.int(2, 9) * (r.chance(.6) ? 1 : -1); xs = three(p < q && m < 0 ? 6 : 3, 12, q);
      f = function (x) { return x * p / q + m; };
      words = 'take ' + p + '/' + q + ' of the number (divide by ' + q + ', then multiply by ' + p + ')' + (m ? ', then ' + (m > 0 ? 'add ' : 'subtract ') + Math.abs(m) : '');
      work = function (x) { return x + ' ÷ ' + q + ' = ' + x / q + ', then ' + x / q + ' × ' + p + ' = ' + x / q * p + (m ? ', then ' + x / q * p + ' ' + sgn(m) + ' = ' + fmt(f(x)) : ''); };
      near.push(function (x) { return [x / q + m, 'This divides by ' + q + ' but forgets to multiply by ' + p + '.']; });
      near.push(function (x) { return [x * q / p + m, 'This uses the fraction upside down (' + q + '/' + p + ' instead of ' + p + '/' + q + ').']; });
      if (m) near.push(function (x) { return [x * p / q, 'This takes the fraction but leaves out the last step (' + sgn(m) + ').']; });
      if (m) near.push(function (x) { return [x * p / q - m, 'This takes the fraction but then moves ' + Math.abs(m) + ' in the wrong direction.']; });
    } else if (kind === 'minus') {
      k = r.int(2, 4); m = r.pick([40, 50, 60, 75, 80, 100]); xs = three(4, Math.floor((m - 5) / k) > 16 ? 16 : Math.floor((m - 5) / k));
      f = function (x) { return m - k * x; };
      words = 'multiply by ' + k + ', then subtract the result from ' + m;
      work = function (x) { return x + ' × ' + k + ' = ' + k * x + ', then ' + m + ' − ' + k * x + ' = ' + f(x); };
      tell = 'Notice that a larger first number gives a smaller second number. That is a clue that something is being taken away from a fixed total.';
      near.push(function (x) { return [m - x, 'This subtracts the number from ' + m + ' without multiplying by ' + k + ' first.']; });
      near.push(function (x) { return [k * x, 'This stops after multiplying by ' + k + ' and never subtracts from ' + m + '.']; });
      near.push(function (x) { return [m - (k + 1) * x, 'This multiplies by ' + (k + 1) + ' instead of ' + k + '.']; });
    } else if (kind === 'sq') {
      m = r.int(1, 12) * (r.chance(.5) ? 1 : -1); xs = three(4, 12);
      f = function (x) { return x * x + m; };
      words = 'multiply the number by itself, then ' + (m > 0 ? 'add ' : 'subtract ') + Math.abs(m);
      work = function (x) { return x + ' × ' + x + ' = ' + x * x + ', then ' + x * x + ' ' + sgn(m) + ' = ' + f(x); };
      near.push(function (x) { return [x * x, 'This squares the number but leaves out the second step (' + sgn(m) + ').']; });
      near.push(function (x) { return [x * x - m, 'This squares the number but then moves ' + Math.abs(m) + ' in the wrong direction.']; });
      near.push(function (x) { return [2 * x + m, 'This doubles the number instead of multiplying it by itself.']; });
    } else if (kind === 'self') {
      m = r.pick([-3, -2, -1, 1, 2, 3]); xs = three(5, 12);
      f = function (x) { return x * (x + m); };
      words = 'multiply the number by the number that is ' + Math.abs(m) + (m > 0 ? ' more' : ' less') + ' than it';
      work = function (x) { return x + ' × ' + (x + m) + ' = ' + f(x); };
      near.push(function (x) { return [x * x, 'This multiplies the number by itself instead of by a number ' + Math.abs(m) + (m > 0 ? ' more' : ' less') + '.']; });
      near.push(function (x) { return [x * (x - m), 'This goes ' + Math.abs(m) + ' in the wrong direction before multiplying.']; });
      near.push(function (x) { return [x * x + m, 'This squares the number and then uses ' + tight(m) + ', instead of changing the number you multiply by.']; });
    } else if (kind === 'grpsq') {
      m = r.pick([-3, -2, -1, 1, 2, 3]); xs = three(4, 10);
      f = function (x) { return (x + m) * (x + m); };
      words = (m > 0 ? 'add ' : 'subtract ') + Math.abs(m) + ', then multiply the result by itself';
      work = function (x) { return x + ' ' + sgn(m) + ' = ' + (x + m) + ', then ' + (x + m) + ' × ' + (x + m) + ' = ' + f(x); };
      near.push(function (x) { return [x * x + m, 'This squares first and changes the number by ' + tight(m) + ' afterward. The order matters.']; });
      near.push(function (x) { return [x * x, 'This squares the number but skips the ' + tight(m) + ' step.']; });
      near.push(function (x) { return [(x + m) * 2, 'This doubles the new number instead of multiplying it by itself.']; });
    } else {
      k = r.pick([1.5, 2.5, 3.5, 0.5]); m = r.int(1, 6); xs = three(4, 14);
      f = function (x) { return k * x + m; };
      words = 'multiply by ' + k + ', then add ' + m;
      work = function (x) { return x + ' × ' + k + ' = ' + fmt(k * x) + ', then ' + fmt(k * x) + ' + ' + m + ' = ' + fmt(f(x)); };
      near.push(function (x) { return [k * x, 'This multiplies by ' + k + ' but leaves out + ' + m + '.']; });
      near.push(function (x) { return [k * (x + m), 'This adds ' + m + ' before multiplying. The first pair shows the multiplying comes first.']; });
      near.push(function (x) { return [(k + .5) * x + m, 'This multiplies by ' + (k + .5) + ' instead of ' + k + '.']; });
    }
    var a = xs[0], c = xs[1], e = xs[2], A = f(a), C = f(c), ans = f(e);
    if (A <= 0 || C <= 0 || ans <= 0 || eq(A, a) || eq(C, c) || eq(A, C) || eq(ans, e)) return null;
    var pred = analogyPredictions([[a, A], [c, C]], e);
    var cands = near.map(function (n) { return n(e); });
    cands.push([e + A - a, 'This copies the change from the first pair only (' + tight(A - a) + '). It does not work for ' + c + ' → ' + fmt(C) + '.']);
    cands.push([e + C - c, 'This copies the change from the second pair only (' + tight(C - c) + '). It does not work for ' + a + ' → ' + fmt(A) + '.']);
    var opts = numOpts(r, ans, cands, { avoid: pred, right: 'It follows the rule that fits both complete pairs: ' + words + '.', pad: function (v) { return 'The rule "' + words + '" gives ' + fmt(ans) + ' for ' + e + ', not ' + fmt(v) + '.'; } });
    var steps = [
      'Test the simplest idea first. ' + a + ' → ' + fmt(A) + ' is a change of ' + tight(A - a) + ', but ' + c + ' → ' + fmt(C) + ' is a change of ' + tight(C - c) + '. The changes are ' + (eq(A - a, C - c) ? 'the same' : 'different, so the rule is not just adding or subtracting') + '.',
      (tell ? tell + ' ' : '') + 'Look for one rule that fits both pairs: ' + words + '. Check it: ' + work(a) + '. ' + cap(work(c)) + '. Both pairs work.',
      'Use the same rule on ' + e + ': ' + work(e) + '.'
    ];
    return {
      prompt: 'The first two pairs follow the same rule. Which number completes the third pair?',
      stem: '<div class="pairs">' + [[a, fmt(A)], [c, fmt(C)], [e, '?']].map(function (p) { return '<span class="pair">[ ' + p[0] + ' <i>→</i> ' + (p[1] === '?' ? '<b class="q">?</b>' : p[1]) + ' ]</span>'; }).join('') + '</div>',
      con: { fracplus: 'frac', dec: 'frac', self: 'sq', grpsq: 'sq' }[kind] || kind, sig: 'na' + [a, A, c, C, e].join(','), opts: opts, rule: cap(words) + '.', steps: steps,
      verify: function () {
        if (!pred.length || !pred.some(function (p) { return eq(p, ans); })) return 'answer not reached by solver';
        return opts.some(function (o) { return !o.ok && pred.some(function (p) { return eq(p, o.v); }); }) ? 'second rule fits' : '';
      }
    };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---- Number puzzles: parse the printed equations, then substitute ---- */
  function parseEq(str) {
    var tok = str.replace(/−/g, '-').match(/\d+(?:\.\d+)?|[▲◆?]|[-+×÷()=]/g), i = 0;
    function prim() {
      var t = tok[i++];
      if (t === '(') { var e = sum(); i++; return e; }
      if (/^\d/.test(t)) { var n = parseFloat(t); return function () { return n; }; }
      return function (v) { return v[t]; };
    }
    function prod() { var l = prim(); while (tok[i] === '×' || tok[i] === '÷') { l = bin(tok[i++], l, prim()); } return l; }
    function sum() { var l = prod(); while (tok[i] === '+' || tok[i] === '-') { l = bin(tok[i++], l, prod()); } return l; }
    function bin(o, a, b) { return function (v) { var x = a(v), y = b(v); return o === '+' ? x + y : o === '-' ? x - y : o === '×' ? x * y : x / y; }; }
    var L = sum(); i++; var R = sum();
    return { L: L, R: R, vars: ['▲', '◆', '?'].filter(function (s) { return str.indexOf(s) >= 0; }), src: str };
  }
  /* Can the remaining symbols (whole numbers 0–300) make every equation true? */
  function solvable(eqs, v) {
    var open = eqs.filter(function (e) { return e.vars.some(function (s) { return !(s in v); }); });
    var closed = eqs.filter(function (e) { return open.indexOf(e) < 0; });
    if (!closed.every(function (e) { return eq(e.L(v), e.R(v)); })) return null;
    if (!open.length) return v;
    open.sort(function (a, b) { return miss(a) - miss(b); });
    function miss(e) { return e.vars.filter(function (s) { return !(s in v); }).length; }
    var s = open[0].vars.filter(function (x) { return !(x in v); })[0];
    function gap(n) { var w = copy(v); w[s] = n; return open[0].L(w) - open[0].R(w); }
    if (miss(open[0]) === 1) { // one unknown left: every printed equation is linear in it, so solve directly
      var g0 = gap(0), g1 = gap(1), root = eq(g0, g1) ? (eq(g0, 0) ? 0 : -1) : g0 / (g0 - g1);
      if (root < -1e-6 || !eq(root, Math.round(root))) return null;
      var u = copy(v); u[s] = Math.round(root); return solvable(eqs, u);
    }
    for (var n = 0; n <= 300; n++) { var w = copy(v); w[s] = n; var z = solvable(eqs, w); if (z) return z; }
    return null;
  }
  function genNP(r, d) {
    var T = {
      1: ['balance', 'fromsym', 'twostep', 'minusboth'],
      2: ['prodsym', 'divsym', 'group', 'linked', 'twostep'],
      3: ['sumdiff', 'bothsides', 'linked', 'triple', 'bothsides2']
    }[d], t = r.pick(T), L = [], q, ste = [], bad = [], a, b, c, e, x, y;
    if (t === 'balance') { // ? + a = b × c
      b = r.int(6, 9); c = r.int(6, 9); a = r.int(12, 34); q = b * c - a; L = ['? + ' + a + ' = ' + b + ' × ' + c];
      ste = ['The right side has no unknowns, so work it out: ' + b + ' × ' + c + ' = ' + b * c + '.', 'Now ? + ' + a + ' = ' + b * c + ', so ? = ' + b * c + ' − ' + a + ' = ' + q + '.'];
      bad = [b * c, b * c + a, b + c + a, a - b];
    } else if (t === 'minusboth') { // a + b − ? = c × e
      c = r.int(4, 7); e = r.int(4, 8); a = r.int(25, 48); b = r.int(18, 36); q = a + b - c * e; L = [a + ' + ' + b + ' − ? = ' + c + ' × ' + e];
      ste = ['Simplify each side: ' + a + ' + ' + b + ' = ' + (a + b) + ' and ' + c + ' × ' + e + ' = ' + c * e + '.', 'Now ' + (a + b) + ' − ? = ' + c * e + ', so ? = ' + (a + b) + ' − ' + c * e + ' = ' + q + '.'];
      bad = [a + b + c * e, c * e, a + b, q + e];
    } else if (t === 'fromsym') { // a − ? = ▲ ÷ b
      b = r.int(3, 8); x = b * r.int(4, 9); a = r.int(24, 45); q = a - x / b; L = [a + ' − ? = ▲ ÷ ' + b, '▲ = ' + x];
      ste = ['Replace ▲ with ' + x + ': ' + x + ' ÷ ' + b + ' = ' + x / b + '.', 'Now ' + a + ' − ? = ' + x / b + ', so ? = ' + a + ' − ' + x / b + ' = ' + q + '.'];
      bad = [x / b, a + x / b, x - a, a - b];
    } else if (t === 'twostep') { // a × ? − b = ▲ + c
      a = r.int(3, 8); q = r.int(6, 14); b = r.int(5, 20); y = a * q - b; c = r.int(4, 15); x = y - c; if (x < 4) return null; L = [a + ' × ? − ' + b + ' = ▲ + ' + c, '▲ = ' + x];
      ste = ['Replace ▲ with ' + x + ': the right side is ' + x + ' + ' + c + ' = ' + y + '.', 'Now ' + a + ' × ? − ' + b + ' = ' + y + '. Undo the subtraction: ' + a + ' × ? = ' + y + ' + ' + b + ' = ' + a * q + '.', 'Undo the multiplication: ? = ' + a * q + ' ÷ ' + a + ' = ' + q + '.'];
      bad = [(y - b) / a, y / a, a * q, y, q + a];
    } else if (t === 'prodsym') { // ? = ◆ × a − ▲ ; ◆ = ▲ + b ; ▲ = c
      c = r.int(5, 12); b = r.int(3, 9); a = r.int(3, 6); y = c + b; q = y * a - c; L = ['? = ◆ × ' + a + ' − ▲', '◆ = ▲ + ' + b, '▲ = ' + c];
      ste = ['Start with the symbol you know: ▲ = ' + c + '.', 'Then ◆ = ' + c + ' + ' + b + ' = ' + y + '.', 'Multiply before subtracting: ? = ' + y + ' × ' + a + ' − ' + c + ' = ' + y * a + ' − ' + c + ' = ' + q + '.'];
      bad = [y * a, y * a + c, y * (a - c), c * a - c, c * a + b];
    } else if (t === 'divsym') { // ? ÷ a = ▲ − b ; ▲ × c = e
      a = r.int(3, 7); x = r.int(11, 19); c = r.int(3, 6); b = r.int(3, x - 5); q = a * (x - b); L = ['? ÷ ' + a + ' = ▲ − ' + b, '▲ × ' + c + ' = ' + x * c];
      ste = ['Find ▲ first: ▲ = ' + x * c + ' ÷ ' + c + ' = ' + x + '.', 'The right side is ' + x + ' − ' + b + ' = ' + (x - b) + ', so ? ÷ ' + a + ' = ' + (x - b) + '.', 'Undo the division: ? = ' + (x - b) + ' × ' + a + ' = ' + q + '.'];
      bad = [x - b, (x - b) / a, a * x - b, a * (x + b), a * x];
    } else if (t === 'group') { // (? + a) × b = c × e
      b = r.int(3, 6); c = b * r.int(2, 4); e = r.int(4, 9); a = r.int(2, 9); q = c * e / b - a; L = ['(? + ' + a + ') × ' + b + ' = ' + c + ' × ' + e];
      ste = ['Work out the right side: ' + c + ' × ' + e + ' = ' + c * e + '.', 'So (? + ' + a + ') × ' + b + ' = ' + c * e + ', which means ? + ' + a + ' = ' + c * e + ' ÷ ' + b + ' = ' + c * e / b + '.', '? = ' + c * e / b + ' − ' + a + ' = ' + q + '.'];
      bad = [c * e / b, c * e / b + a, (c * e - a) / b, c * e - a * b, c * e - a];
    } else if (t === 'linked') { // ▲ = ◆ × a ; ◆ = ▲ − b ; ? = ▲ + ◆
      a = r.int(3, 6); y = r.int(4, 12); x = a * y; b = x - y; q = x + y; L = ['▲ = ' + a + ' × ◆', '◆ = ▲ − ' + b, '? = ▲ + ◆'];
      ste = ['▲ is ' + a + ' groups of ◆, and the second line says ▲ is also ' + b + ' more than ◆.', 'So the extra ' + (a - 1) + ' groups of ◆ must equal ' + b + ': ◆ = ' + b + ' ÷ ' + (a - 1) + ' = ' + y + '.', '▲ = ' + a + ' × ' + y + ' = ' + x + ', and ? = ' + x + ' + ' + y + ' = ' + q + '.'];
      bad = [x, b, y, x - y, a * b, b + a];
    } else if (t === 'sumdiff') { // ◆ + ▲ = s ; ◆ − ▲ = d ; ? = ◆ × ▲
      x = r.int(4, 11); y = x + r.int(2, 8); q = x * y; L = ['◆ + ▲ = ' + (x + y), '◆ − ▲ = ' + (y - x), '? = ◆ × ▲'];
      ste = ['◆ and ▲ add to ' + (x + y) + ', and ◆ is ' + (y - x) + ' larger.', 'Take away the extra ' + (y - x) + ': ' + (x + y) + ' − ' + (y - x) + ' = ' + 2 * x + '. Split that in half: ▲ = ' + x + ', so ◆ = ' + x + ' + ' + (y - x) + ' = ' + y + '.', '? = ' + y + ' × ' + x + ' = ' + q + '.'];
      bad = [(x + y) * (y - x), x + y, y * y, x * x, (x + 1) * (y - 1), 2 * x];
    } else if (t === 'bothsides') { // a × ? = ? + b
      a = r.int(4, 9); q = r.int(6, 15); b = (a - 1) * q; L = [a + ' × ? = ? + ' + b];
      ste = ['The left side is ' + a + ' copies of the mystery number. The right side is 1 copy plus ' + b + '.', 'Take 1 copy from each side: ' + (a - 1) + ' × ? = ' + b + '.', '? = ' + b + ' ÷ ' + (a - 1) + ' = ' + q + '.'];
      bad = [b / a, b / (a + 1), q + 1, b - a, q - 2, Math.round(b / a)];
    } else if (t === 'bothsides2') { // a × ? − b = c × ? + e
      c = r.int(2, 4); a = c + r.int(2, 5); q = r.int(6, 14); b = r.int(3, 15); e = (a - c) * q - b; if (e < 2) return null; L = [a + ' × ? − ' + b + ' = ' + c + ' × ? + ' + e];
      ste = ['Take ' + c + ' copies of ? from each side: ' + (a - c) + ' × ? − ' + b + ' = ' + e + '.', 'Add ' + b + ' to each side: ' + (a - c) + ' × ? = ' + (e + b) + '.', 'Divide: ? = ' + (e + b) + ' ÷ ' + (a - c) + ' = ' + q + '.'];
      bad = [(e - b) / (a - c), (e + b) / (a + c), e / (a - c), (e + b) / a, q + 2, e + b];
    } else { // triple: ▲ + ▲ + ◆ = s ; ▲ = ◆ + d ; ? = ◆ × k − ▲
      y = r.int(6, 14); b = r.int(2, 7); x = y + b; a = r.int(3, 5); q = y * a - x; if (q < 3) return null; L = ['▲ + ▲ + ◆ = ' + (2 * x + y), '▲ = ◆ + ' + b, '? = ◆ × ' + a + ' − ▲'];
      ste = ['Each ▲ is ◆ plus ' + b + ', so ▲ + ▲ + ◆ is three ◆s plus ' + 2 * b + '.', 'Three ◆s = ' + (2 * x + y) + ' − ' + 2 * b + ' = ' + 3 * y + ', so ◆ = ' + y + ' and ▲ = ' + y + ' + ' + b + ' = ' + x + '.', '? = ' + y + ' × ' + a + ' − ' + x + ' = ' + y * a + ' − ' + x + ' = ' + q + '.'];
      bad = [y * a + x, x * a - y, y * a, y * a - y, x];
    }
    if (q < 1 || q % 1) return null;
    var eqs = L.map(parseEq), sol = solvable(eqs, { '?': q }), main = eqs.filter(function (e) { return e.vars.indexOf('?') >= 0; })[0];
    if (!sol) return null;
    function why(v) {
      var w = copy(sol); w['?'] = v; var known = ['▲', '◆'].filter(function (s) { return main.vars.indexOf(s) >= 0; }).map(function (s) { return s + ' = ' + sol[s]; }).join(' and ');
      var l = main.L(w), rr = main.R(w);
      return 'Substitute it: ' + (known ? 'with ' + known + ', ' : '') + 'putting ' + fmt(v) + ' in for ? makes the left side of “' + main.src + '” equal ' + fmt(l) + ' and the right side equal ' + fmt(rr) + '. They do not match.';
    }
    var opts = numOpts(r, q, bad.filter(function (v) { return v % 1 === 0 && v > 0; }).map(function (v) { return [v, why(v)]; }), { nozero: true, pad: why, step: q > 40 ? 2 : 1, right: 'Substituting ' + q + ' for ? makes every equation true.' });
    return {
      prompt: 'Which number should replace the question mark so that every equation is true?',
      stem: '<div class="eqs">' + L.map(function (l) { return '<div>' + esc(l).replace(/\?/g, '<b class="q">?</b>').replace(/▲/g, '<span class="sy t">▲</span>').replace(/◆/g, '<span class="sy n">◆</span>') + '</div>'; }).join('') + '</div>',
      con: { balance: 'one', minusboth: 'one', group: 'one', linked: 'linked', sumdiff: 'linked', triple: 'linked', bothsides: 'both', bothsides2: 'both' }[t] || 'sub', sig: 'np' + L.join(';'), opts: opts, rule: 'Both sides of each equals sign must have the same value.', steps: ste,
      verify: function () {
        var good = opts.filter(function (o) { return solvable(eqs, { '?': o.v }); });
        return good.length === 1 && good[0].ok ? '' : 'equations accept ' + good.length + ' options';
      }
    };
  }

  /* ---- Number series ---- */
  /* Independent solver: fits a library of patterns to the visible numbers only. */
  function seriesPredictions(s) {
    var n = s.length, out = [], df = [], i;
    for (i = 1; i < n; i++) df.push(s[i] - s[i - 1]);
    function all(a, f) { return a.every(f); }
    function push(v) { if (isFinite(v)) out.push(v); }
    var L = s[n - 1];
    if (all(df, function (x) { return eq(x, df[0]); })) push(L + df[0]);
    if (all(s, function (x, j) { return !j || eq(x / s[j - 1], s[1] / s[0]); })) push(L * s[1] / s[0]);
    var d2 = df.slice(1).map(function (x, j) { return x - df[j]; });
    if (d2.length >= 3 && all(d2, function (x) { return eq(x, d2[0]); })) push(L + df[df.length - 1] + d2[0]);
    if (d2.length >= 4) { var d3 = d2.slice(1).map(function (x, j) { return x - d2[j]; }); if (all(d3, function (x) { return eq(x, d3[0]); })) push(L + df[df.length - 1] + d2[d2.length - 1] + d3[0]); }
    var m = (s[2] - s[1]) / (s[1] - s[0]), k = s[1] - m * s[0];
    if (n >= 4 && all(df, function (_, j) { return eq(m * s[j] + k, s[j + 1]); })) push(m * L + k);
    var c = s[2] - s[1] - s[0];
    if (n >= 5 && all(s.slice(2), function (x, j) { return eq(x, s[j] + s[j + 1] + c); })) push(L + s[n - 2] + c);
    [2, 3].forEach(function (p) { // repeating cycle of p operations, each an add or a multiply
      if (df.length < 2 * p) return;
      var ph = df.length % p, preds = [null];
      for (var q = 0; q < p; q++) {
        var idx = []; for (i = q; i < df.length; i += p) idx.push(i);
        var add = all(idx, function (j) { return eq(df[j], df[q]); }), mul = all(idx, function (j) { return eq(s[j + 1] / s[j], s[q + 1] / s[q]); });
        if (!add && !mul) return;
        if (q === ph) preds = [add ? L + df[q] : null, mul ? L * s[q + 1] / s[q] : null];
      }
      preds.forEach(function (v) { if (v !== null) push(v); });
    });
    if (n >= 6) { // two series woven together
      var sub = [[], []]; s.forEach(function (x, j) { sub[j % 2].push(x); });
      var fits = sub.map(function (t) {
        var o = [], q = t.length, a = t[1] - t[0], g = t[1] / t[0];
        if (all(t, function (x, j) { return !j || eq(x - t[j - 1], a); })) o.push(t[q - 1] + a);
        if (all(t, function (x, j) { return !j || eq(x / t[j - 1], g); })) o.push(t[q - 1] * g);
        return o;
      });
      if (fits[0].length && fits[1].length) fits[n % 2].forEach(push);
    }
    return out;
  }
  function genNS(r, d) {
    var T = { 1: ['grow', 'alt', 'weave'], 2: ['weave', 'altmul', 'recur', 'grow', 'shrink', 'dec'], 3: ['cycle3', 'fib', 'weavemix', 'recur', 'altmul', 'third'] }[d];
    var t = r.pick(T), s = [], i, ans, rule, steps, bad = [], a, b, c, k, n;
    function jumps(z) { return z.slice(1).map(function (x, j) { return tight(x - z[j]); }).join(', '); }
    if (t === 'grow' || t === 'shrink') {
      a = r.int(2, 9); b = r.int(2, 5); n = 6; s = [t === 'grow' ? r.int(2, 15) : r.int(140, 200)]; var g = t === 'grow' ? 1 : -1;
      for (i = 0; i < n; i++) s.push(s[i] + g * (a + b * i));
      rule = 'The jump gets ' + b + ' bigger each time.';
      bad = [[s[n - 1] + g * (a + b * (n - 2)), 'This repeats the last jump. The jumps are not constant; each one is ' + b + ' bigger than the one before.'], [s[n - 1] + g * (a + b * n), 'This skips ahead one jump size.'], [s[n - 1] - g * (a + b * (n - 1)), 'This moves in the wrong direction.']];
      ans = s.pop(); steps = ['Write the jumps between neighbors: ' + jumps(s) + '.', 'The jumps are not equal, but each one is ' + b + ' larger than the one before it.', 'The next jump is ' + tight(ans - s[n - 1]) + ', and ' + s[n - 1] + ' ' + sgn(ans - s[n - 1]) + ' = ' + ans + '.'];
    } else if (t === 'alt') {
      a = r.int(7, 16); b = r.int(2, a - 3); n = r.pick([6, 7]); s = [r.int(5, 30)];
      for (i = 0; i < n; i++) s.push(s[i] + (i % 2 ? -b : a));
      ans = s.pop(); rule = 'The pattern alternates: +' + a + ', −' + b + '.';
      var nx = ans - s[n - 1];
      bad = [[s[n - 1] + (nx > 0 ? -b : a), 'This uses the other half of the pattern. The jump just before the blank was already ' + tight(nx > 0 ? -b : a) + '.'], [s[n - 1] + (nx > 0 ? b : -a), 'This mixes up the two jump sizes.'], [s[n - 1] + a - b, 'This does both steps at once, which lands two places ahead.']];
      steps = ['Write the jumps: ' + jumps(s) + '.', 'Two jumps take turns: +' + a + ' and −' + b + '.', 'The last jump shown was ' + tight(s[n - 1] - s[n - 2]) + ', so the next one is ' + tight(nx) + ': ' + s[n - 1] + ' ' + sgn(nx) + ' = ' + ans + '.'];
    } else if (t === 'weave' || t === 'weavemix') {
      a = r.int(3, 9); b = r.int(2, 9) * (r.chance(.5) ? -1 : 1); n = 7; var u = r.int(2, 14), v = b < 0 ? r.int(40, 60) : r.int(20, 40), mu = t === 'weavemix' ? r.pick([2, 3]) : 0;
      if (mu) { u = r.int(2, 4); }
      for (i = 0; i < 4; i++) { s.push(mu ? u * Math.pow(mu, i) : u + a * i); s.push(v + b * i); }
      if (r.chance(.4)) { s = s.slice(1); s.push(mu ? u * Math.pow(mu, 4) : u + a * 4); }
      ans = s[7]; s = s.slice(0, 7);
      var mine = [s[1], s[3], s[5]], other = [s[0], s[2], s[4], s[6]], mineMul = mu && eq(mine[1] / mine[0], mu) && !eq(mine[2] - mine[1], mine[1] - mine[0]);
      var myRule = mineMul ? '×' + mu : tight(mine[1] - mine[0]), oRule = mu && !mineMul ? '×' + mu : tight(other[1] - other[0]);
      rule = 'Two series are woven together: one goes ' + myRule + ', the other goes ' + oRule + '.';
      bad = [[mu && !mineMul ? s[6] * mu : s[6] + other[1] - other[0], 'This continues the wrong series. The blank belongs with ' + mine.join(', ') + ', not with ' + other.join(', ') + '.'], [s[6] + s[6] - s[5], 'This repeats the last jump, as if this were a single series.'], [mine[2], 'This repeats the last number of the series instead of taking the next step.'], [mine[2] - (ans - mine[2]), 'This takes the step in the wrong direction.'], [s[6] + ans - mine[2], 'This applies the right step to the wrong number. Start from ' + mine[2] + ', not ' + s[6] + '.']];
      steps = ['The numbers jump up and down with no steady change, so try every other number.', 'First, third, fifth, seventh: ' + other.join(', ') + ' (' + oRule + ' each time). Second, fourth, sixth: ' + mine.join(', ') + ' (' + myRule + ' each time).', 'The blank is the eighth number, so it continues ' + mine.join(', ') + ' → ' + fmt(ans) + '.'];
    } else if (t === 'altmul') {
      k = r.pick([2, 3]); a = r.int(2, 9) * (r.chance(.6) ? -1 : 1); s = [r.int(k === 3 ? 5 : 6, 12)]; n = k === 3 ? 5 : 6; var mf = r.chance(.5);
      for (i = 0; i < n; i++) s.push((i % 2 === 0) === mf ? s[i] * k : s[i] + a);
      ans = s.pop(); if (Math.min.apply(null, s) < 2 || ans > 1500) return null;
      var wasMul = ((n - 1) % 2 === 0) === mf, la = s[n - 1]; // operation used to reach the answer
      rule = 'The pattern alternates ×' + k + ' and ' + tight(a) + '.';
      bad = [[wasMul ? la + a : la * k, 'This uses the other operation. The step just before the blank was already ' + (wasMul ? tight(a) : '×' + k) + '.'], [wasMul ? la * (k + 1) : la - a, wasMul ? 'This multiplies by ' + (k + 1) + ' instead of ' + k + '.' : 'This moves ' + Math.abs(a) + ' in the wrong direction.'], [la * k + a, 'This does both steps at once.'], [la + la - s[n - 2], 'This repeats the last jump. The jumps change because one step is multiplication.']];
      steps = ['The jumps (' + jumps(s) + ') do not make a simple pattern, so look for multiplication.', 'Two operations take turns: ×' + k + ' and ' + tight(a) + '. For example, ' + s[0] + ' → ' + s[1] + ' → ' + s[2] + '.', 'The next step is ' + (wasMul ? '×' + k + ': ' + la + ' × ' + k : tight(a) + ': ' + la + ' ' + sgn(a)) + ' = ' + ans + '.'];
    } else if (t === 'recur') {
      k = r.pick([2, 2, 3]); a = r.int(1, 6) * (r.chance(.5) ? -1 : 1); s = [r.int(3, 9)]; n = k === 3 ? 4 : 5;
      for (i = 0; i < n; i++) s.push(s[i] * k + a);
      ans = s.pop(); if (Math.min.apply(null, s) < 1 || s[1] <= s[0] || ans > 1500) return null; var l2 = s[n - 1];
      rule = 'Each number is the one before it ×' + k + ', then ' + tight(a) + '.';
      bad = [[l2 * k, 'This multiplies by ' + k + ' but leaves out ' + tight(a) + '.'], [l2 * k - a, 'This multiplies correctly but then moves ' + Math.abs(a) + ' in the wrong direction.'], [l2 + l2 - s[n - 2], 'This repeats the last jump, but the jumps grow each time.'], [(l2 + a) * k, 'This does the two steps in the wrong order.']];
      steps = ['The jumps are ' + jumps(s) + '. Each jump is ' + k + ' times the one before, which is a sign of multiplying by ' + k + '.', 'Test ×' + k + ': ' + s[0] + ' × ' + k + ' = ' + s[0] * k + ', but the next number is ' + s[1] + ', so there is also ' + tight(a) + '. Check: ' + s[1] + ' × ' + k + ' ' + sgn(a) + ' = ' + s[2] + '.', l2 + ' × ' + k + ' ' + sgn(a) + ' = ' + ans + '.'];
    } else if (t === 'dec') {
      a = r.pick([0.25, 0.75, 1.25, 1.5]); b = r.pick([0.5, 0.25]); s = [r.int(2, 9) + r.pick([0, 0.5])]; n = 6;
      if (r.chance(.5)) { // alternating decimals
        a = r.pick([1.5, 2.5, 2.25]); b = r.pick([0.5, 0.75, 1]); for (i = 0; i < n; i++) s.push(s[i] + (i % 2 ? -b : a));
        ans = s.pop(); rule = 'The pattern alternates +' + a + ' and −' + b + '.';
        bad = [[s[5] + a, 'This uses +' + a + ' again, but the jump before the blank was already +' + a + '.'], [s[5] + b, 'This moves ' + b + ' in the wrong direction.'], [s[5] - a, 'This mixes up the two jump sizes.']];
        steps = ['Write the jumps: ' + jumps(s) + '.', 'Two jumps take turns: +' + a + ' and −' + b + '.', 'Next is −' + b + ': ' + fmt(s[5]) + ' − ' + b + ' = ' + fmt(ans) + '.'];
        if (Math.min.apply(null, s.concat(ans)) <= 0) return null;
      } else {
        for (i = 0; i < n; i++) s.push(s[i] + a + b * i);
        ans = s.pop(); rule = 'The jump gets ' + b + ' bigger each time.';
        bad = [[s[5] + a + b * 4, 'This repeats the last jump instead of making it ' + b + ' bigger.'], [s[5] + a + b * 6, 'This skips ahead one jump size.'], [s[5] + a, 'This goes back to the first jump size.']];
        steps = ['Write the jumps: ' + jumps(s) + '.', 'Each jump is ' + b + ' larger than the last.', 'The next jump is ' + tight(ans - s[5]) + ': ' + fmt(s[5]) + ' + ' + fmt(ans - s[5]) + ' = ' + fmt(ans) + '.'];
      }
    } else if (t === 'cycle3') {
      a = r.int(3, 9); b = r.int(2, 8); c = r.int(4, 12); var cyc = r.shuffle([a, -b, c]); if (a === c) return null; s = [r.int(8, 25)]; n = r.pick([7, 8]);
      for (i = 0; i < n; i++) s.push(s[i] + cyc[i % 3]);
      ans = s.pop(); if (Math.min.apply(null, s) < 1) return null; var ph = (n - 1) % 3;
      rule = 'Three jumps repeat: ' + cyc.map(tight).join(', ') + '.';
      bad = [[s[n - 1] + cyc[(ph + 1) % 3], 'This uses the wrong step of the three-step cycle (' + tight(cyc[(ph + 1) % 3]) + ').'], [s[n - 1] + cyc[(ph + 2) % 3], 'This repeats the jump that was just used (' + tight(cyc[(ph + 2) % 3]) + ').'], [s[n - 1] - cyc[ph], 'This takes the right-sized step in the wrong direction.']];
      steps = ['Write the jumps: ' + jumps(s) + '.', 'Look for a repeat. The jumps come in groups of three: ' + cyc.map(tight).join(', ') + '.', 'After ' + (n - 1) + ' jumps, the next one is number ' + (ph + 1) + ' in the cycle, ' + tight(cyc[ph]) + ': ' + s[n - 1] + ' ' + sgn(cyc[ph]) + ' = ' + ans + '.'];
    } else if (t === 'fib') {
      a = r.pick([0, 0, 1, 2, -1]); s = [r.int(2, 6), r.int(3, 9)]; n = 6; if (s[0] === s[1]) return null;
      while (s.length < n + 1) s.push(s[s.length - 1] + s[s.length - 2] + a);
      ans = s.pop(); rule = 'Add the two numbers before it' + (a ? ', then ' + tight(a) : '') + '.';
      bad = [[s[5] + s[5] - s[4], 'This repeats the last jump, but the jumps keep changing.'], [2 * s[5], 'This doubles the last number instead of adding the last two.'], [s[5] + s[4] + (a ? 0 : 1), a ? 'This adds the last two numbers but leaves out ' + tight(a) + '.' : 'Adding ' + s[4] + ' and ' + s[5] + ' does not give this total.'], [s[5] + s[3], 'This adds the wrong pair. Use the two numbers right before the blank.']];
      steps = ['The jumps (' + jumps(s) + ') are not steady, but they look like the series itself. That suggests adding earlier terms.', 'Check: ' + s[0] + ' + ' + s[1] + (a ? ' ' + sgn(a) : '') + ' = ' + s[2] + ', and ' + s[1] + ' + ' + s[2] + (a ? ' ' + sgn(a) : '') + ' = ' + s[3] + '.', s[4] + ' + ' + s[5] + (a ? ' ' + sgn(a) : '') + ' = ' + ans + '.'];
    } else { // third: jumps that double
      k = 2; a = r.int(2, 5); s = [r.int(3, 20)]; n = 5; for (i = 0; i < n; i++) s.push(s[i] + a * Math.pow(k, i));
      ans = s.pop(); rule = 'Each jump is double the one before it.';
      bad = [[s[4] + a * 8, 'This repeats the last jump instead of doubling it.'], [s[4] + a * 8 + a, 'This adds ' + a + ' to the last jump instead of doubling the jump.'], [s[4] * 2, 'This doubles the last number. It is the jump that doubles, not the number.'], [s[4] + a * 12, 'This increases the jump by the same amount as last time. The jumps multiply rather than add.']];
      steps = ['Write the jumps: ' + jumps(s) + '.', 'Each jump is twice the one before.', 'The next jump is +' + a * 16 + ': ' + s[4] + ' + ' + a * 16 + ' = ' + ans + '.'];
    }
    var pred = seriesPredictions(s);
    if (ans <= 0) return null;
    var opts = numOpts(r, ans, bad, { avoid: pred.filter(function (p) { return !eq(p, ans); }), step: decimals(ans) ? 0.5 : (ans > 60 ? 3 : 1), right: 'It continues the pattern: ' + rule.charAt(0).toLowerCase() + rule.slice(1), pad: function (v) { return 'From ' + fmt(s[s.length - 1]) + ' this would be a jump of ' + tight(v - s[s.length - 1]) + ', which does not fit the pattern.'; } });
    return {
      prompt: 'Which number comes next in the series?',
      stem: '<div class="series">' + s.map(function (x) { return '<span>' + fmt(x) + '</span>'; }).join('') + '<span class="q">?</span></div>',
      con: { shrink: 'grow', weavemix: 'weave' }[t] || t, sig: 'ns' + s.join(','), opts: opts, rule: rule, steps: steps,
      verify: function () {
        if (!pred.some(function (p) { return eq(p, ans); })) return 'answer not reached by solver';
        return opts.some(function (o) { return !o.ok && pred.some(function (p) { return eq(p, o.v); }); }) ? 'second pattern fits' : '';
      }
    };
  }

  /* =====================================================================
     NONVERBAL
     ===================================================================== */
  var CHAIN = ['triangle', 'square', 'pentagon', 'hexagon'], FCYC = ['white', 'gray', 'navy'];
  var DIRS = ['arrow', 'chevron', 'half', 'trapezoid', 'ell', 'flag', 'wedge'], CHIRAL = ['ell', 'flag', 'wedge'];
  function nm(s) { return F.SHAPES[s].name; }
  function fl(s) { return F.FNAME[s]; }

  /* ---- Figure matrix checker ----
     For each part of the figure, list every change that turns box X into box Y, then
     apply those changes to box Z. An option is "defensible" if all its parts are reachable. */
  function chainStep(s, k) { var i = CHAIN.indexOf(s); return i < 0 ? null : CHAIN[i + k] || null; }
  var SHAPE_OPS = (function () {
    var one = [function (f, Y) { return f; }], ops = [];
    [-2, -1, 1, 2].forEach(function (k) { one.push(function (s) { return chainStep(s, k); }); });
    ops.push(function (o, i) { return i ? [i, o] : null; });
    one.forEach(function (a) { one.forEach(function (b) { ops.push(function (o, i) { return [a(o), i && b(i)]; }); }); });
    ops.push(function (o, i, Y) { return [Y.o, i]; }, function (o, i, Y) { return [o, Y.i]; }, function (o, i, Y) { return [Y.o, Y.i]; });
    ops.push(function (o) { return [o, o]; }, function (o, i) { return i ? [i, i] : null; });
    return ops;
  })();
  var FILL_OPS = (function () {
    function cyc(k) { return function (s) { var i = FCYC.indexOf(s); return i < 0 ? (k ? null : s) : FCYC[(i + k) % 3]; }; }
    var one = [cyc(0), cyc(1), cyc(2)], ops = [function (a, b) { return [b, a]; }];
    one.forEach(function (p) { one.forEach(function (q) { ops.push(function (a, b) { return [p(a), q(b)]; }); }); });
    ops.push(function (a, b, Y) { return [Y.of, b]; }, function (a, b, Y) { return [a, Y.inf]; }, function (a, b, Y) { return [Y.of, Y.inf]; });
    ops.push(function (a) { return [a, a]; }, function (a, b) { return [b, b]; });
    one.slice(1).forEach(function (q) { ops.push(function (a, b, Y) { return [Y.of, q(b)]; }, function (a, b, Y) { return [q(a), Y.inf]; }); });
    return ops;
  })();
  var POSE_OPS = [0, 45, 90, 135, 180, 225, 270, 315].map(function (g) { return function (t, m) { return [t + g, m]; }; })
    .concat([function (t, m) { return [-t, !m]; }, function (t, m) { return [180 - t, !m]; }]);
  function fits(X, Y, Z, W) { // is W a defensible answer to "X is to Y as Z is to W"?
    var ok;
    ok = SHAPE_OPS.some(function (g) { var a = g(X.o, X.i, Y), b; if (!a || a[0] !== Y.o || (a[1] || null) !== (Y.i || null)) return false; b = g(Z.o, Z.i, Y); return b && b[0] === W.o && (b[1] || null) === (W.i || null); });
    if (!ok) return false;
    ok = FILL_OPS.some(function (g) {
      var a = g(X.of, X.inf, Y), b; if (!a || a[0] !== Y.of || (Y.i && a[1] !== Y.inf)) return false;
      b = g(Z.of, Z.inf, Y); return b && b[0] === W.of && (!W.i || b[1] === W.inf);
    });
    if (!ok) return false;
    ok = POSE_OPS.some(function (g) { var a = g(X.rot, X.flip), b = g(Z.rot, Z.flip); return F.pose(Y.o, a[0], a[1]) === F.pose(Y.o, Y.rot, Y.flip) && F.pose(W.o, b[0], b[1]) === F.pose(W.o, W.rot, W.flip); });
    if (!ok) return false;
    if (!(X.big === Y.big ? W.big === Z.big : (W.big !== Z.big || W.big === Y.big))) return false;
    if (!(W.n - Z.n === Y.n - X.n || (X.n && Z.n * Y.n / X.n === W.n) || W.n === Y.n)) return false;
    if (!X.n || !Y.n || !Z.n || !W.n) return true;
    var mv = F.mod(Y.side - X.side, 4), LR = [0, 3, 2, 1], UD = [2, 1, 0, 3];
    return W.side === F.mod(Z.side + mv, 4) || W.side === Y.side || (LR[X.side] === Y.side && LR[Z.side] === W.side) || (UD[X.side] === Y.side && UD[Z.side] === W.side);
  }

  function matrixHtml(cells) {
    return '<div class="matrix">' + cells.map(function (c) { return '<div class="cell">' + c + '</div>'; }).join('') + '<div class="cell ask" aria-label="Missing box">?</div></div>';
  }
  var TURN = { 45: '45° (an eighth turn) clockwise', 90: '90° (a quarter turn) clockwise', 135: '135° clockwise', 180: '180° (a half turn)', 270: '90° (a quarter turn) counterclockwise', 315: '45° (an eighth turn) counterclockwise', 225: '135° counterclockwise' };

  function genFM(r, d) { return r.next() < (d === 1 ? .2 : .3) ? fmGrid(r, d) : fmShape(r, d); }

  function fmShape(r, d) {
    var nested = r.chance(.5), A, C, ops = [], menu, need = d === 1 ? 2 : d === 2 ? r.pick([2, 3]) : r.pick([3, 3, 4]);
    var fA = r.pick(['white', 'gray', 'navy', 'stripe']), n1 = r.int(0, 4), n2 = r.int(0, 4), big = r.chance(.6);
    if (nested) {
      var os = r.sample(['triangle', 'square', 'pentagon', 'hexagon', 'circle'], 4);
      A = { o: os[0], of: fA, rot: 0, flip: false, big: big, i: os[1], inf: r.pick(['white', 'gray', 'navy', 'stripe']), n: n1, side: r.int(0, 3) };
      C = { o: os[2], of: A.of, rot: 0, flip: false, big: big, i: os[3], inf: A.inf, n: n2, side: r.int(0, 3) };
      if (r.chance(.4)) { C.of = r.pick(['white', 'gray', 'navy', 'stripe']); C.inf = r.pick(['white', 'gray', 'navy', 'stripe']); }
      menu = ['swapShape', 'swapFill', 'more', 'innerFill', 'outerFill', 'dots', 'move', 'size'];
    } else {
      var od = r.sample(DIRS, 2);
      A = { o: od[0], of: fA, rot: r.pick([0, 45, 90, 135, 180, 225, 270, 315]), flip: r.chance(.3), big: big, i: null, inf: null, n: n1, side: r.int(0, 3) };
      C = { o: od[1], of: r.chance(.5) ? fA : r.pick(['white', 'gray', 'navy', 'stripe']), rot: r.pick([0, 45, 90, 135, 180, 225, 270, 315]), flip: r.chance(.3), big: big, i: null, inf: null, n: n2, side: r.int(0, 3) };
      menu = ['turn', 'turn', 'mirror', 'outerFill', 'dots', 'move', 'size'];
    }
    var used = {};
    if (!nested) add(r.chance(.75) ? 'turn' : 'mirror'); else add(r.pick(['swapShape', 'swapFill', 'more']));
    r.shuffle(menu).forEach(function (m) { if (ops.length < need) add(m); });
    if (ops.length < 2) return null;
    function add(m) {
      var grp = { turn: 'p', mirror: 'p', swapShape: 's', more: 's', swapFill: 'f', innerFill: 'f', outerFill: 'f', dots: 'n', move: 'v', size: 'z' }[m];
      if (used[grp]) return; var o = null, g, to, k;
      if (m === 'turn') {
        g = r.pick(d === 1 ? [90, 180, 270] : [45, 90, 135, 180, 225, 270, 315]);
        o = { say: 'the shape turns ' + TURN[g], f: function (x) { x.rot = F.mod(x.rot + g, 360); }, miss: [['it does not turn the shape', function (x) { x.rot = C.rot; x.flip = C.flip; }]] };
        [360 - g, g + 90, g + 180, g + 45].forEach(function (h) { h = F.mod(h, 360); if (h && h !== g) o.miss.push(['it turns the shape ' + TURN[h] + ' instead of ' + TURN[g], function (x) { x.rot = F.mod(C.rot + h, 360); x.flip = C.flip; }]); });
      } else if (m === 'mirror') {
        if (CHIRAL.indexOf(A.o) < 0 || CHIRAL.indexOf(C.o) < 0) return; var hz = r.chance(.6);
        o = { say: hz ? 'the shape flips left to right, like a mirror image' : 'the shape flips upside down, top to bottom', f: function (x) { x.rot = F.mod(hz ? -x.rot : 180 - x.rot, 360); x.flip = !x.flip; }, miss: [['it leaves the shape unflipped', function (x) { x.rot = C.rot; x.flip = C.flip; }], ['it turns the shape instead of making a mirror image', function (x) { x.rot = F.mod(C.rot + 180, 360); x.flip = C.flip; }], ['it turns the shape a quarter turn instead of making a mirror image', function (x) { x.rot = F.mod(C.rot + 90, 360); x.flip = C.flip; }], ['it flips the shape in the wrong direction', function (x) { x.rot = F.mod(hz ? 180 - C.rot : -C.rot, 360); x.flip = !C.flip; }]] };
      } else if (m === 'swapShape') {
        o = { say: 'the inside and outside shapes trade places', f: function (x) { var t = x.o; x.o = x.i; x.i = t; }, miss: [['the inside and outside shapes have not traded places', function (x) { x.o = C.o; x.i = C.i; }], ['it uses the same shape inside and outside', function (x) { x.i = x.o; }]] };
      } else if (m === 'more') {
        k = r.pick([1, 1, -1]); if (!chainStep(A.o, k) || !chainStep(C.o, k)) return; var inn = r.chance(.35) && chainStep(A.i, -k) && chainStep(C.i, -k);
        o = { say: 'the outside shape ' + (k > 0 ? 'gains' : 'loses') + ' one side' + (inn ? ' while the inside shape ' + (k > 0 ? 'loses' : 'gains') + ' one side' : ''), f: function (x) { x.o = chainStep(x.o, k); if (inn) x.i = chainStep(x.i, -k); }, miss: [['the outside shape has the same number of sides as before', function (x) { x.o = C.o; }], ['the outside shape changes by the wrong number of sides', function (x) { x.o = chainStep(C.o, -k) || chainStep(C.o, 2 * k) || C.o; }]] };
        if (inn) o.miss.push(['the inside shape has not changed', function (x) { x.i = C.i; }]);
      } else if (m === 'swapFill') {
        if (A.of === A.inf || C.of === C.inf) return;
        o = { say: 'the inside and outside shading trade places', f: function (x) { var t = x.of; x.of = x.inf; x.inf = t; }, miss: [['the shading has not traded places', function (x) { x.of = C.of; x.inf = C.inf; }], ['only one part of the shading is right', function (x) { x.of = r.pick(['white', 'gray', 'navy', 'stripe'].filter(function (z) { return z !== C.inf && z !== C.of; })); }]] };
      } else if (m === 'innerFill' || m === 'outerFill') {
        var key = m === 'innerFill' ? 'inf' : 'of', wh = nested ? (m === 'innerFill' ? 'inside' : 'outside') + ' shape' : 'shape'; C[key] = A[key];
        to = r.pick(['white', 'gray', 'navy', 'stripe'].filter(function (z) { return z !== A[key]; }));
        o = { say: 'the ' + wh + ' changes from ' + fl(A[key]) + ' to ' + fl(to), f: function (x) { x[key] = to; }, miss: [['the ' + wh + ' is still ' + fl(A[key]), function (x) { x[key] = A[key]; }]] };
        ['white', 'gray', 'navy', 'stripe'].forEach(function (z) { if (z !== A[key] && z !== to) o.miss.push(['the ' + wh + ' is ' + fl(z) + ' instead of ' + fl(to), function (x) { x[key] = z; }]); });
      } else if (m === 'dots') {
        k = r.pick([1, 2, -1, -2]); if (k > 0) { A.n = Math.max(1, A.n); C.n = Math.max(1, C.n); } else { A.n = Math.max(1 - k, A.n); C.n = Math.max(1 - k, C.n); } if (A.n === C.n) C.n++;
        o = { say: (k > 0 ? 'you gain ' : 'you lose ') + F.plural(Math.abs(k), 'dot'), f: function (x) { x.n += k; }, miss: [['the number of dots has not changed', function (x) { x.n = C.n; }], ['the number of dots changes the wrong way', function (x) { x.n = Math.max(0, C.n - k); }], ['the number of dots is off by one', function (x) { x.n = C.n + k + 1; }]] };
      } else if (m === 'move') {
        A.n = Math.max(1, A.n); C.n = Math.max(1, C.n); k = r.pick([1, 2, 3]); var w = ['', 'one side clockwise', 'to the opposite side', 'one side counterclockwise'];
        o = { say: 'the dots move ' + w[k], f: function (x) { x.side = F.mod(x.side + k, 4); }, miss: [['the dots have not moved', function (x) { x.side = C.side; }]] };
        [1, 2, 3].forEach(function (h) { if (h !== k) o.miss.push(['the dots move ' + w[h] + ' instead of ' + w[k], function (x) { x.side = F.mod(C.side + h, 4); }]); });
      } else if (m === 'size') { o = { say: big ? 'the figure shrinks' : 'the figure grows', f: function (x) { x.big = !x.big; }, miss: [['the figure is still ' + (big ? 'large' : 'small'), function (x) { x.big = C.big; }]] }; }
      if (o) { used[grp] = 1; o.m = m; ops.push(o); }
    }
    function run(x) { var y = copy(x); ops.forEach(function (o) { o.f(y); }); return y; }
    var B = run(A), D = run(C);
    if (![A, B, C, D].every(F.legible)) return null;
    if (new Set([A, B, C, D].map(F.shapeSig)).size < 4) return null;
    var pool = [];
    ops.forEach(function (o, i) {
      o.miss.forEach(function (ms) {
        pool.push([ms[1], cap(ms[0]) + '.', 1]);
        ops.forEach(function (o2, j) { if (j > i) o2.miss.forEach(function (m2) { pool.push([function (x) { ms[1](x); m2[1](x); }, cap(ms[0]) + ', and ' + m2[0] + '.', 2]); }); });
      });
    });
    if (nested) pool.push([function (x) { x.o = B.o; }, 'It borrows the outside shape from the top row. The bottom row has its own shapes.', 1]);
    else pool.push([function (x) { x.o = B.o; }, 'It borrows the shape from the top row. The bottom row should keep its own shape.', 1]);
    var opts = [{ f: D, ok: true, why: 'Every part of the change matches: ' + ops.map(function (o) { return o.say; }).join('; ') + '.' }], seen = {}; seen[F.shapeSig(D)] = 1;
    var ones = r.shuffle(pool.filter(function (p) { return p[2] === 1; })), twos = r.shuffle(pool.filter(function (p) { return p[2] === 2; }));
    var order = ones.slice(0, 5).concat(twos.slice(0, 6), ones.slice(5), twos.slice(6)); if (d > 1) order = ones.slice(0, 3).concat(twos.slice(0, 2), ones.slice(3), twos.slice(2));
    order.forEach(function (p) {
      if (opts.length >= 5) return; var x = copy(D); p[0](x); var s = F.shapeSig(x);
      if (seen[s] || !F.legible(x) || fits(A, B, C, x) || fits(A, C, B, x)) return;
      seen[s] = 1; opts.push({ f: x, ok: false, why: p[1] });
    });
    opts.forEach(function (o) { o.h = F.drawShape(o.f); o.k = F.shapeSig(o.f); });
    var says = ops.map(function (o) { return o.say; });
    return {
      prompt: 'Study the relationship between the top two boxes. Which option completes the matrix?', big: true,
      stem: matrixHtml([A, B, C].map(F.drawShape)), con: (ops.filter(function (o) { return /^(turn|mirror|swapShape|swapFill|more)$/.test(o.m); })[0] || { m: 'parts' }).m, sig: 'fm' + [A, B, C].map(F.shapeSig).join('>'), opts: opts, optFig: true,
      rule: 'From left to right, ' + says.join('; ') + '.',
      steps: ['Compare the top two boxes one part at a time: shape, shading, direction, size, and dots.', says.length + ' things change: ' + says.map(function (s, i) { return '(' + (i + 1) + ') ' + s; }).join('; ') + '. Everything else stays the same.', 'Make the same ' + says.length + ' changes to the bottom-left box. ' + (says.length > 2 ? 'Use one change at a time to cross out options, instead of holding the whole picture in your head.' : 'Check both changes before you choose; most wrong options get only one of them right.')],
      verify: function () {
        if (!fits(A, B, C, D)) return 'answer not reached by checker';
        return opts.some(function (o) { return !o.ok && (fits(A, B, C, o.f) || fits(A, C, B, o.f)); }) ? 'second option defensible' : '';
      }
    };
  }

  function recolor(g, on) { return { n: g.n, c: on ? g.c.map(function (v) { return v === 'white' ? 'navy' : v === 'navy' ? 'white' : v; }) : g.c.slice() }; }
  function gridFits(X, Y, Z, W) {
    for (var q = 0; q < 8; q++) for (var c = 0; c < 2; c++)
      if (F.gridSig(recolor(F.gridMap(X, q), c)) === F.gridSig(Y) && F.gridSig(recolor(F.gridMap(Z, q), c)) === F.gridSig(W)) return true;
    return false;
  }
  function fmGrid(r, d) {
    var three = r.chance(.6), n = three ? 3 : 2;
    function mk() {
      var c = [], i;
      if (three) { var k = r.int(3, 5), on = r.sample([0, 1, 2, 3, 4, 5, 6, 7, 8], k); for (i = 0; i < 9; i++) c.push(on.indexOf(i) >= 0 ? 'navy' : 'white'); if (d > 1 && r.chance(.5)) { var w = c.map(function (v, j) { return v === 'white' ? j : -1; }).filter(function (j) { return j >= 0; }); c[r.pick(w)] = 'gray'; } }
      else c = r.shuffle(['white', 'gray', 'navy', 'stripe']);
      return { n: n, c: c };
    }
    var A = mk(), C = mk(), q = r.pick(d === 1 ? [1, 2, 3, 4, 5] : [1, 3, 4, 5, 6, 7]), rc = d > 1 && r.chance(d === 2 ? .35 : .65) ? 1 : 0;
    function free(g) { return new Set([0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { return F.gridSig(F.gridMap(g, k)); })).size === 8; }
    if (!free(A) || !free(C)) return null;
    var B = recolor(F.gridMap(A, q), rc), D = recolor(F.gridMap(C, q), rc);
    if (new Set([A, B, C, D].map(F.gridSig)).size < 4) return null;
    var say = 'the whole grid ' + F.DIH[q].say + (rc ? ', and dark and white tiles trade colors' : '');
    var opts = [{ f: D, ok: true, why: 'Every tile lands where the rule sends it: ' + say + '.' }], seen = {}; seen[F.gridSig(D)] = 1;
    var pool = []; [0, 1, 2, 3, 4, 5, 6, 7].forEach(function (k) { [0, 1].forEach(function (c) { if (c !== rc && !rc) return; if (k !== q || c !== rc) pool.push([k, c]); }); });
    if (rc) pool = r.shuffle(pool.filter(function (p) { return p[1] === 1; })).slice(0, 2).concat([[q, 0]], r.shuffle(pool.filter(function (p) { return p[0] !== q; })));
    else pool = r.shuffle(pool);
    pool.forEach(function (p) {
      if (opts.length >= 5) return; var x = recolor(F.gridMap(C, p[0]), p[1]), s = F.gridSig(x);
      if (seen[s] || gridFits(A, B, C, x) || gridFits(A, C, B, x)) return; seen[s] = 1;
      var w = p[0] === q ? 'The tiles are in the right places, but the dark and white tiles have not traded colors.' : 'Here the grid ' + F.DIH[p[0]].say + '. In the top row it ' + F.DIH[q].say + '.' + (p[1] !== rc ? ' The color trade is missing too.' : '');
      opts.push({ f: x, ok: false, why: w });
    });
    opts.forEach(function (o) { o.h = F.drawGrid(o.f); o.k = F.gridSig(o.f); });
    return {
      prompt: 'Study the relationship between the top two boxes. Which option completes the matrix?', big: true,
      stem: matrixHtml([A, B, C].map(F.drawGrid)), con: 'grid', sig: 'fg' + [A, B, C].map(F.gridSig).join('>'), opts: opts, optFig: true,
      rule: 'From left to right, ' + say + '.',
      steps: ['Pick one tile that is easy to follow, such as a corner, and find where it goes in the second box. Then check it with a second tile.', 'Both tiles agree on one rule: ' + say + '.', 'Send the corners of the bottom-left grid to their new places first. That usually rules out most options. Then check the remaining tiles.'],
      verify: function () {
        if (!gridFits(A, B, C, D)) return 'answer not reached by checker';
        return opts.some(function (o) { return !o.ok && (gridFits(A, B, C, o.f) || gridFits(A, C, B, o.f)); }) ? 'second option defensible' : '';
      }
    };
  }

  /* ---- Paper folding ---- */
  var LINES = [];
  [2, 4, 6].forEach(function (c) { LINES.push([1, 0, c], [0, 1, c]); });
  [4, 8, 12].forEach(function (c) { LINES.push([1, 1, c]); });
  [-4, 0, 4].forEach(function (c) { LINES.push([1, -1, c]); });
  function lineSay(L) {
    var h = L.b === 0 ? (L.a > 0 ? 'the right part over to the left' : 'the left part over to the right') : L.a === 0 ? (L.b > 0 ? 'the bottom part up' : 'the top part down') :
      L.a > 0 ? (L.b > 0 ? 'the bottom-right corner up and to the left' : 'the top-right corner down and to the left') : (L.b > 0 ? 'the bottom-left corner up and to the right' : 'the top-left corner down and to the right');
    return h;
  }
  function foldForward(folds, p) { folds.forEach(function (L) { if (F.sd(L, p) > 1e-7) p = F.reflect(L, p); }); return p; }
  function holeKey(h) {
    function n(v) { return (Math.round(v * 100) / 100 + 0).toFixed(2).replace('-0.00', '0.00'); }
    return h.v ? h.v.map(function (p) { return n(p[0]) + '_' + n(p[1]); }).sort().join('/') : n(h.p[0]) + '_' + n(h.p[1]);
  }
  function setKey(hs) { return hs.map(holeKey).sort().join(' '); }
  function mapHole(h, f) { return { p: f(h.p), v: h.v ? h.v.map(f) : null }; }
  function genPF(r, d) {
    var nf = d === 1 ? r.pick([1, 2]) : d === 2 ? 2 : r.pick([2, 3, 3]), np = d === 1 ? (nf === 1 ? r.pick([2, 3]) : 1) : d === 2 ? r.pick([1, 2]) : r.pick([1, 2]);
    var orient = d >= 2 && r.chance(d === 2 ? .3 : .45), RAD = orient ? 0.62 : 0.42;
    var sil = [[0, 0], [8, 0], [8, 8], [0, 8]], sils = [sil], folds = [], layers = [{ pg: sil, back: false }], states = [], i;
    for (i = 0; i < nf; i++) {
      var c = [];
      LINES.forEach(function (l) {
        [1, -1].forEach(function (s) {
          var L = { a: l[0] * s, b: l[1] * s, c: l[2] * s }, mv = F.clip(sil, L, true), st = F.clip(sil, L, false);
          if (mv.length < 3 || st.length < 3 || F.area(mv) < 7 || F.area(st) < 7) return;
          var fl = mv.map(function (p) { return F.reflect(L, p); });
          if (fl.every(function (p) { return F.depth(st, p) > -1e-6; })) c.push({ L: L, mv: mv, st: st, fl: fl });
        });
      });
      if (!c.length) return null;
      var ch = r.pick(c), top = [], stay = [];
      layers.forEach(function (y) {
        var a = F.clip(y.pg, ch.L, false), b = F.clip(y.pg, ch.L, true);
        if (a.length > 2 && F.area(a) > .01) stay.push({ pg: a, back: y.back });
        if (b.length > 2 && F.area(b) > .01) top.unshift({ pg: b.map(function (p) { return F.reflect(ch.L, p); }), back: !y.back });
      });
      layers = stay.concat(top); sil = ch.st; sils.push(sil); folds.push(ch.L);
      states.push({ layers: layers, ghost: ch.mv, flap: ch.fl });
    }
    /* punches: on a half-unit lattice, clear of every edge and crease */
    var spots = [];
    for (var gx = .5; gx < 8; gx += .5) for (var gy = .5; gy < 8; gy += .5) if (F.depth(sil, [gx, gy]) > RAD + .25) spots.push([gx, gy]);
    if (spots.length < np + 1) return null;
    var pts = r.sample(spots, np);
    var punch = pts.map(function (p) {
      if (!orient) return { p: p, v: null };
      var g = r.pick([0, 90, 180, 270]) * Math.PI / 180;
      return { p: p, v: [[0, -.62], [.5, .5], [-.5, .5]].map(function (q) { return [p[0] + q[0] * Math.cos(g) - q[1] * Math.sin(g), p[1] + q[0] * Math.sin(g) + q[1] * Math.cos(g)]; }) };
    });
    /* backward: unfold, newest fold first */
    var hs = punch.slice(), stages = [hs], bad = false, notes = [];
    for (i = nf - 1; i >= 0; i--) {
      var nx = [], twins = 0;
      hs.forEach(function (h) {
        nx.push(h); var m = mapHole(h, function (p) { return F.reflect(folds[i], p); }), dep = F.depth(sils[i], m.p);
        if (dep > RAD + .12) { nx.push(m); twins++; } else if (dep > -RAD - .12) bad = true;
      });
      notes.push({ from: hs.length, to: nx.length, twins: twins, L: folds[i] }); hs = nx; stages.push(hs);
    }
    if (bad || hs.length < 2 || hs.length > 10 || hs.length === np) return null;
    function clear(H) {
      return H.every(function (h, a) { return h.p[0] > RAD + .1 && h.p[0] < 7.9 - RAD && h.p[1] > RAD + .1 && h.p[1] < 7.9 - RAD && H.every(function (g, b) { return a === b || Math.hypot(h.p[0] - g.p[0], h.p[1] - g.p[1]) > 2 * RAD + .1; }); });
    }
    if (!clear(hs)) return null;
    var key = setKey(hs), pool = [];
    function put(H, why) { pool.push([H, why]); }
    var firstUnf = stages[1], last = notes[notes.length - 1];
    if (nf > 1) { put(stages[nf - 1], 'This stops one unfold too early. The first fold still has to be opened, and it adds more holes.'); put(firstUnf, 'This opens only the last fold. Every fold has to be undone.'); }
    put(punch, 'This shows only the punch itself. The punch went through more than one layer, so there must be more holes.');
    [['turned a quarter turn', function (p) { return [8 - p[1], p[0]]; }], ['turned upside down', function (p) { return [8 - p[0], 8 - p[1]]; }], ['flipped left to right', function (p) { return [8 - p[0], p[1]]; }], ['flipped top to bottom', function (p) { return [p[0], 8 - p[1]]; }], ['flipped across a diagonal', function (p) { return [p[1], p[0]]; }]].forEach(function (t) {
      put(hs.map(function (h) { return mapHole(h, t[1]); }), 'The number of holes is right, but the whole pattern has been ' + t[0] + '. Check it against where the punch was made: that spot must have a hole.');
    });
    /* copied instead of mirrored across the first crease */
    (function () {
      var base = stages[nf - 1], L = folds[0], out = base.slice();
      base.forEach(function (h) {
        var m = F.reflect(L, h.p); if (F.depth(sils[0], m) < 0) return; var nrm = L.a * L.a + L.b * L.b, shift = L.a === 0 || L.b === 0 ? 4 : null; if (shift === null || Math.abs(L.c) !== 4) return;
        var dx = L.a / Math.sqrt(nrm) * 4, dy = L.b / Math.sqrt(nrm) * 4; out.push(mapHole(h, function (p) { return [p[0] + dx, p[1] + dy]; }));
      });
      if (out.length > base.length) put(out, 'The new holes were slid across instead of mirrored. When paper unfolds, a hole near the crease has a twin equally near the crease on the other side.');
    })();
    hs.forEach(function (h, j) {
      if (hs.length > 2) put(hs.filter(function (_, k) { return k !== j; }), 'One hole is missing. Count the layers under each punch: every layer gets its own hole.');
      if (h.p[0] !== pts[0][0] || h.p[1] !== pts[0][1]) [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].forEach(function (s) {
        put(hs.map(function (g, k) { return k === j ? mapHole(g, function (p) { return [p[0] + s[0], p[1] + s[1]]; }) : g; }), 'One hole is in the wrong place. Each hole must be the same distance from the crease as its twin.');
      });
      if (orient) put(hs.map(function (g, k) { return k === j ? mapHole(g, function (p) { return [2 * g.p[0] - p[0], 2 * g.p[1] - p[1]]; }) : g; }), 'The holes are in the right places, but one triangle points the wrong way. Mirroring across a crease also flips the direction of the shape.');
    });
    if (orient) put(hs.map(function (h) { var q = punch[0]; return { p: h.p, v: q.v.map(function (p) { return [p[0] - q.p[0] + h.p[0], p[1] - q.p[1] + h.p[1]]; }) }; }), 'The holes are in the right places, but the triangles all point the same way. Each unfold is a mirror image, so direction flips too.');
    var opts = [{ H: hs, ok: true, why: 'Folding this sheet the same way brings every hole exactly to the punch.' }], seen = {}, counts = {}; seen[key] = 1;
    function visible(H) { // must look clearly different from each option already chosen
      return opts.every(function (o) { return o.H.length !== H.length || H.some(function (h) { return !o.H.some(function (g) { return Math.hypot(g.p[0] - h.p[0], g.p[1] - h.p[1]) < .7 && holeKey(g) === holeKey(h); }); }); });
    }
    function group(w) { return w.slice(0, 18); }
    r.shuffle(pool).forEach(function (p) {
      if (opts.length >= 5) return; var s = setKey(p[0]), g = group(p[1]);
      if (seen[s] || counts[g] >= (g.indexOf('The number of hole') === 0 ? 2 : 1) || !clear(p[0]) || !visible(p[0])) return; seen[s] = 1; counts[g] = (counts[g] || 0) + 1; opts.push({ H: p[0], ok: false, why: p[1] });
    });
    opts.forEach(function (o) { o.h = F.drawSheet(o.H); o.k = setKey(o.H); });
    var panels = states.map(function (s, k) { return '<figure>' + F.drawFold(s, null, 'Fold ' + (k + 1) + ': fold ' + lineSay(folds[k])) + '<figcaption>Fold ' + (k + 1) + '</figcaption></figure>'; });
    panels.push('<figure>' + F.drawFold({ layers: layers }, punch, 'Folded paper with ' + F.plural(np, 'hole') + ' punched through all layers') + '<figcaption>Punch</figcaption></figure>');
    var steps = ['Work backward. The last fold made is the first one to open.'];
    notes.forEach(function (n, k) {
      steps.push((k === 0 ? 'Undo fold ' : 'Then undo fold ') + (nf - k) + ' (' + lineSay(n.L) + '). ' + (n.twins ? (n.twins === n.from ? (n.from === 1 ? 'The hole gets' : 'Each hole gets') + ' a mirror twin across that crease' : 'Only ' + F.plural(n.twins, 'hole') + ' went through the flap, so only ' + (n.twins === 1 ? 'that one gets' : 'those get') + ' a mirror twin') + ': ' + n.from + ' becomes ' + n.to + '.' : 'No hole went through that flap, so nothing is added.'));
    });
    steps.push('That makes ' + hs.length + ' holes in all.' + (orient ? ' Each mirror twin also points the mirrored way.' : ' Use the count to cross out options first, then check positions.'));
    return {
      prompt: 'The paper is folded as shown, and then holes are punched through all the layers. How will it look when it is unfolded?', big: true,
      stem: '<div class="folds">' + panels.join('<span class="then" aria-hidden="true">→</span>') + '</div>', con: nf === 1 ? 'one' : nf === 3 ? 'three' : orient ? 'shape' : folds.some(function (L) { return L.a && L.b; }) ? 'diagonal' : 'straight', sig: 'pf' + folds.map(function (L) { return [L.a, L.b, L.c].join(','); }).join(';') + '|' + setKey(punch), opts: opts, optFig: true,
      rule: 'Unfolding makes a mirror image of the holes across each crease, starting with the last fold.', steps: steps,
      verify: function () {
        /* forward: scan the open sheet and fold every lattice point */
        var tgt = {}, found = []; punch.forEach(function (h) { tgt[holeKey({ p: h.p })] = h; });
        for (var x = .25; x < 8; x += .25) for (var y = .25; y < 8; y += .25) if (tgt[holeKey({ p: foldForward(folds, [x, y]) })]) found.push(holeKey({ p: [x, y] }));
        function good(H) {
          if (H.map(function (h) { return holeKey({ p: h.p }); }).sort().join(' ') !== found.slice().sort().join(' ')) return false;
          return H.every(function (h) { return !h.v || holeKey({ p: h.p, v: h.v.map(function (p) { return foldForward(folds, p); }) }) === holeKey(tgt[holeKey({ p: foldForward(folds, h.p) })]); });
        }
        var g = opts.filter(function (o) { return good(o.H); });
        return g.length === 1 && g[0].ok ? '' : 'forward folding accepts ' + g.length + ' options';
      }
    };
  }

  /* ---- Figure classification ---- */
  function P(id, say, test, fail) { return { id: id, say: say, test: test, fail: fail }; }
  function sidesOf(s) { return s && s !== 'circle' && CHAIN.indexOf(s) >= 0 ? F.SHAPES[s].sides : null; }
  function has(f, z) { return f.of === z || (f.i && f.inf === z); }
  var SP = (function () { // properties of nested shape figures
    var L = [];
    function so(f) { return sidesOf(f.o); } function si(f) { return sidesOf(f.i); }
    ['white', 'gray', 'navy', 'stripe'].forEach(function (z) {
      L.push(P('of' + z, 'the outside shape is ' + fl(z), function (f) { return f.of === z; }, function (f) { return 'Its outside shape is ' + fl(f.of) + ', not ' + fl(z) + '.'; }));
      L.push(P('if' + z, 'the inside shape is ' + fl(z), function (f) { return f.inf === z; }, function (f) { return 'Its inside shape is ' + fl(f.inf) + ', not ' + fl(z) + '.'; }));
      L.push(P('no' + z, 'nothing is ' + fl(z), function (f) { return !has(f, z); }, function () { return 'It has a ' + fl(z) + ' part.'; }));
      L.push(P('has' + z, 'something is ' + fl(z), function (f) { return has(f, z); }, function () { return 'It has no ' + fl(z) + ' part.'; }));
    });
    CHAIN.concat('circle').forEach(function (s) {
      L.push(P('o=' + s, 'the outside shape is a ' + nm(s), function (f) { return f.o === s; }, function (f) { return 'Its outside shape is a ' + nm(f.o) + ', not a ' + nm(s) + '.'; }));
      L.push(P('i=' + s, 'the inside shape is a ' + nm(s), function (f) { return f.i === s; }, function (f) { return 'Its inside shape is a ' + nm(f.i) + ', not a ' + nm(s) + '.'; }));
      L.push(P('no=' + s, 'there is no ' + nm(s), function (f) { return f.o !== s && f.i !== s; }, function () { return 'It has a ' + nm(s) + '.'; }));
      L.push(P('h=' + s, 'there is a ' + nm(s), function (f) { return f.o === s || f.i === s; }, function () { return 'It has no ' + nm(s) + '.'; }));
    });
    L.push(P('same', 'the inside shape is a smaller copy of the outside shape', function (f) { return f.o === f.i; }, function (f) { return 'It has a ' + nm(f.i) + ' inside a ' + nm(f.o) + '. The two shapes do not match.'; }));
    L.push(P('feq', 'the inside and outside shapes have the same shading', function (f) { return f.of === f.inf; }, function (f) { return 'Its outside is ' + fl(f.of) + ' but its inside is ' + fl(f.inf) + '.'; }));
    L.push(P('fne', 'the inside and outside shapes have different shading', function (f) { return f.of !== f.inf; }, function (f) { return 'Its inside and outside are both ' + fl(f.of) + '.'; }));
    [-1, 0, 1].forEach(function (k) {
      L.push(P('d-o' + k, k ? 'there is one ' + (k > 0 ? 'more' : 'fewer') + ' dot than the outside shape has sides' : 'the number of dots equals the number of sides on the outside shape', function (f) { return so(f) && f.n === so(f) + k; }, function (f) { return 'It has ' + F.plural(f.n, 'dot') + ', and its outside shape has ' + (so(f) ? so(f) + ' sides' : 'no straight sides') + '.'; }));
      L.push(P('d-i' + k, k ? 'there is one ' + (k > 0 ? 'more' : 'fewer') + ' dot than the inside shape has sides' : 'the number of dots equals the number of sides on the inside shape', function (f) { return si(f) && f.n === si(f) + k; }, function (f) { return 'It has ' + F.plural(f.n, 'dot') + ', and its inside shape has ' + (si(f) ? si(f) + ' sides' : 'no straight sides') + '.'; }));
      if (k) L.push(P('i-o' + k, 'the inside shape has one ' + (k > 0 ? 'more' : 'fewer') + ' side than the outside shape', function (f) { return so(f) && si(f) && si(f) - so(f) === k; }, function (f) { return 'Its inside shape has ' + (si(f) || 0) + ' sides and its outside shape has ' + (so(f) || 0) + '.'; }));
    });
    [7, 8, 9, 10].forEach(function (t) { L.push(P('sum' + t, 'the sides of the two shapes add up to ' + t, function (f) { return so(f) && si(f) && so(f) + si(f) === t; }, function (f) { return 'Its shapes have ' + (so(f) || 0) + ' and ' + (si(f) || 0) + ' sides, which add up to ' + ((so(f) || 0) + (si(f) || 0)) + ', not ' + t + '.'; })); });
    for (var n = 0; n < 9; n++) (function (n) { L.push(P('n' + n, 'there ' + (n === 1 ? 'is ' : 'are ') + F.plural(n, 'dot'), function (f) { return f.n === n; }, function (f) { return 'It has ' + F.plural(f.n, 'dot') + ', not ' + n + '.'; })); })(n);
    L.push(P('even', 'the number of dots is even', function (f) { return f.n % 2 === 0; }, function (f) { return 'It has ' + F.plural(f.n, 'dot') + ', an odd number.'; }));
    L.push(P('odd', 'the number of dots is odd', function (f) { return f.n % 2 === 1; }, function (f) { return 'It has ' + F.plural(f.n, 'dot') + ', an even number.'; }));
    [0, 1, 2, 3].forEach(function (s) { L.push(P('s' + s, 'the dots are ' + F.SIDE[s] + ' the shape', function (f) { return !f.n || f.side === s; }, function (f) { return 'Its dots are ' + F.SIDE[f.side] + ' the shape.'; })); });
    L.push(P('big', 'the shape is large', function (f) { return f.big; }, function () { return 'It is small.'; }), P('small', 'the shape is small', function (f) { return !f.big; }, function () { return 'It is large.'; }));
    return L;
  })();
  var AP = (function () { // arrow and dots
    var L = SP.filter(function (p) { return /^(of|n\d|even|odd|s\d|big|small|no(white|gray|navy|stripe)$)/.test(p.id); });
    var rel = ['toward the dots', 'so that the dots are a quarter turn clockwise from its tip', 'directly away from the dots', 'so that the dots are a quarter turn counterclockwise from its tip'];
    [0, 1, 2, 3].forEach(function (k) { L.push(P('rel' + k, 'the arrow points ' + rel[k], function (f) { return F.mod(f.side - f.rot / 90, 4) === k; }, function (f) { return 'Its arrow points ' + rel[F.mod(f.side - f.rot / 90, 4)] + '.'; })); });
    ['up', 'right', 'down', 'left'].forEach(function (w, k) { L.push(P('dir' + k, 'the arrow points ' + w, function (f) { return f.rot === k * 90; }, function (f) { return 'Its arrow points ' + ['up', 'right', 'down', 'left'][f.rot / 90] + '.'; })); });
    return L;
  })();
  function wk(w) { return w.p.filter(Boolean).length; }
  function runs(w) { var c = 0, n = w.p.length; for (var i = 0; i < n; i++) if (w.p[i] && !w.p[(i + 1) % n]) c++; return c; }
  var WP = (function () { // sector wheels
    var L = [];
    [[1, 2, 'one half'], [1, 3, 'one third'], [2, 3, 'two thirds'], [1, 4, 'one fourth'], [3, 4, 'three fourths']].forEach(function (q) {
      L.push(P('fr' + q[0] + q[1], 'exactly ' + q[2] + ' of the circle is shaded', function (w) { return wk(w) * q[1] === w.p.length * q[0]; }, function (w) { return 'It has ' + wk(w) + ' of ' + w.p.length + ' parts shaded, which is not ' + q[2] + '.'; }));
    });
    L.push(P('run1', 'the shaded parts are all next to each other', function (w) { return runs(w) === 1; }, function () { return 'Its shaded parts are split up by white parts.'; }));
    L.push(P('sep', 'no two shaded parts touch along an edge', function (w) { return wk(w) >= 2 && runs(w) === wk(w); }, function () { return 'Some of its shaded parts share an edge.'; }));
    [1, 2].forEach(function (k) { L.push(P('df' + k, 'there ' + (k === 1 ? 'is' : 'are') + ' exactly ' + k + ' more white part' + (k > 1 ? 's' : '') + ' than shaded parts', function (w) { return w.p.length - 2 * wk(w) === k; }, function (w) { return 'It has ' + (w.p.length - wk(w)) + ' white and ' + wk(w) + ' shaded, a difference of ' + Math.abs(w.p.length - 2 * wk(w)) + (w.p.length < 2 * wk(w) ? ' the other way' : '') + '.'; })); });
    for (var n = 1; n < 13; n++) (function (n) {
      L.push(P('wn' + n, 'the circle has ' + n + ' parts', function (w) { return w.p.length === n; }, function (w) { return 'It has ' + w.p.length + ' parts.'; }));
      L.push(P('wk' + n, F.plural(n, 'part') + (n > 1 ? ' are' : ' is') + ' shaded', function (w) { return wk(w) === n; }, function (w) { return 'It has ' + wk(w) + ' shaded.'; }));
      L.push(P('wu' + n, F.plural(n, 'part') + (n > 1 ? ' are' : ' is') + ' white', function (w) { return w.p.length - wk(w) === n; }, function (w) { return 'It has ' + (w.p.length - wk(w)) + ' white.'; }));
    })(n);
    L.push(P('ne', 'even number of parts', function (w) { return w.p.length % 2 === 0; }, function () { return ''; }), P('no', 'odd number of parts', function (w) { return w.p.length % 2 === 1; }, function () { return ''; }),
      P('ke', 'even number shaded', function (w) { return wk(w) % 2 === 0; }, function () { return ''; }), P('ko', 'odd number shaded', function (w) { return wk(w) % 2 === 1; }, function () { return ''; }),
      P('lt', 'less than half shaded', function (w) { return 2 * wk(w) < w.p.length; }, function () { return ''; }), P('gt', 'more than half shaded', function (w) { return 2 * wk(w) > w.p.length; }, function () { return ''; }));
    return L;
  })();
  function gc(g) { return g.c.filter(function (v) { return v === 'navy'; }).length; }
  var GP = (function () { // tile grids
    var L = [], s = [['sv', 4, 'the left side is a mirror image of the right side', 'Its left and right sides are not mirror images.'], ['sh', 5, 'the top is a mirror image of the bottom', 'Its top and bottom are not mirror images.'], ['sd', 6, 'it is a mirror image across the diagonal from top left to bottom right', 'It does not match when you fold it along the diagonal from top left to bottom right.'], ['sa', 7, 'it is a mirror image across the diagonal from top right to bottom left', 'It does not match when you fold it along the diagonal from top right to bottom left.'], ['s2', 2, 'it looks exactly the same when turned upside down (a half turn)', 'It looks different after a half turn.'], ['s4', 1, 'it looks the same after a quarter turn', 'It looks different after a quarter turn.']];
    s.forEach(function (q) { L.push(P(q[0], q[2], function (g) { return F.gridSig(F.gridMap(g, q[1])) === F.gridSig(g); }, function (g) { // name one tile that breaks the symmetry
      var N = ['top-left', 'top-middle', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-middle', 'bottom-right'];
      for (var i = 0; i < 9; i++) { var t = F.DIH[q[1]].f(Math.floor(i / 3), i % 3, 2), j = t[0] * 3 + t[1]; if (g.c[i] !== g.c[j]) return q[3] + ' For example, its ' + N[i] + ' tile is ' + F.FNAME[g.c[i]] + ' but its ' + N[j] + ' tile is ' + F.FNAME[g.c[j]] + '.'; }
      return q[3];
    })); });
    for (var n = 0; n < 10; n++) (function (n) { L.push(P('gc' + n, F.plural(n, 'tile') + ' are dark', function (g) { return gc(g) === n; }, function (g) { return 'It has ' + gc(g) + ' dark tiles, not ' + n + '.'; })); })(n);
    L.push(P('ce1', 'the center tile is dark', function (g) { return g.c[4] === 'navy'; }, function () { return 'Its center tile is white.'; }), P('ce0', 'the center tile is white', function (g) { return g.c[4] === 'white'; }, function () { return 'Its center tile is dark.'; }));
    function cor(g) { return [0, 2, 6, 8].filter(function (i) { return g.c[i] === 'navy'; }).length; }
    for (n = 0; n < 5; n++) (function (n) { L.push(P('co' + n, 'exactly ' + F.plural(n, 'corner') + (n === 1 ? ' is' : ' are') + ' dark', function (g) { return cor(g) === n; }, function (g) { return 'It has ' + F.plural(cor(g), 'dark corner') + ', not ' + n + '.'; })); })(n);
    L.push(P('ge', 'even', function (g) { return gc(g) % 2 === 0; }, function () { return ''; }), P('go', 'odd', function (g) { return gc(g) % 2 === 1; }, function () { return ''; }));
    var lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    function hasLine(g) { return lines.some(function (l) { return l.every(function (i) { return g.c[i] === 'navy'; }); }); }
    L.push(P('l3', 'three dark tiles make a straight line', hasLine, function () { return 'No three of its dark tiles make a straight line.'; }), P('l0', 'no line', function (g) { return !hasLine(g); }, function () { return ''; }));
    return L;
  })();

  function genFC(r, d) {
    var fam = r.pick(d === 1 ? ['shape', 'shape', 'wheel', 'arrow'] : ['shape', 'shape', 'shape', 'arrow', 'wheel', 'grid', 'grid']), all, samp, mut, draw, sig, want;
    var FL = ['white', 'gray', 'navy', 'stripe'];
    if (fam === 'shape') {
      all = SP; draw = F.drawShape; sig = F.shapeSig;
      samp = function () { return { o: r.pick(CHAIN.concat('circle')), of: r.pick(FL), rot: 0, flip: false, big: r.chance(.75), i: r.pick(CHAIN.concat('circle')), inf: r.pick(FL), n: r.int(0, 7), side: r.int(0, 3) }; };
      mut = function (f) { var g = copy(f), m = r.int(0, 5); if (m < 2) g.n = Math.max(0, f.n + r.pick([-2, -1, 1, 2])); else if (m === 2) g.i = r.pick(CHAIN.concat('circle')); else if (m === 3) g.o = r.pick(CHAIN.concat('circle')); else if (m === 4) g.of = r.pick(FL); else g.inf = r.pick(FL); if (r.chance(.5)) { g.side = r.int(0, 3); } return g; };
      var z = r.pick(FL), z2 = r.pick(FL);
      want = r.pick({ 1: [['same'], ['of' + z, 'i=' + r.pick(CHAIN)], ['same', 'fne'], ['d-o0'], ['feq', 'even']], 2: [['d-o0'], ['d-i0'], ['i-o1'], ['i-o-1'], ['same', 'if' + z], ['d-o0', 'of' + z], ['i-o1', 'feq'], ['sum' + r.pick([8, 9])]], 3: [['d-o1'], ['d-o-1'], ['d-i1'], ['d-i-1'], ['d-o0', 'if' + z], ['d-i0', 'of' + z2], ['sum' + r.pick([7, 8, 9, 10]), 'of' + z], ['i-o1', 'odd'], ['d-o0', 'fne'], ['i-o-1', 'd-i0']] }[d]);
    } else if (fam === 'arrow') {
      all = AP; draw = F.drawShape; sig = F.shapeSig;
      samp = function () { return { o: 'arrow', of: r.pick(FL), rot: 90 * r.int(0, 3), flip: false, big: r.chance(.6), i: null, inf: null, n: r.int(1, 5), side: r.int(0, 3) }; };
      mut = function (f) { var g = copy(f), m = r.int(0, 3); if (m < 2) g.rot = 90 * r.int(0, 3); else if (m === 2) g.of = r.pick(FL); else g.n = r.int(1, 5); return g; };
      want = r.pick(d === 1 ? [['rel0'], ['rel2']] : [['rel1'], ['rel3'], ['rel0', 'odd'], ['rel2', 'even'], ['rel1', 'of' + r.pick(FL)]]);
    } else if (fam === 'wheel') {
      all = WP; draw = F.drawWheel; sig = function (w) { var n = w.p.length, b = w.p.map(function (x) { return x ? 1 : 0; }).join(''), o = []; for (var i = 0; i < n; i++) o.push(b.slice(i) + b.slice(0, i)); return n + ':' + o.sort()[0] + ':' + w.start; };
      samp = function (n) {
        n = n || r.pick([3, 4, 5, 6, 7, 8, 9, 10, 12]); var k = r.int(1, n - 1), p = [], i, md = r.int(0, 2);
        for (i = 0; i < n; i++) p.push(md === 0 ? i < k : false);
        if (md === 1) { var sp = r.shuffle(p.map(function (_, j) { return j; })); for (i = 0; i < k; i++) p[sp[i]] = true; }
        if (md === 2) { k = Math.min(k, Math.floor(n / 2)); for (i = 0; i < k; i++) p[i * 2] = true; }
        var t = r.int(0, n - 1); return { p: p.slice(t).concat(p.slice(0, t)), start: -90 };
      };
      mut = function (w) { var p = w.p.slice(), i = r.int(0, p.length - 1), j = r.int(0, p.length - 1); if (r.chance(.6)) p[i] = !p[i]; else { var t = p[i]; p[i] = p[j]; p[j] = t; } return { p: p, start: -90 }; };
      want = r.pick(d === 1 ? [['fr12'], ['fr13'], ['run1', 'fr12']] : d === 2 ? [['fr13'], ['fr23'], ['fr12', 'run1'], ['df1'], ['fr12', 'sep']] : [['df1', 'sep'], ['df2'], ['fr14', 'run1'], ['fr23', 'run1'], ['fr13', 'sep'], ['df1', 'run1'], ['fr34']]);
    } else {
      all = GP; draw = F.drawGrid; sig = F.gridSig;
      samp = function () { var c = [], q = r.int(0, 6), i; for (i = 0; i < 9; i++) c.push(r.chance(.45) ? 'navy' : 'white'); var g = { n: 3, c: c }; if (q > 1 && q < 7) { var h = F.gridMap(g, [0, 0, 2, 4, 5, 6, 7][q]); g.c = g.c.map(function (v, j) { return v === 'navy' || h.c[j] === 'navy' ? 'navy' : 'white'; }); } return g; };
      mut = function (g) { var c = g.c.slice(), i = r.int(0, 8); c[i] = c[i] === 'navy' ? 'white' : 'navy'; if (r.chance(.4)) { var j = r.int(0, 8); c[j] = c[j] === 'navy' ? 'white' : 'navy'; } return { n: 3, c: c }; };
      want = r.pick(d === 2 ? [['sv'], ['sh'], ['s2'], ['co2', 'ce1'], ['gc4', 'ce0']] : [['s2'], ['sd'], ['sa'], ['s2', 'ce0'], ['sv', 'gc5'], ['sd', 'ce1'], ['gc5', 'co2'], ['l3', 'co2']]);
    }
    var W = want.map(function (id) { return all.filter(function (p) { return p.id === id; })[0]; });
    if (W.some(function (x) { return !x; })) return null;
    function okFig(f) { return fam === 'shape' || fam === 'arrow' ? F.legible(f) && (f.o !== 'arrow' || f.n) : fam === 'wheel' ? wk(f) > 0 && wk(f) < f.p.length : gc(f) > 1 && gc(f) < 8; }
    function meets(f) { return W.every(function (p) { return p.test(f); }); }
    function find(test, src) { for (var i = 0; i < 1500; i++) { var f = src(); if (okFig(f) && test(f)) return f; } return null; }
    var ex = [], sg = {};
    for (var i = 0; i < 4; i++) { var f = find(function (x) { return meets(x) && !sg[sig(x)]; }, samp); if (!f) return null; sg[sig(f)] = 1; ex.push(f); }
    var ans = ex.pop();
    var shared = all.filter(function (p) { return ex.every(p.test); }); // everything the three really have in common
    if (!shared.every(function (p) { return p.test(ans); })) return null;
    var extra = shared.filter(function (p) { return want.indexOf(p.id) < 0 && !/^(no|h=|has|s\d|lt|gt|ge|go|ke|ko|l0|big|small)/.test(p.id); });
    if (extra.length > 2) return null;
    var opts = [{ f: ans, ok: true, why: 'It shares what all three figures have in common: ' + W.map(function (p) { return p.say; }).join(', and ') + '.' }], guard = 0;
    while (opts.length < 5 && guard++ < 60) {
      var bad = find(function (x) { return !meets(x) && !sg[sig(x)] && (W.length < 2 || W.some(function (p) { return p.test(x); })); }, function () { var b = find(meets, samp); return b ? mut(b) : samp(); });
      if (!bad) return null; sg[sig(bad)] = 1;
      var miss = W.filter(function (p) { return !p.test(bad); }), hit = W.filter(function (p) { return p.test(bad); });
      opts.push({ f: bad, ok: false, why: miss.map(function (p) { return p.fail(bad); }).join(' ') + (hit.length ? ' It does match the other part of the rule, which makes it tempting.' : '') });
    }
    if (opts.length < 5) return null;
    opts.forEach(function (o) { o.h = draw(o.f); o.k = sig(o.f); });
    var look = { shape: 'Compare the parts you can see (shapes, shading, size), then the parts you can count (dots, sides).', arrow: 'The arrows point in different directions, so direction alone is not the rule. Look at how the arrow and the dots are placed relative to each other.', wheel: 'The circles are cut into different numbers of parts, so compare fractions and position instead of just counting.', grid: 'Look at each grid as a whole. Test for symmetry, then count dark tiles and check the corners and center.' }[fam];
    return {
      prompt: 'The three figures on top are alike in some way. Which option belongs with them?', big: true,
      stem: '<div class="trio">' + ex.map(function (f) { return '<div class="cell">' + draw(f) + '</div>'; }).join('') + '</div>', con: fam === 'arrow' ? 'arrow' : fam === 'wheel' ? (/run|sep/.test(want.join()) ? 'arrange' : 'wheel') : fam === 'grid' ? (/^s/.test(want[0]) ? 'sym' : 'count') : /d-/.test(want.join()) ? 'dots' : /i-o|sum/.test(want.join()) ? 'sides' : 'match', sig: 'fc' + ex.map(sig).join('>'), opts: opts, optFig: true,
      rule: 'In every figure, ' + W.map(function (p) { return p.say; }).join(', and ') + '.',
      steps: [look, 'State the rule in a sentence that is true for all three: ' + W.map(function (p) { return p.say; }).join(', and ') + '. If an idea fails for even one figure, drop it.', 'Test each option against the full rule. ' + (W.length > 1 ? 'There are two parts here, and the wrong options usually pass only one of them.' : 'Only one option passes.')],
      verify: function () {
        var full = opts.filter(function (o) { return shared.every(function (p) { return p.test(o.f); }); });
        return full.length === 1 && full[0].ok ? '' : full.length + ' options share everything';
      }
    };
  }

  /* =====================================================================
     REGISTRY
     ===================================================================== */
  var T = GB.types = {
    va: { name: 'Verbal Analogies', bat: 'Verbal', full: 24, quick: 10, how: 'Work out how the first two words are connected. Then choose the word that makes the second pair connect in the same way.', tip: 'Say the link as a sentence, such as “a drought is a severe lack of rain,” and use the exact same sentence for the second pair. If two options seem to fit, make the sentence more specific.' },
    sc: { name: 'Sentence Completion', bat: 'Verbal', full: 20, quick: 10, how: 'Read the sentence and choose the word that best completes its meaning.', tip: 'Cover the options and predict your own word first. Look for signal words such as although, because, and rather than. They tell you whether the missing word agrees or contrasts.' },
    vc: { name: 'Verbal Classification', bat: 'Verbal', full: 20, quick: 10, how: 'Three words are alike in some way. Choose the word that belongs with them.', tip: 'Name the narrowest group that holds all three words. “Animals” is too wide if every word is a young animal.' },
    na: { name: 'Number Analogies', bat: 'Quantitative', full: 18, quick: 10, gen: genNA, how: 'Each pair of numbers follows the same rule. Find the rule and complete the last pair.', tip: 'A rule has to work for both complete pairs. If the change is different in each pair, the rule probably includes multiplying or dividing.' },
    np: { name: 'Number Puzzles', bat: 'Quantitative', full: 16, quick: 8, gen: genNP, how: 'Choose the number that replaces the question mark and makes every equation true. Each symbol stands for one number.', tip: 'Start with the equation that has only one unknown. Check your answer by putting it back into the first equation.' },
    ns: { name: 'Number Series', bat: 'Quantitative', full: 18, quick: 10, gen: genNS, how: 'The numbers follow a pattern. Choose the number that comes next.', tip: 'Write the jumps between neighbors. If they look random, check every other number, then look for multiplying.' },
    fm: { name: 'Figure Matrices', bat: 'Nonverbal', full: 22, quick: 10, gen: genFM, how: 'See how the top-left box changes into the top-right box. Make the same changes to the bottom-left box.', tip: 'Track one feature at a time: shape, shading, direction, size, dots. Use each feature to cross out options.' },
    pf: { name: 'Paper Folding', bat: 'Nonverbal', full: 16, quick: 8, gen: genPF, how: 'A square sheet is folded, then punched. The dashed outline shows where the paper was before each fold. Choose how it looks when it is opened again.', tip: 'Unfold in reverse order. Every hole gets a mirror twin across each crease, but only where the paper was more than one layer thick.' },
    fc: { name: 'Figure Classification', bat: 'Nonverbal', full: 22, quick: 10, gen: genFC, how: 'Three figures are alike in some way. Choose the figure that belongs with them.', tip: 'If the shapes and shading are all different, the rule is probably about counting or position, such as dots matching sides.' },
    rd: { name: 'Reading', bat: 'Achievement', full: 12, quick: 8, how: 'Read each short passage and choose the best answer. Every answer can be supported with words from the passage.', tip: 'Go back and find the line that proves your answer. An option can be true in real life and still be wrong if the passage does not say it.' },
    ma: { name: 'Mathematics', bat: 'Achievement', full: 12, quick: 8, how: 'Solve each multi-step problem and choose the best answer. Have scratch paper ready.', tip: 'Before you calculate, underline what the question asks for. Many wrong options are correct answers to an earlier step.' }
  };
  GB.order = ['va', 'sc', 'vc', 'na', 'np', 'ns', 'fm', 'pf', 'fc', 'rd', 'ma'];
  GB.batteries = ['Verbal', 'Quantitative', 'Nonverbal', 'Achievement'];
  GB.DIFF = ['', 'Medium', 'Hard', 'Very hard'];
  GB.bank = GB.bank || {};

  /* Read a hand-written bank row: [a, b, …stem parts, answer, why, wrong1, why1, … wrong4, why4, level] */
  function bankItem(t, k) {
    var q = GB.bank[t][k]; if (!q) return null;
    var it = { opts: [], optFig: false };
    if (t === 'rd') {
      var pas = GB.bank.passages[q.p];
      it.pre = '<div class="passage"><h2>' + esc(pas.title) + '</h2>' + pas.text.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
      it.stem = '<p class="ask-line">' + esc(q.q) + '</p>'; it.prompt = 'Read the passage. Then answer the question.'; it.d = q.d; it.rule = q.rule; it.steps = q.steps || []; it.passage = q.p;
      it.opts = q.o.map(function (o, i) { return { h: esc(o[0]), k: o[0], ok: i === 0, why: o[1] }; });
      return it;
    }
    var n = t === 'sc' ? 1 : 3, s = q.slice(0, n), rest = q.slice(n);
    it.opts.push({ h: esc(rest[0]), k: rest[0], ok: true, why: rest[1] });
    for (var i = 2; i < 10; i += 2) it.opts.push({ h: esc(rest[i]), k: rest[i], ok: false, why: rest[i + 1] });
    it.d = rest[10]; it.rule = rest[1];
    if (t === 'va') {
      it.prompt = 'Choose the word that makes the second pair connect the same way as the first pair.';
      it.stem = '<p class="ask-line">' + esc(cap(s[0])) + ' is to ' + esc(s[1]) + ' as ' + esc(s[2]) + ' is to <span class="blank"></span>.</p>';
      it.steps = ['Make a sentence that links ' + s[0] + ' and ' + s[1] + '.', 'Use the same sentence with ' + s[2] + '. The word that fits is ' + rest[0] + '.'];
    } else if (t === 'sc') {
      it.prompt = 'Choose the word that best completes the sentence.';
      it.stem = '<p class="ask-line">' + esc(s[0]).replace('___', '<span class="blank"></span>') + '</p>'; it.steps = [];
    } else {
      it.prompt = 'The three words are alike in some way. Which word belongs with them?';
      it.stem = '<div class="words">' + s.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>';
      it.steps = [];
    }
    return it;
  }

  /* ---------- the checker every question passes through before display ---------- */
  function audit(it, n) {
    if (!it || !it.opts || it.opts.length !== n) return 'wrong number of options';
    if (it.opts.filter(function (o) { return o.ok; }).length !== 1) return 'must have exactly one answer';
    var k = {}; for (var i = 0; i < n; i++) { var o = it.opts[i]; if (!o.k || k[o.k] || !o.h || !o.why) return 'duplicate or empty option'; k[o.k] = 1; }
    if (/undefined|NaN|Infinity|\[object/.test(JSON.stringify([it.stem, it.pre, it.rule, it.steps, it.opts.map(function (o) { return [o.h, o.why]; })]))) return 'malformed text';
    return it.verify ? it.verify() : '';
  }
  GB.audit = audit;
  GB.stats = { made: 0, rejected: 0 };

  /* Facts about a hand-written row: difficulty, level (11 or 12) and concept. */
  function rowD(t, k) { var q = GB.bank[t][k]; return t === 'rd' ? q.d : q[t === 'sc' ? 11 : 13]; }
  function rowL(t, k) { var q = GB.bank[t][k]; return t === 'rd' ? GB.bank.passages[q.p].lv || 12 : (t === 'sc' && q[12]) || 12; }
  function rowC(t, k) { var q = GB.bank[t][k]; return t + '.' + ((t === 'rd' ? q.con : t === 'sc' ? q[13] : '') || GB.tag[t][k]); }

  /* ref = {t:type, s:seed, d:difficulty, k:row in the written bank (only in results saved by older versions; every new question is generated), l:11 for Level 11, g:3 for the larger set of word groups}.
     The same ref always rebuilds the same question, so saved results can show it again. */
  GB.build = function (ref) {
    var t = T[ref.t], n = ref.t === 'rd' || ref.t === 'ma' ? 4 : 5, gen = ref.k === undefined ? t && (t.gen || t.vgen) : null, it, att, r;
    var psg = t && t.pgen && ref.k === undefined; // a question about a generated passage
    if (!t || (!gen && !psg && (t.gen || !GB.bank[ref.t][ref.k]))) return null;
    if (psg) {
      it = t.pgen(ref); if (audit(it, n)) { GB.stats.rejected++; return null; } r = RNG(hash(ref.s >>> 0, 7)); it.con = ref.t + '.' + it.con;
    } else if (gen) {
      for (att = 0; att < 3000; att++) {
        r = RNG(hash(ref.s >>> 0, att)); it = gen(r, ref.d, ref.l === 11 ? 11 : 12, ref.g);
        var bad = audit(it, n); if (!bad) break; if (it) GB.stats.rejected++; it = null;
      }
      if (!it) return null;
      it.d = ref.d; it.con = ref.t + '.' + it.con;
    } else {
      r = RNG(hash(ref.s >>> 0, 7)); it = bankItem(ref.t, ref.k); if (audit(it, n)) return null; it.sig = ref.t + ref.k; it.con = rowC(ref.t, ref.k);
    }
    GB.stats.made++;
    it.opts = r.shuffle(it.opts); it.answer = it.opts.findIndex(function (o) { return o.ok; });
    it.type = ref.t; it.ref = ref; return it;
  };

  /* Short fingerprint of a question, used to avoid repeats and to track missed questions. */
  GB.sigKey = function (s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = (Math.imul(a, 33) ^ s.charCodeAt(i)) >>> 0; b = (Math.imul(b, 31) + s.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); };

  /* Choose a fresh set. seen = {fingerprint: lastUsedNumber}; questions never seen always come first. */
  function mk(t, s, d, l, k) { var f = { t: t, s: s, d: d }; if (k !== undefined) f.k = k; if (l === 11) f.l = 11; if (t === 'vc' && k === undefined) f.g = 3; return f; }
  function was(seen, x) { return seen[GB.sigKey(x)] || 0; }
  /* One generated question that has not been seen. Verbal items also carry alt (the target word or group) and alt2 (the word with
     its clue and sentence frame), so the generator prefers words the student has not met yet, then new clues. */
  function draw(type, d, l, r, seen, used, want, tries) {
    var best = null, low = Infinity, max = tries || 60;
    for (var g = 0; g < max; g++) {
      var it = GB.build(mk(type, Math.floor(r.next() * 4294967295), d, l));
      if (!it || (want && it.con !== want) || used[it.sig] || (it.alt && used[it.alt]) || was(seen, it.sig) || (it.alt2 && g < max * .7 && was(seen, it.alt2))) continue;
      var a = it.alt ? was(seen, it.alt) : 0; if (a < low) { best = it; low = a; } if (!a) break;
    }
    if (best) { used[best.sig] = 1; if (best.alt) used[best.alt] = 1; }
    return best && best.ref;
  }
  /* A new passage, on the topic used longest ago. want = a concept that one of its questions must have. */
  function drawPassage(r, seen, used, want) {
    var best = null, low = Infinity;
    for (var g = 0; g < 60; g++) {
      var n = Math.floor(r.next() * 500000000), P = GB.passage(n), key = 'rd@' + P.key; if (used[key]) continue;
      var qs = P.qs.map(function (q, i) { return { i: i, con: q.con, d: q.d, it: GB.build({ t: 'rd', s: n * 8 + i, d: q.d }) }; });
      if (qs.some(function (q) { return !q.it || was(seen, q.it.sig); }) || (want && !qs.some(function (q) { return 'rd.' + q.con === want; }))) continue;
      var a = was(seen, key) * 10 + (used['kind' + P.kind] || 0) * 1e9; if (a < low) { low = a; best = { n: n, key: key, kind: P.kind, qs: qs }; } if (!a) break;
    }
    if (best) { used[best.key] = 1; used['kind' + best.kind] = (used['kind' + best.kind] || 0) + 1; }
    return best;
  }
  function rdRef(n, q, l) { return mk('rd', n * 8 + q.i, q.d, l); }
  /* Every question in a new set is generated when it is asked for. */
  GB.pickSet = function (type, n, seen, seed, hard, level) {
    var r = RNG(seed), refs = [], used = {}, i, l = level === 11 ? 11 : 12;
    if (type === 'rd') { // four questions for each passage, on four different skills
      while (refs.length < n) {
        var P = drawPassage(r, seen, used) || drawPassage(r, {}, {}), got = {}, first = l === 11 ? ['detail', 'infer'] : ['infer', 'purpose'];
        var take = r.shuffle(P.qs.slice()).sort(function (a, b) { return (first.indexOf(b.con) >= 0) - (first.indexOf(a.con) >= 0); }).filter(function (q) { return !got[q.con] && (got[q.con] = 1); }).slice(0, Math.min(4, n - refs.length));
        take.sort(function (a, b) { return a.i - b.i; }).forEach(function (q) { refs.push(rdRef(P.n, q, l)); });
      }
      return refs;
    }
    for (i = 0; i < n; i++) {
      var x = i / Math.max(1, n - 1), d = l === 11 ? (hard ? (x < .5 ? 2 : 3) : x < .4 ? 1 : x < .85 ? 2 : 3) : hard ? (x < .3 ? 2 : 3) : x < .25 ? 1 : x < .65 ? 2 : 3;
      var ref = draw(type, d, l, r, seen, used) || draw(type, d, l, r, {}, used); if (ref) refs.push(ref);
    }
    return refs.map(function (f, j) { return [f, j]; }).sort(function (a, b) { return a[0].d - b[0].d || a[1] - b[1]; }).map(function (a) { return a[0]; });
  };
  /* One new question for endless practice. d = 0 means any difficulty; con = one concept only. */
  GB.pickOne = function (type, o, seen, seed) {
    var r = RNG(seed), l = o.l === 11 ? 11 : 12, d = o.d || r.pick(l === 11 ? [1, 1, 2, 2, 3] : [1, 2, 2, 3, 3]);
    if (o.con) return GB.pickConcept(o.con, { d: d, l: l }, seen, seed, {}) || GB.pickConcept(o.con, { d: d, l: 23 - l }, seen, seed, {}); // a few math skills belong to one level only
    if (type === 'rd') { var P = drawPassage(r, seen, {}) || drawPassage(r, {}, {}), qs = P.qs.filter(function (q) { return q.d === d; }); return rdRef(P.n, r.pick(qs.length ? qs : P.qs), l); }
    return draw(type, d, l, r, seen, {}) || draw(type, d, l, r, {}, {});
  };
  /* A new question that practices exactly the concept that was missed. like = the ref of the missed question. */
  GB.pickConcept = function (con, like, seen, seed, used) {
    var type = con.slice(0, 2), r = RNG(seed), l = like.l === 11 ? 11 : 12, ref = null;
    if (type === 'rd') { var P = drawPassage(r, seen, used, con) || drawPassage(r, {}, {}, con); return P && rdRef(P.n, r.pick(P.qs.filter(function (q) { return 'rd.' + q.con === con; })), l); }
    [seen, {}].forEach(function (sn) { [like.d, 2, 1, 3].forEach(function (d, i, a) { if (!ref && a.indexOf(d) === i) ref = draw(type, d, l, r, sn, used, con, 700); }); });
    return ref;
  };

  GB.util = { numOpts: numOpts, fmt: fmt, eq: eq, cap: cap, copy: copy, hash: hash };
})();
