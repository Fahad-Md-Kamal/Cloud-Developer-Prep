(function () {
  "use strict";

  var EXAMS = window.EXAMS || {};
  var IDS = Object.keys(EXAMS).sort();
  var PASS_PCT = 72; // rough guide only: the real exam uses a scaled 100-1000 score (720 to pass)
  var app = document.getElementById("app");

  // ---------- helpers ----------
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function md(s) { // tiny inline renderer: `code`, **bold**, *em*
    return esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>");
  }
  function load(id) {
    try { return JSON.parse(localStorage.getItem("exam:" + id) || "null"); } catch (e) { return null; }
  }
  function save(id, st) {
    try { localStorage.setItem("exam:" + id, JSON.stringify(st)); } catch (e) {}
  }
  function drop(id) {
    try { localStorage.removeItem("exam:" + id); } catch (e) {}
  }
  function best(id) {
    try { return +localStorage.getItem("exam-best:" + id) || 0; } catch (e) { return 0; }
  }
  function setBest(id, pct) {
    try { if (pct > best(id)) localStorage.setItem("exam-best:" + id, String(pct)); } catch (e) {}
  }
  function fmt(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ":" : "") + (h ? String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
  }
  function same(a, b) {
    a = a.slice().sort(); b = b.slice().sort();
    return a.length === b.length && a.every(function (x, i) { return x === b[i]; });
  }
  function isRight(q, st) { return same(st.answers[q.n] || [], q.answer); }

  // ---------- state ----------
  var ex = null;       // current exam data
  var st = null;       // current saved state
  var tick = null;
  var lastTick = 0;
  var reviewFilter = "all";

  function stopTimer() { if (tick) { clearInterval(tick); tick = null; } }

  // ---------- home ----------
  function home() {
    stopTimer(); ex = null; st = null;
    var h = '<h2>Choose an exam</h2><p class="muted">Each exam has 65 questions in the SAA-C03 style, with an explanation for every option. ' +
      'Exam mode is timed (130 minutes) and shows answers only after you submit. Practice mode has no timer and lets you check each question as you go. ' +
      'Your progress is saved in this browser.</p><div class="cards">';
    IDS.forEach(function (id) {
      var e = EXAMS[id], s = load(id), b = best(id);
      h += '<div class="card"><h3 style="margin:0">' + esc(e.title) + '</h3><div class="muted">' + esc(e.description) + '</div>';
      if (b) h += '<div class="muted">Best score: ' + b + '%</div>';
      h += '<div class="row">';
      if (s && !s.done) {
        var n = Object.keys(s.answers).length;
        h += '<button class="primary" data-act="resume" data-id="' + id + '">Resume (' + n + ' answered, ' + (s.mode === "exam" ? "exam" : "practice") + ')</button>' +
          '<button class="danger" data-act="discard" data-id="' + id + '">Discard</button>';
      } else {
        if (s && s.done) h += '<button class="primary" data-act="results" data-id="' + id + '">View last result</button>';
        h += '<button' + (s && s.done ? "" : ' class="primary"') + ' data-act="start-exam" data-id="' + id + '">Start timed exam</button>' +
          '<button data-act="start-practice" data-id="' + id + '">Practice mode</button>';
      }
      h += "</div></div>";
    });
    h += "</div>";
    app.innerHTML = h;
  }

  function start(id, mode) {
    ex = EXAMS[id];
    st = { mode: mode, answers: {}, flags: [], checked: [], current: 0, elapsed: 0, done: false };
    save(id, st);
    openExam(id);
  }

  // ---------- exam ----------
  function openExam(id) {
    ex = EXAMS[id]; st = st || load(id);
    reviewFilter = "all";
    lastTick = Date.now();
    stopTimer();
    tick = setInterval(onTick, 1000);
    renderExam();
  }

  function remaining() { return ex.minutes * 60000 - st.elapsed; }

  function onTick() {
    var now = Date.now();
    st.elapsed += now - lastTick; lastTick = now;
    if (st.mode === "exam" && remaining() <= 0) { finish(true); return; }
    if (Math.round(st.elapsed / 1000) % 5 === 0) save(ex.id, st);
    var t = document.getElementById("timer");
    if (t) {
      if (st.mode === "exam") { t.textContent = "⏱ " + fmt(remaining()); t.classList.toggle("low", remaining() < 10 * 60000); }
      else t.textContent = "⏱ " + fmt(st.elapsed);
    }
  }

  function renderExam() {
    var q = ex.questions[st.current];
    var multi = q.answer.length > 1;
    var sel = st.answers[q.n] || [];
    var locked = st.mode === "practice" && st.checked.indexOf(q.n) !== -1;
    var answered = Object.keys(st.answers).length;
    var h = '<div class="bar"><strong>' + esc(ex.title) + '</strong><span id="timer" class="timer"></span>' +
      '<div class="progress"><i style="width:' + Math.round(answered / ex.questions.length * 100) + '%"></i></div>' +
      '<span class="muted">' + answered + " / " + ex.questions.length + ' answered</span>' +
      '<button data-act="home">Save and exit</button><button class="primary" data-act="submit">Submit exam</button></div>';
    h += '<div class="layout"><div class="card">';
    h += '<div class="domain">Question ' + q.n + " of " + ex.questions.length + " &middot; " + esc(q.domain) + "</div>";
    h += '<p class="stem">' + md(q.stem) + (multi ? '<span class="hint">Select TWO</span>' : "") + "</p>";
    q.options.forEach(function (o) {
      var on = sel.indexOf(o.l) !== -1;
      var cls = "opt" + (on ? " sel" : "") + (locked ? " locked" : "");
      if (locked) {
        var isAns = q.answer.indexOf(o.l) !== -1;
        cls = "opt locked" + (isAns && on ? " correct" : !isAns && on ? " wrong" : isAns ? " missed" : "");
      }
      h += '<label class="' + cls + '"><input type="' + (multi ? "checkbox" : "radio") + '" name="opt" value="' + o.l + '"' +
        (on ? " checked" : "") + (locked ? " disabled" : "") + '><span class="letter">' + o.l + '.</span><span class="body">' + md(o.t);
      if (locked) h += '<div class="why">' + (q.answer.indexOf(o.l) !== -1 ? '<span class="tag good">Correct</span> ' : '<span class="tag bad">Incorrect</span> ') + md(o.e) + "</div>";
      h += "</span></label>";
    });
    if (locked) h += seeLink(q);
    h += '<div class="row" style="margin-top:1rem"><button data-act="prev"' + (st.current === 0 ? " disabled" : "") + '>&larr; Previous</button>' +
      '<button data-act="flag">' + (st.flags.indexOf(q.n) !== -1 ? "Unflag" : "Flag for review") + "</button>";
    if (st.mode === "practice" && !locked) h += '<button data-act="check"' + (sel.length ? "" : " disabled") + ">Check answer</button>";
    h += '<span class="spacer"></span><button class="primary" data-act="next"' + (st.current === ex.questions.length - 1 ? " disabled" : "") + '>Next &rarr;</button></div>';
    h += '<p class="muted">Keys: &larr; &rarr; move, A&ndash;E choose, F flag.</p></div>';
    h += '<div class="card"><strong>Questions</strong><div class="nav" style="margin-top:.5rem">';
    ex.questions.forEach(function (x, i) {
      var c = "";
      if (st.answers[x.n]) c += " answered";
      if (i === st.current) c += " current";
      if (st.flags.indexOf(x.n) !== -1) c += " flagged";
      h += '<button class="' + c + '" data-act="go" data-i="' + i + '">' + x.n + "</button>";
    });
    h += '</div><div class="legend">Blue: answered &middot; orange dot: flagged &middot; outline: current</div></div></div>';
    app.innerHTML = h;
    onTickPaint();
  }

  function onTickPaint() {
    var t = document.getElementById("timer");
    if (!t) return;
    if (st.mode === "exam") { t.textContent = "⏱ " + fmt(remaining()); t.classList.toggle("low", remaining() < 10 * 60000); }
    else t.textContent = "⏱ " + fmt(st.elapsed);
  }

  function seeLink(q) {
    return q.see ? '<p class="muted">Study: <a href="../' + esc(q.see.url) + '" target="_blank" rel="noopener">' + esc(q.see.label) + "</a></p>" : "";
  }

  function choose(letter) {
    var q = ex.questions[st.current];
    if (st.mode === "practice" && st.checked.indexOf(q.n) !== -1) return;
    if (!q.options.some(function (o) { return o.l === letter; })) return;
    var multi = q.answer.length > 1;
    var cur = st.answers[q.n] || [];
    if (multi) {
      var i = cur.indexOf(letter);
      if (i === -1) cur = cur.concat(letter); else cur = cur.filter(function (x) { return x !== letter; });
    } else cur = [letter];
    if (cur.length) st.answers[q.n] = cur; else delete st.answers[q.n];
    save(ex.id, st);
    renderExam();
  }

  function go(i) {
    st.current = Math.max(0, Math.min(ex.questions.length - 1, i));
    save(ex.id, st);
    renderExam();
    window.scrollTo(0, 0);
  }

  function toggleFlag() {
    var n = ex.questions[st.current].n, i = st.flags.indexOf(n);
    if (i === -1) st.flags.push(n); else st.flags.splice(i, 1);
    save(ex.id, st);
    renderExam();
  }

  function check() {
    var n = ex.questions[st.current].n;
    if (st.checked.indexOf(n) === -1) st.checked.push(n);
    save(ex.id, st);
    renderExam();
  }

  function submit() {
    var left = ex.questions.length - Object.keys(st.answers).length;
    var msg = left ? left + " question(s) are unanswered and count as wrong. Submit now?" : "Submit the exam and see your score?";
    if (window.confirm(msg)) finish(false);
  }

  function finish(timeUp) {
    stopTimer();
    var score = 0;
    ex.questions.forEach(function (q) { if (isRight(q, st)) score++; });
    st.done = true; st.score = score; st.timeUp = !!timeUp;
    save(ex.id, st);
    setBest(ex.id, Math.round(score / ex.questions.length * 100));
    reviewFilter = "all";
    renderResults();
  }

  // ---------- results ----------
  function renderResults() {
    var total = ex.questions.length, score = st.score;
    var pct = Math.round(score / total * 100);
    var byDomain = {}, order = [];
    ex.questions.forEach(function (q) {
      if (!byDomain[q.domain]) { byDomain[q.domain] = { r: 0, t: 0 }; order.push(q.domain); }
      byDomain[q.domain].t++;
      if (isRight(q, st)) byDomain[q.domain].r++;
    });
    var h = '<div class="card"><p class="muted" style="margin:0">' + esc(ex.title) + (st.timeUp ? " &middot; time ran out" : "") + '</p>' +
      '<p class="score">' + score + " / " + total + " &nbsp;(" + pct + '%)</p>' +
      '<div class="banner ' + (pct >= PASS_PCT ? "good" : "bad") + '">' +
      (pct >= PASS_PCT ? "At or above the rough pass level of " : "Below the rough pass level of ") + PASS_PCT + "%.</div>" +
      '<p class="muted">The real exam reports a scaled score from 100 to 1000 (720 to pass), which is not a simple percentage, so treat this as a guide. ' +
      "A question with two correct answers counts only when both are chosen. Time used: " + fmt(st.elapsed) + ".</p>" +
      '<table><thead><tr><th>Domain</th><th>Score</th><th style="width:30%">%</th></tr></thead><tbody>';
    order.forEach(function (d) {
      var x = byDomain[d], p = Math.round(x.r / x.t * 100);
      h += "<tr><td>" + esc(d) + "</td><td>" + x.r + " / " + x.t + '</td><td><div class="meter' + (p < PASS_PCT ? " low" : "") + '"><i style="width:' + p + '%"></i></div> ' + p + "%</td></tr>";
    });
    h += "</tbody></table>";
    h += '<div class="row"><button data-act="home">Back to exams</button><button data-act="retake" class="primary">Retake</button></div></div>';
    h += '<div class="card"><strong>Review your answers</strong> <span class="filters">';
    [["all", "All"], ["wrong", "Wrong"], ["flagged", "Flagged"], ["blank", "Unanswered"]].forEach(function (f) {
      h += '<button data-act="filter" data-f="' + f[0] + '" class="' + (reviewFilter === f[0] ? "on" : "") + '">' + f[1] + "</button> ";
    });
    h += '</span><div class="nav" style="margin-top:.7rem">';
    ex.questions.forEach(function (q, i) {
      var ok = isRight(q, st), blank = !(st.answers[q.n] || []).length;
      var show = reviewFilter === "all" || (reviewFilter === "wrong" && !ok) || (reviewFilter === "flagged" && st.flags.indexOf(q.n) !== -1) || (reviewFilter === "blank" && blank);
      if (!show) return;
      h += '<button class="' + (ok ? "ok" : blank ? "blank" : "no") + (st.flags.indexOf(q.n) !== -1 ? " flagged" : "") + '" data-act="review" data-i="' + i + '">' + q.n + "</button>";
    });
    h += '</div><div class="legend">Green: correct &middot; red: wrong &middot; dashed: unanswered</div></div>';
    app.innerHTML = h;
    window.scrollTo(0, 0);
  }

  function renderReview(i) {
    var q = ex.questions[i], sel = st.answers[q.n] || [], ok = isRight(q, st);
    var h = '<div class="bar"><button data-act="results-back">&larr; Results</button><strong>Question ' + q.n + "</strong>" +
      '<span class="spacer"></span><button data-act="review" data-i="' + (i - 1) + '"' + (i === 0 ? " disabled" : "") + '>&larr; Previous</button>' +
      '<button data-act="review" data-i="' + (i + 1) + '"' + (i === ex.questions.length - 1 ? " disabled" : "") + ">Next &rarr;</button></div>";
    h += '<div class="card"><div class="domain">' + esc(q.domain) + "</div>";
    h += '<div class="banner ' + (ok ? "good" : "bad") + '">' + (ok ? "Correct" : sel.length ? "Wrong. Correct answer: " + q.answer.join(", ") : "Unanswered. Correct answer: " + q.answer.join(", ")) + "</div>";
    h += '<p class="stem">' + md(q.stem) + (q.answer.length > 1 ? '<span class="hint">Select TWO</span>' : "") + "</p>";
    q.options.forEach(function (o) {
      var isAns = q.answer.indexOf(o.l) !== -1, on = sel.indexOf(o.l) !== -1;
      var cls = "opt locked" + (isAns && on ? " correct" : !isAns && on ? " wrong" : isAns ? " missed" : "");
      h += '<div class="' + cls + '"><span class="letter">' + o.l + '.</span><span class="body">' + md(o.t) +
        (on ? '<span class="tag ' + (isAns ? "good" : "bad") + '">Your answer</span>' : "") +
        '<div class="why">' + (isAns ? '<span class="tag good">Correct</span> ' : '<span class="tag bad">Incorrect</span> ') + md(o.e) + "</div></span></div>";
    });
    h += seeLink(q) + "</div>";
    app.innerHTML = h;
    window.scrollTo(0, 0);
  }

  // ---------- events ----------
  app.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b || b.disabled) return;
    var act = b.getAttribute("data-act"), id = b.getAttribute("data-id");
    switch (act) {
      case "start-exam": if (!load(id) || !load(id).done || window.confirm("Start a new attempt? Your last result will be replaced.")) start(id, "exam"); break;
      case "start-practice": if (!load(id) || !load(id).done || window.confirm("Start a new attempt? Your last result will be replaced.")) start(id, "practice"); break;
      case "resume": st = load(id); openExam(id); break;
      case "discard": if (window.confirm("Discard your saved progress for this exam?")) { drop(id); home(); } break;
      case "results": ex = EXAMS[id]; st = load(id); reviewFilter = "all"; renderResults(); break;
      case "home": if (ex && st && !st.done) save(ex.id, st); home(); break;
      case "retake": { var m = st.mode, i2 = ex.id; start(i2, m); break; }
      case "submit": submit(); break;
      case "prev": go(st.current - 1); break;
      case "next": go(st.current + 1); break;
      case "go": go(+b.getAttribute("data-i")); break;
      case "flag": toggleFlag(); break;
      case "check": check(); break;
      case "filter": reviewFilter = b.getAttribute("data-f"); renderResults(); break;
      case "review": renderReview(+b.getAttribute("data-i")); break;
      case "results-back": renderResults(); break;
    }
  });
  app.addEventListener("change", function (e) {
    if (e.target && e.target.name === "opt" && ex && st && !st.done) choose(e.target.value);
  });
  document.addEventListener("keydown", function (e) {
    if (!ex || !st || st.done || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === "ArrowRight") go(st.current + 1);
    else if (k === "ArrowLeft") go(st.current - 1);
    else if (/^[a-eA-E]$/.test(k)) choose(k.toUpperCase());
    else if (k === "f" || k === "F") toggleFlag();
  });
  window.addEventListener("beforeunload", function () { if (ex && st && !st.done) save(ex.id, st); });

  home();
})();
