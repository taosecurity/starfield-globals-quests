(function () {
  var D = JSON.parse(document.getElementById('gq-data').textContent);
  var files = D.files, G = D.globals, Q = D.quests;
  var q = document.getElementById('q'), show = document.getElementById('show'), src = document.getElementById('src'), mode = document.getElementById('mode');
  var KEY = 'sfgq-prefixes', MKEY = 'sfgq-mode';
  var prefix = {}, openQ = {};
  function defaults() { files.forEach(function (f) { prefix[f.file] = f.def; }); }
  defaults();
  var byFile = {}; files.forEach(function (f) { byFile[f.file] = f; });
  // a saved prefix is used only if it still fits the file's slot (a rebuild can change a file from full to medium)
  try { var saved = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(saved).forEach(function (k) { if (k in prefix && typeof saved[k] === 'string' && valid(byFile[k], saved[k])) prefix[k] = saved[k]; }); } catch (e) {}
  try { var m = localStorage.getItem(MKEY); if (m === 'id' || m === 'ed') mode.value = m; } catch (e) {}
  function gameId(file, local) {
    var f = byFile[file], p = (prefix[file] || '').toUpperCase();
    var digits = f.kind === 'medium' ? 4 : f.kind === 'light' ? 3 : 6;
    var s = local.toString(16).toUpperCase();
    while (s.length < digits) s = '0' + s;
    return p + s;
  }
  // a record with no editor ID carries this placeholder; commands then use the Form ID
  var NOED = '(no editor ID)';
  function hasEd(e) { return !!e && e !== NOED; }
  function edCell(e, terms) { return hasEd(e) ? cp(e, 'Copy the editor ID', terms) : '<span class="more">' + hl(e || NOED, terms) + '</span>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hl(text, terms) {
    text = String(text);
    if (!terms.length) return esc(text);
    var low = text.toLowerCase(), i = 0, out = '';
    // keep positions in step with the original text when lower-casing changes a character's length
    if (low.length !== text.length) low = text.split('').map(function (c) { var l = c.toLowerCase(); return l.length === 1 ? l : c; }).join('');
    while (i < text.length) {
      var best = -1, len = 0;
      terms.forEach(function (t) { var j = low.indexOf(t, i); if (j >= 0 && (best < 0 || j < best)) { best = j; len = t.length; } });
      if (best < 0) { out += esc(text.slice(i)); break; }
      out += esc(text.slice(i, best)) + '<mark>' + esc(text.slice(best, best + len)) + '</mark>';
      i = best + len;
    }
    return out;
  }
  function cp(text, title, terms) { return '<button class="cp" data-c="' + esc(text) + '" title="' + title + '">' + (terms ? hl(text, terms) : esc(text)) + '</button>'; }
  function loTag(f) { return f.src !== 'base' ? ' <span class="tag lo" title="This ID depends on your load order: see Your load order">load order</span>' : ''; }
  function matches(hay, terms) { for (var t = 0; t < terms.length; t++) if (hay.indexOf(terms[t]) < 0) return false; return true; }
  // a stage matches a term when its note holds the term, or its number is exactly the term ("200", not every stage with 200 in it)
  function stageHas(s, t) { return String(s[0]) === t || s[3].toLowerCase().indexOf(t) >= 0; }
  // a stage is a hit when every term is in the quest's own text or in this stage, and at least one is in this stage
  function stageHit(s, terms, hay) {
    var any = false;
    for (var t = 0; t < terms.length; t++) {
      var inS = stageHas(s, terms[t]);
      if (!inS && hay.indexOf(terms[t]) < 0) return false;
      any = any || inS;
    }
    return any;
  }
  var AUTO_OPEN = 40;  // a search opens stage panels by itself only when this many quests or fewer match on their stages

  // global: [edid, file, local, value, const, group, popular, quests, other, note, over]
  function globalRow(g, terms) {
    var f = byFile[g[1]], id = gameId(g[1], g[2]), ref = mode.value === 'id' || !hasEd(g[0]) ? id : g[0];
    var note = g[9] ? '<span class="note">' + esc(g[9]) + '</span>' : '';
    var over = g[10] ? '<span class="note">An add-on changes it: ' + esc(g[10]) + '</span>' : '';
    var val = esc(g[3]) + (g[4] ? ' <span class="tag const" title="The game files mark this global constant: scripts can\'t change it, and set may not work or last">constant</span>' : '');
    var use;
    if (!g[7].length && !g[8]) use = '<span class="more" title="No quest condition or script property in the game files names it. The engine may read it directly.">none found</span>';
    else {
      var shown = g[7].slice(0, 3).map(function (e) { return '<button class="qlink" data-q="' + esc(e) + '" title="Show this quest">' + hl(e, terms) + '</button>'; });
      var rest = g[7].length - 3;
      if (rest > 0) shown.push('<button class="qlink more-q" data-all="' + esc(g[7].slice(3).join(' ')) + '" title="Show all quests that use it">+' + rest + ' more</button>');
      if (g[8]) shown.push('<span class="more">+' + g[8].toLocaleString() + ' other record' + (g[8] === 1 ? '' : 's') + '</span>');
      use = shown.join('<br>');
    }
    return '<tr><td class="ed">' + edCell(g[0], terms) + note + over + '</td>' +
      '<td class="id">' + cp(id, 'Copy the ID', terms) + loTag(f) + '</td>' +
      '<td class="val">' + val + '</td>' +
      '<td class="cmd">' + cp('getglobalvalue ' + ref, 'Copy: show its current value') + cp('set ' + ref + ' to ' + g[3], 'Copy: change it (edit the number)') + '</td>' +
      '<td class="use">' + use + '</td><td>' + esc(f.label) + '</td></tr>';
  }
  // quest: [title, edid, file, local, kind, faction, group, popular, stages[[n, flags, end, note]]]
  function stagePanel(x, terms, hay) {
    var id = gameId(x[2], x[3]), ref = mode.value === 'id' || !hasEd(x[1]) ? id : x[1];
    var cmds = ['getstage ', 'sqs ', 'startquest ', 'completequest ', 'resetquest ', 'sqo '].map(function (c) { return cp(c + ref, 'Copy the command'); }).join('');
    var rows = x[8].map(function (s) {
      var tags = '';
      if (s[1] & 2) tags += ' <span class="tag" title="This stage runs when the quest starts">start-up</span>';
      if (s[1] & 4) tags += ' <span class="tag" title="This stage runs when the quest stops">shut-down</span>';
      if (s[2] & 1) tags += ' <span class="tag done" title="This stage marks the quest completed">completes quest</span>';
      if (s[2] & 2) tags += ' <span class="tag fail" title="This stage marks the quest failed">fails quest</span>';
      var hit = terms.length && stageHit(s, terms, hay || '') ? ' class="hit"' : '';
      return '<tr' + hit + '><td class="n">' + s[0] + '</td><td>' + (s[3] ? hl(s[3], terms) : '<span class="more">(no note)</span>') + tags + '</td>' +
        '<td class="cmd">' + cp('setstage ' + ref + ' ' + s[0], 'Copy the command') + '</td></tr>';
    }).join('');
    return '<tr class="stages"><td colspan="6"><div class="qcmds">' + cmds + '</div>' +
      (x[8].length ? '<table class="stl"><thead><tr><th class="s-n">Stage</th><th class="s-note">What the developers noted</th><th class="s-cmd">Command</th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<p class="lede">This quest has no stages.</p>') + '</td></tr>';
  }
  function questRow(x, terms, open, hay) {
    var f = byFile[x[2]], id = gameId(x[2], x[3]);
    var name = x[0] ? hl(x[0], terms) : '<span class="more">(no title)</span>';
    var kind = esc(x[4]) + (x[5] ? '<span class="note">' + esc(x[5]) + '</span>' : '');
    var st = x[8].length ? '<button class="st" data-k="' + esc(x[1]) + '" aria-expanded="' + open + '">' + x[8].length + ' stage' + (x[8].length === 1 ? '' : 's') + (open ? ' &#9662;' : ' &#9656;') + '</button>'
      : '<button class="st" data-k="' + esc(x[1]) + '" aria-expanded="' + open + '">commands' + (open ? ' &#9662;' : ' &#9656;') + '</button>';
    return '<tr id="q-' + esc(x[1]) + '"><td>' + name + '</td><td class="ed">' + edCell(x[1], terms) + '</td>' +
      '<td class="id">' + cp(id, 'Copy the ID', terms) + loTag(f) + '</td><td>' + kind + '</td><td>' + esc(f.label) + '</td><td>' + st + '</td></tr>' +
      (open ? stagePanel(x, terms, hay) : '');
  }
  function fill(list, rows, sec, n, total, what) {
    var html = [], c = 0;
    D.srcs.forEach(function (s) {
      var l = rows[s.id];
      if (!l.length) return;
      c += l.length;
      html.push('<tr class="sub"><th colspan="6">' + esc(s.label) + ' <small>' + l.length.toLocaleString() + '</small></th></tr>');
      html.push(l.join(''));
    });
    sec.hidden = c === 0;
    sec.querySelector('tbody').innerHTML = html.join('');
    sec.querySelector('h2 small').textContent = c === total ? total.toLocaleString() + ' ' + what : c.toLocaleString() + ' of ' + total.toLocaleString() + ' ' + what;
    var link = document.querySelector('.toc a[href="#' + sec.id + '"]');
    link.querySelector('span').textContent = c.toLocaleString();
    link.classList.toggle('none', c === 0);
    return c;
  }
  function render() {
    var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean), want = src.value, which = show.value;
    var gRows = D.ggroups.map(function () { var o = {}; D.srcs.forEach(function (s) { o[s.id] = []; }); return o; });
    var qRows = D.qgroups.map(function () { var o = {}; D.srcs.forEach(function (s) { o[s.id] = []; }); return o; });
    var ng = 0, nq = 0;
    if (which !== 'quests') G.forEach(function (g) {
      var f = byFile[g[1]];
      if (want && f.src !== want) return;
      var hay = (g[0] + ' ' + gameId(g[1], g[2]) + ' ' + g[3] + ' ' + g[9] + ' ' + g[7].join(' ') + ' ' + f.label + (g[4] ? ' constant' : '')).toLowerCase();
      if (!matches(hay, terms)) return;
      var tr = globalRow(g, terms);
      gRows[g[5]][f.src].push(tr);
      if (g[6]) gRows[0][f.src].push(tr);
      ng++;
    });
    var qHits = [], nStage = 0;
    if (which !== 'globals') Q.forEach(function (x) {
      var f = byFile[x[2]];
      if (want && f.src !== want) return;
      var hay = (x[0] + ' ' + x[1] + ' ' + gameId(x[2], x[3]) + ' ' + x[4] + ' ' + x[5] + ' ' + f.label).toLowerCase();
      var inStages = false;
      if (!matches(hay, terms)) {
        if (!terms.length) return;
        // every term must be in the quest's own text or in one stage (so "MQ101 200" finds stage 200 of MQ101)
        inStages = x[8].some(function (s) { return stageHit(s, terms, hay); });
        if (!inStages) return;
        nStage++;
      }
      qHits.push([x, f, hay, inStages]);
    });
    qHits.forEach(function (h) {
      var x = h[0], f = h[1], k = x[1];
      // openQ[k]: true = the reader opened it, false = the reader closed it, missing = open only if the search matched a stage
      var open = k in openQ ? openQ[k] : h[3] && nStage <= AUTO_OPEN;
      var tr = questRow(x, terms, open, h[2]);
      qRows[x[6]][f.src].push(tr);
      // the Most asked for copy gets its own id, so the page never has two rows with the same id
      if (x[7]) qRows[0][f.src].push(tr.replace('<tr id="q-', '<tr id="qp-'));
      nq++;
    });
    document.getElementById('stagecap').hidden = nStage <= AUTO_OPEN;
    document.getElementById('stagecap').textContent = nStage > AUTO_OPEN
      ? nStage.toLocaleString() + ' quests match only in their stages, too many to open them all. Click a quest\'s stages button to see them, or add a word to the search.' : '';
    D.ggroups.forEach(function (g, i) { fill(G, gRows[i], document.getElementById(g.id), 0, g.n, 'globals'); });
    D.qgroups.forEach(function (g, i) { fill(Q, qRows[i], document.getElementById(g.id), 0, g.n, 'quests'); });
    document.getElementById('h-globals').hidden = ng === 0;
    document.getElementById('h-quests').hidden = nq === 0;
    document.getElementById('count').textContent = ng.toLocaleString() + ' globals · ' + nq.toLocaleString() + ' quests';
    document.getElementById('nomatch').hidden = ng + nq > 0;
  }
  document.getElementById('qclear').addEventListener('click', function () {
    q.value = ''; q.dispatchEvent(new Event('input')); q.focus();
  });
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(render, 150); }
  // a new search lets stage panels the reader closed open by themselves again
  q.addEventListener('input', function () { Object.keys(openQ).forEach(function (k) { if (!openQ[k]) delete openQ[k]; }); later(); });
  show.addEventListener('change', render);
  src.addEventListener('change', render);
  mode.addEventListener('change', function () { try { localStorage.setItem(MKEY, mode.value); } catch (e) {} render(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== q && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  });
  var toast = document.getElementById('toast'), tt;
  function say(text) { toast.textContent = text; toast.hidden = false; clearTimeout(tt); tt = setTimeout(function () { toast.hidden = true; }, 1600); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button.cp');
    if (b) {
      var text = b.dataset.c;
      var done = function () { say('Copied: ' + text); };
      var fallback = function () {
        var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(ta);
        if (ok) done(); else say('Copy was blocked. Select the text and press Ctrl+C: ' + text);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
      return;
    }
    var s = e.target.closest('button.st');
    if (s) {
      var k = s.dataset.k, row0 = s.closest('tr');
      openQ[k] = s.getAttribute('aria-expanded') !== 'true';
      render();
      // scroll to the copy the reader clicked (the Most asked for copy has the id qp-...)
      var r = document.getElementById((row0 && row0.id.indexOf('qp-') === 0 ? 'qp-' : 'q-') + k);
      if (r) r.scrollIntoView({ block: 'nearest' });
      return;
    }
    var all = e.target.closest('button.more-q');
    if (all) {
      // replace only the "+N more" button: the first three links, "+N other records" and the highlighting stay
      var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      all.outerHTML = all.dataset.all.split(' ').map(function (x) { return '<button class="qlink" data-q="' + esc(x) + '" title="Show this quest">' + hl(x, terms) + '</button>'; }).join('<br>');
      return;
    }
    var ql = e.target.closest('button.qlink');
    if (ql && ql.dataset.q) {
      var edid = ql.dataset.q;
      q.value = edid; show.value = 'all'; src.value = ''; openQ[edid] = true; render();
      var row = document.getElementById('q-' + edid);
      if (row) row.scrollIntoView({ block: 'center' });
      say('Now showing ' + edid + '. Clear the search to see everything.');
    }
  });
  // Your load order: one prefix box per add-on file
  var lo = document.getElementById('lo-rows');
  function drawLo() {
    lo.innerHTML = files.filter(function (f) { return f.n > 0 && f.src !== 'base'; }).map(function (f) {
      var hint = f.kind === 'medium' ? 'FD + 2 hex digits' : f.kind === 'light' ? 'FE + 3 hex digits' : '2 hex digits';
      return '<tr><td><code>' + esc(f.file) + '</code></td><td>' + esc(f.label) + '</td><td>' + f.kind + '</td>' +
        '<td><span class="pfxcell"><input class="pfx' + (prefix[f.file] !== f.def ? ' changed' : '') + '" data-f="' + esc(f.file) + '" value="' + esc(prefix[f.file]) +
        '" maxlength="' + (f.kind === 'medium' ? 4 : f.kind === 'light' ? 5 : 2) +
        '" spellcheck="false" title="Type your prefix and press Enter" aria-label="Prefix for ' + esc(f.file) + ' (editable)"> <small>' + hint +
        (prefix[f.file] !== f.def ? ' &middot; changed (default ' + f.def + ')' : '') + '</small></span></td>' +
        '<td class="num">' + f.n.toLocaleString() + '</td></tr>';
    }).join('');
  }
  function valid(f, v) {
    return f.kind === 'medium' ? /^FD[0-9A-F]{2}$/.test(v) : f.kind === 'light' ? /^FE[0-9A-F]{3}$/.test(v) : /^[0-9A-F]{2}$/.test(v) && v !== 'FD' && v !== 'FE';
  }
  lo.addEventListener('change', function (e) {
    var i = e.target.closest('input.pfx'); if (!i) return;
    var f = byFile[i.dataset.f], v = i.value.trim().toUpperCase();
    if (!valid(f, v)) { i.classList.add('bad'); return; }
    i.classList.remove('bad'); prefix[f.file] = v;
    // store only the prefixes the reader changed, so a later build's new defaults still reach them
    var out = {}, any = false;
    files.forEach(function (ff) { if (prefix[ff.file] !== ff.def) { out[ff.file] = prefix[ff.file]; any = true; } });
    try { if (any) localStorage.setItem(KEY, JSON.stringify(out)); else localStorage.removeItem(KEY); } catch (err) {}
    drawLo(); render();
  });
  document.getElementById('lo-reset').addEventListener('click', function () {
    defaults(); try { localStorage.removeItem(KEY); } catch (err) {} drawLo(); render();
  });
  drawLo();
  document.querySelectorAll('details.fold').forEach(function (d) {
    var hint = d.querySelector('.ovhint');
    function setHint() { hint.textContent = d.open ? 'click to hide' : 'click to show ' + d.dataset.what; }
    try { if (localStorage.getItem(d.dataset.key) === 'closed') d.open = false; } catch (e) {}
    setHint();
    d.addEventListener('toggle', function () {
      setHint();
      try { localStorage.setItem(d.dataset.key, d.open ? 'open' : 'closed'); } catch (e) {}
    });
    document.querySelectorAll('a[href="#' + d.parentNode.id + '"]').forEach(function (link) {
      link.addEventListener('click', function () { d.open = true; });
    });
  });
  render();
})();
