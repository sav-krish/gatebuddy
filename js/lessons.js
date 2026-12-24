/* GateBuddy – lessons.js
   The video lessons: the list of lessons (#learn) and one lesson with its chapters and transcript (#lesson=va).
   #lesson=va.degree opens the lesson at the part that teaches that concept. The words and times are in lesson-data.js. */
(function () {
  'use strict';
  var GB = window.GB, $ = GB.$, $$ = GB.$$, esc = GB.esc, T = GB.types, LS = GB.lessons, E = GB.eng, KEY = 'gatebuddy.video';
  function time(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(id, o) { var d = saved(); d[id] = Object.assign(d[id] || {}, o); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* no storage: the video still plays */ } }
  function name(id) { return T[id] ? T[id].name : LS[id].title; }
  function part(con) { var l = LS[con.slice(0, 2)], n = -1; if (l) l.ch.some(function (c, i) { if (c[2].indexOf(con) >= 0) { n = i; return true; } return false; }); return n; }

  /* a link to the exact part of the lesson, for the explanations and the set-up pages */
  GB.lessonLink = function (con) {
    var id = con.slice(0, 2), l = LS[id]; if (!l) return ''; var n = part(con);
    return '<p class="watch"><a href="#lesson=' + (n < 0 ? id : con) + '"><span aria-hidden="true">▶</span> ' + (n < 0 ? 'Watch the video lesson: ' + esc(name(id)) : 'Watch how this works: ' + esc(l.ch[n][1])) + '</a> <span class="muted small num">' + (n < 0 ? Math.round(l.dur / 60) + ' min' : 'starts at ' + time(l.ch[n][0])) + '</span></p>';
  };

  function tile(id, sv) {
    var l = LS[id], s = sv[id] || {}, part = !s.done && s.t > 10;
    return '<a class="vid" href="#lesson=' + id + '"><img src="videos/' + id + '.jpg" alt="" width="640" height="360" loading="lazy"><span class="vt"><b>' + esc(name(id)) + '</b><small>' + Math.round(l.dur / 60) + ' min' + (s.done ? ' · <span class="seen">✓ Watched</span>' : part ? ' · Stopped at ' + time(s.t) : '') + '</small></span></a>';
  }
  function learn() {
    var sv = saved();
    E.show('<div class="wrap portal"><p class="crumb"><a href="#">← Practice</a></p><h1 style="font-size:2rem">Video lessons</h1><p class="lead">One lesson for each kind of question. Each one shows how the question works, why the test asks it, how the wrong answers try to trick you, and a few to try yourself.</p>' +
      '<div class="vids one">' + tile('go', sv) + '</div>' + GB.batteries.map(function (b) { return '<h2 style="font-size:1.35rem;margin-top:30px">' + (b === 'Achievement' ? 'Reading and math' : b) + '</h2><div class="vids">' + GB.order.filter(function (t) { return T[t].bat === b && LS[t]; }).map(function (t) { return tile(t, sv); }).join('') + '</div>'; }).join('') + '</div>');
  }

  function lesson(v) {
    v = v || ''; var id = v.slice(0, 2), l = LS[id]; if (!l) return E.go('learn');
    var n = part(v), s = saved()[id] || {}, from = n >= 0 ? l.ch[n][0] : s.done ? 0 : s.t || 0, a = GB.store.me().active, order = ['go'].concat(GB.order).filter(function (t) { return LS[t]; }), next = order[order.indexOf(id) + 1];
    E.show('<div class="wrap portal lesson"><p class="crumb">' + (a ? '<a href="#run">← Back to your question</a> &nbsp;·&nbsp; ' : '') + '<a href="#learn">' + (a ? '' : '← ') + 'All video lessons</a></p><h1 style="font-size:1.9rem">' + esc(name(id)) + '</h1>' +
      '<div class="vwrap"><div class="vmain"><video controls playsinline preload="metadata" poster="videos/' + id + '.jpg" src="videos/' + id + '.mp4#t=' + from + '" width="1280" height="720"></video><p class="note warn" id="verr" role="alert" hidden>The video did not load. Check the internet connection, then reload this page.</p>' +
      '<div class="acts">' + (T[id] ? '<a class="btn" href="#make=' + id + '">Practice this type now</a>' : '') + (next ? '<a class="btn' + (T[id] ? ' alt' : '') + '" href="#lesson=' + next + '">Next lesson: ' + esc(name(next)) + '</a>' : '') + '</div></div>' +
      '<nav class="chaps" aria-label="Parts of this lesson"><h2>Jump to a part</h2><ol>' + l.ch.map(function (c, i) { return '<li><button type="button" data-t="' + c[0] + '" data-n="' + i + '"><span>' + esc(c[1]) + '</span><small class="num">' + time(c[0]) + '</small></button></li>'; }).join('') + '</ol></nav></div>' +
      '<details class="script"><summary>Read the lesson as text</summary><p class="small muted">Press a sentence to hear it.</p>' + l.ch.map(function (c, i) {
        var end = l.ch[i + 1] ? l.ch[i + 1][0] : 1e9; return '<h3>' + esc(c[1]) + '</h3><p>' + l.cap.map(function (q, k) { return q[0] >= c[0] && q[0] < end ? '<span class="ln" data-t="' + q[0] + '" data-k="' + k + '">' + esc(q[2]) + '</span> ' : ''; }).join('') + '</p>';
      }).join('') + '</details></div>');
    var vid = $('.lesson video'), at = 0, line = null, tr;
    try { tr = vid.addTextTrack('captions', 'English', 'en'); l.cap.forEach(function (q) { tr.addCue(new VTTCue(q[0], q[1], q[2])); }); tr.mode = 'disabled'; } catch (e) { /* old browser: the text below the video still works */ }
    function chap(t) { var k = 0; l.ch.forEach(function (c, i) { if (t >= c[0] - .3) k = i; }); $$('.chaps button').forEach(function (b, i) { if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
    function jump(t) { vid.currentTime = t + .01; chap(t); var p = vid.play(); if (p && p.catch) p.catch(function () { /* the browser wants a press on Play first */ }); }
    chap(from);
    vid.addEventListener('error', function () { $('#verr').hidden = false; });
    vid.addEventListener('timeupdate', function () {
      var t = vid.currentTime; chap(t); if (Math.abs(t - at) > 4) { at = t; if (!vid.ended) save(id, { t: Math.floor(t) }); } if (t > l.dur - 12 && !vid.paused) save(id, { done: true, t: 0 });
      var k = -1; l.cap.some(function (q, i) { if (q[0] <= t + .1) { k = i; return false; } return true; }); if (k !== line) { line = k; $$('.ln.on').forEach(function (e) { e.classList.remove('on'); }); var e = $('.ln[data-k="' + k + '"]'); if (e) e.classList.add('on'); }
    });
    $('.chaps').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) jump(+b.dataset.t); });
    $('.script').addEventListener('click', function (e) { var b = e.target.closest('.ln'); if (b) jump(+b.dataset.t); });
  }
  GB.learn = { list: learn, lesson: lesson };
})();
