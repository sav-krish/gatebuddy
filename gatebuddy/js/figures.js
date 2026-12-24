/* GateBuddy – figures.js
   Every diagram is a plain data model first and an SVG second.
   The same model is used by the drawing code and by the answer checker, so
   what a student sees is exactly what was checked. */
(function () {
  'use strict';
  var GB = window.GB = window.GB || {};
  var INK = '#1a2b3c';
  var FILL = { white: '#ffffff', gray: '#9ca3af', navy: '#17335c', stripe: 'stripe' };
  var uid = 0;

  /* ---------- seeded randomness ---------- */
  function RNG(seed) {
    var a = seed >>> 0;
    function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var r = {
      next: next,
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; },
      shuffle: function (arr) {
        var b = arr.slice();
        for (var i = b.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t;
        }
        return b;
      },
      sample: function (arr, n) { return r.shuffle(arr).slice(0, n); }
    };
    return r;
  }

  /* ---------- shapes: unit outlines, y grows downward ---------- */
  function ngon(n, start) {
    var p = [];
    for (var i = 0; i < n; i++) {
      var a = (start + i * 360 / n) * Math.PI / 180;
      p.push([Math.cos(a), Math.sin(a)]);
    }
    return p;
  }
  function starPts() {
    var p = [];
    for (var i = 0; i < 10; i++) {
      var a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 0.45 : 1.05;
      p.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return p;
  }
  function halfPts() {
    var p = [];
    for (var i = 0; i <= 24; i++) {
      var a = Math.PI + Math.PI * i / 24;
      p.push([0.98 * Math.cos(a), 0.45 + 0.98 * Math.sin(a)]);
    }
    return p;
  }
  /* sym: rotation (degrees) that maps the shape to itself; mirror: has a mirror line */
  var SHAPES = {
    triangle: { name: 'triangle', sides: 3, sym: 120, mirror: true, pts: ngon(3, -90) },
    square: { name: 'square', sides: 4, sym: 90, mirror: true, pts: [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]] },
    pentagon: { name: 'pentagon', sides: 5, sym: 72, mirror: true, pts: ngon(5, -90) },
    hexagon: { name: 'hexagon', sides: 6, sym: 60, mirror: true, pts: ngon(6, 0) },
    octagon: { name: 'octagon', sides: 8, sym: 45, mirror: true, pts: ngon(8, 22.5) },
    circle: { name: 'circle', sides: 0, sym: 1, mirror: true, pts: ngon(48, 0) },
    star: { name: 'star', sides: 10, sym: 72, mirror: true, pts: starPts() },
    arrow: { name: 'arrow', sides: 7, sym: 360, mirror: true, pts: [[0, -1], [.8, -.12], [.36, -.12], [.36, .95], [-.36, .95], [-.36, -.12], [-.8, -.12]] },
    chevron: { name: 'chevron', sides: 6, sym: 360, mirror: true, pts: [[0, -.85], [.9, .05], [.9, .8], [0, -.1], [-.9, .8], [-.9, .05]] },
    half: { name: 'half circle', sides: 0, sym: 360, mirror: true, pts: halfPts() },
    trapezoid: { name: 'trapezoid', sides: 4, sym: 360, mirror: true, pts: [[-.42, -.7], [.42, -.7], [1, .7], [-1, .7]] },
    ell: { name: 'L-shape', sides: 6, sym: 360, mirror: false, pts: [[-.65, -.95], [-.05, -.95], [-.05, .35], [.75, .35], [.75, .95], [-.65, .95]] },
    flag: { name: 'flag', sides: 0, sym: 360, mirror: false, pts: [[-.6, -.95], [.8, -.45], [-.25, .05], [-.25, .95], [-.6, .95]] },
    wedge: { name: 'right triangle', sides: 3, sym: 360, mirror: false, pts: [[-.55, -.95], [-.55, .75], [.85, .75]] }
  };
  function mod(a, n) { return ((a % n) + n) % n; }

  /* Canonical pose: two poses that look identical give the same string. */
  function pose(shape, rot, flip) {
    var s = SHAPES[shape];
    if (s.mirror) flip = false;
    return shape + '@' + (Math.round(mod(rot, s.sym) * 10) / 10) + (flip ? 'm' : '');
  }
  function place(shape, rot, flip, cx, cy, r) {
    var t = rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    return SHAPES[shape].pts.map(function (p) {
      var x = flip ? -p[0] : p[0], y = p[1];
      return [cx + r * (x * c - y * s), cy + r * (x * s + y * c)];
    });
  }
  function f1(n) { return Math.round(n * 100) / 100; }
  function ptsStr(p) { return p.map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' '); }

  function svg(w, h, body, cls, label) {
    var id = 'gbs' + (++uid);
    return '<svg class="' + (cls || 'fig') + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + GB.esc(label || 'Diagram') + '">' +
      '<defs><pattern id="' + id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="6" height="6" fill="#fff"/><rect width="2.4" height="6" fill="' + INK + '"/></pattern></defs>' +
      body.replace(/fill="stripe"/g, 'fill="url(#' + id + ')"') + '</svg>';
  }
  function poly(p, fill, sw, extra) {
    return '<polygon points="' + ptsStr(p) + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="' + (sw || 2.4) + '" stroke-linejoin="round" ' + (extra || '') + '/>';
  }

  /* ---------- family 1: shape figures ----------
     {o:outer shape, of:fill, rot, flip, big, i:inner shape|null, inf:inner fill, n:dots, side:0 top|1 right|2 bottom|3 left} */
  var SIDE = ['above', 'to the right of', 'below', 'to the left of'];
  function shapeSig(f) {
    return [pose(f.o, f.rot, f.flip), f.of, f.big ? 'L' : 'S', f.i ? f.i + '/' + f.inf : '-', f.n ? f.n + '#' + f.side : '0'].join('|');
  }
  function drawShape(f) {
    var R = f.big ? 33 : 21, cx = 60, cy = 60, b = '';
    b += poly(place(f.o, f.rot, f.flip, cx, cy, R), FILL[f.of]);
    if (f.i) {
      var ir = f.o === 'triangle' ? 0.36 : f.o === 'square' ? 0.46 : 0.46;
      b += poly(place(f.i, 0, false, cx, cy + (f.o === 'triangle' ? R * 0.04 : 0), R * ir), FILL[f.inf], 2);
    }
    for (var k = 0; k < f.n; k++) {
      var off = (k - (f.n - 1) / 2) * 11, x, y;
      if (f.side === 0) { x = 60 + off; y = 11; } else if (f.side === 2) { x = 60 + off; y = 109; }
      else if (f.side === 1) { x = 109; y = 60 + off; } else { x = 11; y = 60 + off; }
      b += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="3.6" fill="' + INK + '"/>';
    }
    return svg(120, 120, b, 'fig', descShape(f));
  }
  var FNAME = { white: 'white', gray: 'gray', navy: 'dark', stripe: 'striped' };
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function descShape(f) {
    return (f.big ? 'Large ' : 'Small ') + FNAME[f.of] + ' ' + SHAPES[f.o].name +
      (SHAPES[f.o].sym === 360 ? ' turned ' + mod(f.rot, 360) + ' degrees' + (f.flip ? ', mirrored' : '') : '') +
      (f.i ? ' with a ' + FNAME[f.inf] + ' ' + SHAPES[f.i].name + ' inside' : '') +
      (f.n ? ', ' + plural(f.n, 'dot') + ' ' + SIDE[f.side] + ' it' : '');
  }
  /* A figure is legible only if the inner shape can be seen against the outer one. */
  function legible(f) {
    if (f.i && f.inf === f.of && (f.of === 'navy' || f.of === 'stripe')) return false;
    if (f.i && ((f.of === 'navy' && f.inf === 'stripe') || (f.of === 'stripe' && f.inf === 'navy'))) return false;
    if (f.i && (SHAPES[f.o].sym === 360)) return false;
    return f.n >= 0 && f.n <= 8;
  }

  /* ---------- family 2: tile grids ---------- */
  function drawGrid(g) {
    var n = g.n, s = 84 / n, b = '', words = [];
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var v = g.c[r * n + c];
      b += '<rect x="' + f1(18 + c * s) + '" y="' + f1(18 + r * s) + '" width="' + f1(s) + '" height="' + f1(s) + '" fill="' + FILL[v] + '" stroke="' + INK + '" stroke-width="2"/>';
      words.push(FNAME[v]);
    }
    return svg(120, 120, b, 'fig', n + ' by ' + n + ' grid, row by row: ' + words.join(', '));
  }
  function gridSig(g) { return g.n + ':' + g.c.join(','); }
  /* the eight ways to turn or flip a grid */
  var DIH = [
    { id: 'none', say: 'stays the way it is', f: function (r, c) { return [r, c]; } },
    { id: 'r90', say: 'turns 90° clockwise', f: function (r, c, m) { return [c, m - r]; } },
    { id: 'r180', say: 'turns 180° (upside down)', f: function (r, c, m) { return [m - r, m - c]; } },
    { id: 'r270', say: 'turns 90° counterclockwise', f: function (r, c, m) { return [m - c, r]; } },
    { id: 'fh', say: 'flips left to right, like a mirror', f: function (r, c, m) { return [r, m - c]; } },
    { id: 'fv', say: 'flips top to bottom', f: function (r, c, m) { return [m - r, c]; } },
    { id: 'fd', say: 'flips across the diagonal from top left to bottom right', f: function (r, c) { return [c, r]; } },
    { id: 'fa', say: 'flips across the diagonal from top right to bottom left', f: function (r, c, m) { return [m - c, m - r]; } }
  ];
  function gridMap(g, d) {
    var out = [], m = g.n - 1;
    for (var r = 0; r < g.n; r++) for (var c = 0; c < g.n; c++) {
      var q = DIH[d].f(r, c, m); out[q[0] * g.n + q[1]] = g.c[r * g.n + c];
    }
    return { n: g.n, c: out };
  }

  /* ---------- family 3: sector wheels ---------- */
  function drawWheel(w) {
    var n = w.p.length, b = '', R = 42;
    for (var k = 0; k < n; k++) {
      var a0 = (w.start + k * 360 / n) * Math.PI / 180, a1 = (w.start + (k + 1) * 360 / n) * Math.PI / 180;
      b += '<path d="M60 60 L' + f1(60 + R * Math.cos(a0)) + ' ' + f1(60 + R * Math.sin(a0)) + ' A' + R + ' ' + R + ' 0 ' + (360 / n > 180 ? 1 : 0) + ' 1 ' +
        f1(60 + R * Math.cos(a1)) + ' ' + f1(60 + R * Math.sin(a1)) + ' Z" fill="' + (w.p[k] ? FILL.navy : '#fff') + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    }
    return svg(120, 120, b, 'fig', 'Circle cut into ' + n + ' equal parts with ' + w.p.filter(Boolean).length + ' shaded');
  }
  function wheelSig(w) { return w.p.length + ':' + w.start + ':' + w.p.map(function (x) { return x ? 1 : 0; }).join(''); }

  /* ---------- paper folding geometry (sheet is 0..8 by 0..8) ----------
     A line is {a,b,c}: points with a*x + b*y = c. The side with a*x+b*y > c moves. */
  function sd(L, p) { return (L.a * p[0] + L.b * p[1] - L.c) / Math.hypot(L.a, L.b); }
  function reflect(L, p) {
    var k = 2 * (L.a * p[0] + L.b * p[1] - L.c) / (L.a * L.a + L.b * L.b);
    return [p[0] - k * L.a, p[1] - k * L.b];
  }
  function clip(pg, L, keepPos) {
    var out = [], s = keepPos ? 1 : -1;
    for (var i = 0; i < pg.length; i++) {
      var p = pg[i], q = pg[(i + 1) % pg.length], dp = s * sd(L, p), dq = s * sd(L, q);
      if (dp >= -1e-9) out.push(p);
      if ((dp > 1e-9 && dq < -1e-9) || (dp < -1e-9 && dq > 1e-9)) {
        var t = dp / (dp - dq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    var clean = [];
    out.forEach(function (p) {
      var l = clean[clean.length - 1];
      if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-6) clean.push(p);
    });
    if (clean.length > 1 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 1e-6) clean.pop();
    return clean;
  }
  function area(pg) {
    var s = 0;
    for (var i = 0; i < pg.length; i++) { var p = pg[i], q = pg[(i + 1) % pg.length]; s += p[0] * q[1] - q[0] * p[1]; }
    return Math.abs(s) / 2;
  }
  /* smallest signed distance from a point to the edges of a convex polygon; positive = inside */
  function depth(pg, p) {
    var cx = 0, cy = 0; pg.forEach(function (q) { cx += q[0] / pg.length; cy += q[1] / pg.length; });
    var m = 1e9;
    for (var i = 0; i < pg.length; i++) {
      var a = pg[i], b = pg[(i + 1) % pg.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny);
      var s = (nx * (cx - a[0]) + ny * (cy - a[1])) > 0 ? 1 : -1;
      m = Math.min(m, s * (nx * (p[0] - a[0]) + ny * (p[1] - a[1])) / l);
    }
    return m;
  }
  function centroid(pg) { var x = 0, y = 0; pg.forEach(function (p) { x += p[0] / pg.length; y += p[1] / pg.length; }); return [x, y]; }

  function toPx(p) { return [10 + p[0] * 12.5, 10 + p[1] * 12.5]; }
  function holeSvg(h, onPaper) {
    if (h.v) return '<polygon points="' + ptsStr(h.v.map(toPx)) + '" fill="' + (onPaper ? '#fff' : '#fff') + '" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>';
    var c = toPx(h.p); return '<circle cx="' + f1(c[0]) + '" cy="' + f1(c[1]) + '" r="5" fill="#fff" stroke="' + INK + '" stroke-width="1.8"/>';
  }
  /* unfolded sheet with holes */
  function drawSheet(holes) {
    var b = '<rect x="10" y="10" width="100" height="100" fill="#dbe7f3" stroke="' + INK + '" stroke-width="2"/>';
    holes.forEach(function (h) { b += holeSvg(h); });
    return svg(120, 120, b, 'fig', 'Unfolded sheet with ' + plural(holes.length, 'hole'));
  }
  /* one folding step: layers bottom to top, plus the ghost of what just moved */
  function drawFold(st, holes, label) {
    var b = '<rect x="10" y="10" width="100" height="100" fill="none" stroke="#b6c2cf" stroke-width="1.2" stroke-dasharray="3 3"/>';
    if (st.ghost) b += '<polygon points="' + ptsStr(st.ghost.map(toPx)) + '" fill="#f3f6fa" stroke="#6b7f92" stroke-width="1.6" stroke-dasharray="4 3"/>';
    st.layers.forEach(function (l) { b += '<polygon points="' + ptsStr(l.pg.map(toPx)) + '" fill="' + (l.back ? '#a9bfd6' : '#dbe7f3') + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>'; });
    if (st.ghost) {
      var a = toPx(centroid(st.ghost)), c = toPx(centroid(st.flap)), dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      b += '<path d="M' + f1(a[0]) + ' ' + f1(a[1]) + ' L' + f1(c[0] - ux * 5) + ' ' + f1(c[1] - uy * 5) + '" stroke="#0f766e" stroke-width="2.6" fill="none"/>' +
        '<polygon points="' + ptsStr([[c[0] + ux * 2, c[1] + uy * 2], [c[0] - ux * 7 - uy * 5, c[1] - uy * 7 + ux * 5], [c[0] - ux * 7 + uy * 5, c[1] - uy * 7 - ux * 5]]) + '" fill="#0f766e"/>';
    }
    (holes || []).forEach(function (h) { b += holeSvg(h, true); });
    return svg(120, 120, b, 'fig', label);
  }

  GB.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  GB.RNG = RNG;
  GB.fig = {
    SHAPES: SHAPES, FILL: FILL, FNAME: FNAME, SIDE: SIDE, DIH: DIH, mod: mod, pose: pose, plural: plural,
    drawShape: drawShape, shapeSig: shapeSig, legible: legible, drawGrid: drawGrid, gridSig: gridSig, gridMap: gridMap,
    drawWheel: drawWheel, wheelSig: wheelSig, sd: sd, reflect: reflect, clip: clip, area: area, depth: depth,
    drawSheet: drawSheet, drawFold: drawFold
  };
})();
