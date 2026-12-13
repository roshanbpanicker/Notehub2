/* ==========================================================================
   Notes Hub — application logic
   Hash-based single-page app. No build step, no dependencies.
   Routes:
     #/                                   home
     #/departments                        home, scrolled to departments
     #/dept/<dept>                        department page (semester grid)
     #/dept/<dept>/sem/<n>                semester page (subject grid)
     #/dept/<dept>/sem/<n>/sub/<subject>  subject dashboard
     #/dept/.../sub/<subject>/<resource>  notes | syllabus | model | pyq | series | youtube | important | revision
     #/calendar   #/about   #/page/<contact|privacy|terms|feedback>
   ========================================================================== */
(function () {
  'use strict';

  const NH = window.NH;
  const { SITE, DEPARTMENTS, FEATURES, RESOURCES, SEM_ICONS } = NH;

  /* ---------- Helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  const app = $('#app');

  const hrefDept = (d) => `#/dept/${d}`;
  const hrefSem = (d, s) => `#/dept/${d}/sem/${s}`;
  const hrefSub = (d, s, sub) => `#/dept/${d}/sem/${s}/sub/${sub}`;
  const hrefRes = (d, s, sub, r) => `${hrefSub(d, s, sub)}/${r}`;

  const stickerStyle = (d, rot) => `--sc:${d.color};--sf:${d.fg};--rot:${rot}deg`;

  function breadcrumb(items) {
    return `<nav class="breadcrumb" aria-label="Breadcrumb"><ol>${items
      .map((it, i) => (i === items.length - 1
        ? `<li aria-current="page">${esc(it[0])}</li>`
        : `<li><a href="${it[1]}">${esc(it[0])}</a></li>`))
      .join('')}</ol></nav>`;
  }

  /* ---------- Toast + modal ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  let lastFocus = null;
  function openModal(title, url) {
    lastFocus = document.activeElement;
    const root = $('#modalRoot');
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <header>
            <h3>${esc(title)}</h3>
            <a class="btn btn-sm" href="${esc(url)}" target="_blank" rel="noopener">↗ New tab</a>
            <button class="btn btn-sm btn-primary" type="button" data-action="close-modal" id="modalClose">✕ Close</button>
          </header>
          <iframe src="${esc(url)}" title="${esc(title)}"></iframe>
        </div>
      </div>`;
    $('#modalClose').focus();
  }
  function closeModal() {
    const root = $('#modalRoot');
    if (!root.innerHTML) return false;
    root.innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    return true;
  }

  /* ---------- Theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    $('#themeBtn').textContent = t === 'dark' ? '☀️' : '🌙';
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0B1226' : '#F8FAFF');
  }
  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    store.set('nh-theme', next);
    applyTheme(next);
  }

  /* ---------- Study streak ---------- */
  function updateStreak() {
    const today = isoDate(new Date());
    let s;
    try { s = JSON.parse(store.get('nh-streak')); } catch (e) { s = null; }
    if (!s || typeof s.count !== 'number') s = { last: null, count: 0 };
    if (s.last !== today) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      s.count = s.last === isoDate(y) ? s.count + 1 : 1;
      s.last = today;
      store.set('nh-streak', JSON.stringify(s));
    }
    return s.count;
  }
  const STREAK = updateStreak();

  /* ---------- Next exam (for the countdown widget) ---------- */
  function nextExam() {
    const today = parseISO(isoDate(new Date()));
    const exams = NH.EVENTS.filter((e) => e.type === 'exam').sort((a, b) => a.date.localeCompare(b.date));
    for (const e of exams) {
      const start = parseISO(e.date), end = parseISO(e.end || e.date);
      if (end < today) continue;
      if (start <= today) return { title: e.title, days: 0 };
      return { title: e.title, days: Math.round((start - today) / 86400000) };
    }
    return null;
  }

  /* ======================================================================
     HOME
     ====================================================================== */
  const HERO_SVG = `
  <svg viewBox="0 0 560 390" role="img" aria-label="Two students studying at a desk with a laptop, books and a graduation cap">
    <g stroke="#14213D" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="280" cy="190" r="165" fill="#FFE45E"/>
      <!-- sparkles -->
      <path d="M60 70v22M49 81h22" fill="none" stroke="#2B59FF"/><path d="M505 255v18M496 264h18" fill="none" stroke="#D63D3D"/>
      <!-- student 1 -->
      <rect x="48" y="215" width="86" height="100" rx="30" fill="#5ED6A0"/>
      <circle cx="91" cy="180" r="30" fill="#FFD7B5"/>
      <path d="M61 176c2-26 22-36 42-30 14 4 22 16 20 30-12-12-34-14-62 0z" fill="#14213D"/>
      <circle cx="81" cy="184" r="2.6" fill="#14213D" stroke="none"/><circle cx="102" cy="184" r="2.6" fill="#14213D" stroke="none"/>
      <path d="M83 196q8 7 16 0" fill="none"/>
      <!-- student 2 -->
      <rect x="448" y="215" width="86" height="100" rx="30" fill="#FF8A4C"/>
      <circle cx="491" cy="180" r="30" fill="#E8B58C"/>
      <path d="M462 176c3-18 17-26 31-24 14 2 24 12 26 24-14-8-34-9-57 0z" fill="#14213D"/>
      <circle cx="481" cy="184" r="2.6" fill="#14213D" stroke="none"/><circle cx="502" cy="184" r="2.6" fill="#14213D" stroke="none"/>
      <path d="M483 196q8 7 16 0" fill="none"/>
      <!-- grad cap on student 2 -->
      <g class="float-cap">
        <path d="M491 124l56 20-56 20-56-20z" fill="#14213D"/>
        <path d="M463 156v-12l28 10 28-10v12c-8 8-48 8-56 0z" fill="#2B59FF"/>
        <path d="M545 146v32" fill="none"/><circle cx="545" cy="182" r="5" fill="#FFE45E"/>
      </g>
      <!-- desk -->
      <rect x="20" y="306" width="520" height="18" rx="6" fill="#2B59FF"/>
      <path d="M60 324v50M500 324v50" fill="none" stroke-width="8"/>
      <!-- laptop -->
      <rect x="180" y="206" width="170" height="100" rx="10" fill="#14213D"/>
      <rect x="192" y="218" width="146" height="76" rx="4" fill="#0E1730" stroke="none"/>
      <path d="M204 234h46" stroke="#FFE45E" stroke-width="5" fill="none"/>
      <path d="M214 248h70" stroke="#2B59FF" stroke-width="5" fill="none"/>
      <path d="M214 262h38M260 262h40" stroke="#5ED6A0" stroke-width="5" fill="none"/>
      <path d="M204 276h30" stroke="#D63D3D" stroke-width="5" fill="none"/>
      <path d="M160 306h210l-14 -12h-182z" fill="#F8FAFF"/>
      <!-- books -->
      <rect x="372" y="278" width="92" height="28" rx="4" fill="#D63D3D"/><path d="M388 278v28" fill="none"/>
      <rect x="380" y="250" width="80" height="28" rx="4" fill="#FFB400"/><path d="M396 250v28" fill="none"/>
      <rect x="376" y="222" width="76" height="28" rx="4" fill="#5ED6A0"/><path d="M392 222v28" fill="none"/>
      <!-- pencil -->
      <path d="M140 296l36-10" stroke="#FFB400" stroke-width="7" fill="none"/>
    </g>
  </svg>`;

  function pageHome(scrollTo) {
    const subjCount = NH.totalSubjects();
    const exam = nextExam();
    const goal = 7;
    const pct = Math.min(100, Math.round((Math.min(STREAK, goal) / goal) * 100));

    const stickerStrip = DEPARTMENTS.map((d, i) =>
      `<a class="sticker lg" href="${hrefDept(d.id)}" style="${stickerStyle(d, i % 2 ? 5 : -6)}" title="${esc(d.name)}">${esc(d.code)}</a>`).join('');

    const deptCards = DEPARTMENTS.map((d, i) => `
      <a class="card dept-card" href="${hrefDept(d.id)}" style="${stickerStyle(d, i % 2 ? 4 : -5)}">
        <span class="sticker" aria-hidden="true">${d.icon}</span>
        <span class="tag ${d.id === 'eee' ? 'yellow' : 'ink'} code">${esc(d.code)}</span>
        <h3>${esc(d.name)}</h3>
        <p>${esc(d.short)}</p>
        <span class="card-link">Open department</span>
      </a>`).join('');

    const featureCards = FEATURES.map((f, i) => `
      <article class="card note-card lift">
        <span class="tape" aria-hidden="true"></span>
        <span class="tag ${f.cls}">${esc(f.tag)}</span>
        <div class="f-icon" aria-hidden="true">${f.icon}</div>
        <h3>${esc(f.title)}</h3>
        <p>${esc(f.text)}</p>
        ${i === 6 ? '<span class="stamp" aria-hidden="true">Topper\'s pick</span>' : ''}
      </article>`).join('');

    const trending = NH.TRENDING.map((t, i) => `
      <li><a href="${hrefRes(t.dept, t.sem, t.sub, t.res)}"><span class="n">${pad(i + 1)}</span><span>${esc(t.title)}</span></a></li>`).join('');

    const stamps = ['<span class="stamp">First visit</span>']
      .concat(STREAK >= 3 ? ['<span class="stamp blue">3-day streak</span>'] : [])
      .concat(STREAK >= 7 ? ['<span class="stamp ink">7-day streak</span>'] : []).join('');

    const html = `
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <p class="eyebrow">Notes Hub · built for engineering students</p>
          <h1>Study smarter with <mark>Notes Hub</mark></h1>
          <p class="hero-lead">Notes, syllabus, model and previous year papers, series exams, video playlists and quick revision for every branch and semester — all in one notebook-style place.</p>
          <div class="pills"><span class="pill">Familiar</span><span class="pill">Playful</span><span class="pill">Rewarding</span></div>
          <div class="hero-cta">
            <button class="btn btn-primary" type="button" data-scroll="departments">Explore Departments</button>
            <button class="btn" type="button" data-action="search">🔍 Search Notes</button>
          </div>
          <button class="cmd" type="button" data-action="search" data-q="dbms module 4 pyq" aria-label="Open search">
            <span aria-hidden="true">🔍</span>
            <span class="cmd-text">dbms module 4 pyq<span class="cmd-caret"></span></span>
            <kbd>/</kbd>
          </button>
          <div class="cmd-chips">
            <button class="chip active" type="button" data-action="search" data-q="cse">CSE</button>
            <button class="chip" type="button" data-action="search" data-q="semester 4">Sem 4</button>
            <button class="chip" type="button" data-action="search" data-q="pyq">PYQ</button>
          </div>
          <p class="margin-note">press / anywhere to search, like a code editor</p>
        </div>
        <div class="hero-art">
          ${HERO_SVG}
          <div class="art-tag" style="left:2%;top:6%"><span class="tag ink">Notes</span></div>
          <div class="art-tag" style="right:4%;top:2%"><span class="tag blue">PYQ</span></div>
          <div class="art-tag" style="left:30%;bottom:-2%"><span class="tag red">Revision</span></div>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:12px">
      <p class="eyebrow">Branch stickers</p>
      <div class="sticker-strip">${stickerStrip}</div>
      <p class="margin-note" style="margin-top:12px">find your branch by its sticker, names always shown</p>
    </section>

    <section class="section">
      <div class="container widgets">
        <div class="card widget">
          <h3>Trending this week</h3>
          <ul class="trend-list">${trending}</ul>
        </div>
        <div class="card widget">
          <h3>Exam countdown</h3>
          ${exam ? `<div class="countdown">
            <div class="cd-num">${exam.days}</div>
            <div class="cd-text"><strong>${exam.days === 0 ? 'Exam in progress: ' : 'days to '}${esc(exam.title)}</strong><span><a href="#/calendar">See the calendar →</a></span></div>
          </div>` : `<p class="muted">No upcoming exams in the calendar. Add dates in js/data.js.</p>`}
        </div>
        <div class="card widget">
          <h3>Your streak</h3>
          <span class="streak-pill">${STREAK}-day streak</span>
          <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(STREAK, goal)}" aria-label="Progress to a 7-day streak"><i style="width:${pct}%"></i></div>
          <div class="stamps">${stamps}</div>
        </div>
      </div>
    </section>

    <section class="section" id="departments" style="padding-top:20px">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">01 · Departments</p>
          <h2>Pick your <mark>branch</mark></h2>
          <p>Six departments, eight semesters each. Jump straight to the subjects you need.</p>
        </div>
        <div class="grid" style="--min:300px">${deptCards}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">02 · Everything in one place</p>
          <h2>What's inside the <mark>notebook</mark></h2>
          <p>${subjCount} subjects, each with a dashboard of eight kinds of study material.</p>
        </div>
        <div class="grid" style="--min:250px;row-gap:34px">${featureCards}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">03 · A peek inside</p>
          <h2>Formulas and code get <mark>their own look</mark></h2>
          <p>Quick revision cards show formulas on blueprint sheets and algorithms in code cards.</p>
        </div>
        <div class="showcase">
          <div class="blueprint">
            <div class="bp-label">Blueprint · Formula sheet</div>
            <div class="bp-formula">V = I × R</div>
            <div class="bp-sub">P = V × I = I²R</div>
            <div class="bp-note">Basic Electrical Engineering</div>
          </div>
          <div class="codecard">
            <div class="cc-bar"><i></i><i></i><i></i><span>binary_search.txt</span></div>
<pre><span class="c-com">// quick revision</span>
lo = 0; hi = n - 1
<span class="c-key">while</span> lo ≤ hi:
  mid = (lo + hi) / 2
  <span class="c-key">if</span> a[mid] == key: <span class="c-key">return</span> mid
<span class="c-com">// O(log n)</span></pre>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container contrib-grid">
        <div>
          <p class="eyebrow">04 · Community</p>
          <h2 style="font-size:clamp(1.8rem,3.6vw,2.6rem)">Every share earns a <mark>stamp</mark></h2>
          <p class="muted">Got great handwritten notes or a clean question paper? Send it in and help the next batch.</p>
          <div class="hero-cta" style="margin-top:18px">
            <button class="btn btn-primary" type="button" data-scroll="departments">Browse notes</button>
            <a class="btn" href="#/page/contact">Share yours</a>
          </div>
          <p class="margin-note">every upload earns a stamp</p>
        </div>
        <div class="card board">
          <h3>Top contributors (sample)</h3>
          <ol>${NH.CONTRIBUTORS.map((c, i) => `<li><span class="rank">${i + 1}</span>${esc(c.name)}<span class="cnt">${c.notes} notes</span></li>`).join('')}</ol>
        </div>
      </div>
    </section>`;

    return { title: 'Notes Hub — Notes, Papers & Syllabus for Engineering Students', nav: scrollTo ? 'departments' : 'home', html, scrollTo };
  }

  /* ======================================================================
     DEPARTMENT / SEMESTER / SUBJECT
     ====================================================================== */
  function pageDept(dept) {
    const cards = Array.from({ length: 8 }, (_, i) => {
      const n = i + 1;
      const count = NH.getSubjects(dept.id, n).length;
      return `<a class="card sem-card" href="${hrefSem(dept.id, n)}">
        <div class="sem-icon" aria-hidden="true">${SEM_ICONS[i]}</div>
        <h3>Semester ${n}</h3>
        <p>${count} subjects</p>
      </a>`;
    }).join('');
    const html = `<div class="container page">
      ${breadcrumb([['Home', '#/'], [dept.code]])}
      <div class="banner" style="--bc:${dept.color};--bf:${dept.fg}">
        <span class="sticker" aria-hidden="true">${dept.icon}</span>
        <div>
          <span class="tag yellow">${esc(dept.code)}</span>
          <h1>${esc(dept.name)}</h1>
          <p>${esc(dept.desc)}</p>
          <div class="banner-chips"><span>8 semesters</span><span>${[1,2,3,4,5,6,7,8].reduce((a, s) => a + NH.getSubjects(dept.id, s).length, 0)} subjects</span></div>
        </div>
      </div>
      <div class="section-head" style="margin-bottom:20px"><h2>Choose your semester</h2></div>
      <div class="grid" style="--min:200px">${cards}</div>
    </div>`;
    return { title: `${dept.code} · Notes Hub`, nav: 'departments', html };
  }

  function pageSem(dept, sem) {
    const subs = NH.getSubjects(dept.id, sem);
    const cards = subs.map((s) => `
      <a class="card subject-card" href="${hrefSub(dept.id, sem, s.id)}" data-name="${esc(s.name.toLowerCase())}">
        <span class="s-icon" aria-hidden="true">${s.icon}</span>
        <h3>${esc(s.name)}</h3>
        <span class="count">${NH.resourceCount(s)} resources</span>
      </a>`).join('');
    const html = `<div class="container page">
      ${breadcrumb([['Home', '#/'], [dept.code, hrefDept(dept.id)], [`Semester ${sem}`]])}
      <div class="page-title">
        <span class="tag ink">${esc(dept.code)} · SEM ${sem}</span>
        <h1 style="margin-top:10px">Semester ${sem} <mark>subjects</mark></h1>
        <p>${esc(dept.name)}</p>
      </div>
      <div class="toolbar">
        <label class="field"><span class="ico" aria-hidden="true">🔍</span>
          <input id="subjectFilter" type="search" placeholder="Filter subjects…" aria-label="Filter subjects" autocomplete="off" /></label>
        <span class="mono muted" id="subjectCount">${subs.length} subjects</span>
      </div>
      <div class="grid" id="subjectGrid" style="--min:260px">${cards}</div>
      <div class="empty" id="subjectEmpty" hidden>No subject matches that search.</div>
    </div>`;
    return {
      title: `Semester ${sem} · ${dept.code} · Notes Hub`, nav: 'departments', html,
      init() {
        const input = $('#subjectFilter');
        input.addEventListener('input', () => {
          const q = input.value.trim().toLowerCase();
          let shown = 0;
          $$('#subjectGrid .subject-card').forEach((c) => {
            const ok = !q || c.dataset.name.includes(q);
            c.hidden = !ok;
            if (ok) shown++;
          });
          $('#subjectEmpty').hidden = shown > 0;
          $('#subjectCount').textContent = `${shown} subject${shown === 1 ? '' : 's'}`;
        });
      }
    };
  }

  function pageSubject(dept, sem, sub) {
    const cards = RESOURCES.map((r) => `
      <a class="card res-card" href="${hrefRes(dept.id, sem, sub.id, r.id)}">
        <span class="tag ${r.cls}">${esc(r.tag)}</span>
        <span class="r-icon" aria-hidden="true">${r.icon}</span>
        <h3>${esc(r.title)}</h3>
        <p>${esc(r.desc)}</p>
        <span class="card-link">Open</span>
      </a>`).join('');
    const html = `<div class="container page">
      ${breadcrumb([['Home', '#/'], [dept.code, hrefDept(dept.id)], [`Semester ${sem}`, hrefSem(dept.id, sem)], [sub.name]])}
      <div class="banner" style="--bc:${dept.color};--bf:${dept.fg}">
        <span class="sticker" aria-hidden="true">${sub.icon}</span>
        <div>
          <span class="tag yellow">${esc(dept.code)} · SEM ${sem}</span>
          <h1>${esc(sub.name)}</h1>
          <p>Everything for this subject in one dashboard — pick a resource below.</p>
          <div class="banner-chips"><span>${NH.resourceCount(sub)} resources</span><span>${NH.getModules(sub).length} modules</span></div>
        </div>
      </div>
      <div class="grid" style="--min:250px;row-gap:28px">${cards}</div>
    </div>`;
    return { title: `${sub.name} · ${dept.code} · Notes Hub`, nav: 'departments', html };
  }

  /* ======================================================================
     RESOURCE PAGES
     ====================================================================== */
  function resShell(dept, sem, sub, res, intro, body) {
    return `<div class="container page">
      ${breadcrumb([['Home', '#/'], [dept.code, hrefDept(dept.id)], [`Semester ${sem}`, hrefSem(dept.id, sem)], [sub.name, hrefSub(dept.id, sem, sub.id)], [res.title]])}
      <div class="page-title">
        <span class="tag ${res.cls}">${esc(res.tag)}</span>
        <h1 style="margin-top:10px">${res.icon} ${esc(sub.name)}</h1>
        <p>${esc(intro)}</p>
      </div>
      ${body}
    </div>`;
  }

  /* --- Notes --- */
  function resNotes(dept, sem, sub, res) {
    const mods = NH.getModules(sub);
    const jump = mods.map((_, i) => `<button class="chip" type="button" data-jump="mod-${i + 1}">Module ${i + 1}</button>`).join('');
    const cards = mods.map((m, i) => {
      const url = NH.pdfUrl(dept.id, sem, sub.id, `module-${i + 1}`);
      const open = i === 0;
      return `<article class="card module-card" id="mod-${i + 1}">
        <div class="mod-head"><span class="tag ink">MODULE ${i + 1}</span><h3>${esc(m.title.replace(/^Module \d+:\s*/, ''))}</h3></div>
        <p>Covers: ${m.topics.map(esc).join(' · ')}</p>
        <div class="actions">
          <button class="btn btn-sm btn-primary" type="button" data-pdf-toggle="pdf-${i}" aria-expanded="${open}" aria-controls="pdf-${i}">${open ? '🙈 Hide preview' : '👁 Preview'}</button>
          <a class="btn btn-sm" href="${esc(url)}" download target="_blank" rel="noopener">⬇ Download</a>
          <a class="btn btn-sm" href="${esc(url)}" target="_blank" rel="noopener">↗ Open in new tab</a>
          <button class="btn btn-sm" type="button" data-pdf-full="pdf-${i}">⛶ Full screen</button>
        </div>
        <div class="pdf-wrap" id="pdf-${i}" ${open ? '' : 'hidden'}>
          <iframe title="${esc(sub.name)} module ${i + 1} PDF" ${open ? `src="${esc(url)}"` : `data-src="${esc(url)}"`} loading="lazy"></iframe>
        </div>
      </article>`;
    }).join('');
    const body = `<div class="jump" aria-label="Jump to module">${jump}</div>${cards}
      <p class="hint">PDFs here are placeholders — set SITE.pdfBase in js/data.js to use your own files.</p>`;
    return { title: `Notes · ${sub.name} · Notes Hub`, nav: 'departments', html: resShell(dept, sem, sub, res, 'Module-wise notes with an embedded PDF viewer.', body) };
  }

  /* --- Syllabus --- */
  function resSyllabus(dept, sem, sub, res) {
    const mods = NH.getModules(sub);
    const topics = mods.reduce((a, m) => a + m.topics.length, 0);
    const items = mods.map((m, i) => `
      <div class="card acc-item ${i === 0 ? 'open' : ''}">
        <button class="acc-head" type="button" aria-expanded="${i === 0}" aria-controls="acc-${i}" data-acc>
          <span class="mod-no">Module ${i + 1}</span>
          <strong>${esc(m.title.replace(/^Module \d+:\s*/, ''))}</strong>
          <span class="chev" aria-hidden="true">⌄</span>
        </button>
        <div class="acc-body" id="acc-${i}"><div><ul>${m.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div></div>
      </div>`).join('');
    const url = NH.pdfUrl(dept.id, sem, sub.id, 'syllabus');
    const body = `<div class="acc-tools">
        <span class="meta">${mods.length} modules · ${topics} topics</span>
        <button class="btn btn-sm" type="button" data-acc-all="open">Expand all</button>
        <button class="btn btn-sm" type="button" data-acc-all="close">Collapse all</button>
        <a class="btn btn-sm btn-yellow" href="${esc(url)}" target="_blank" rel="noopener">⬇ Syllabus PDF</a>
      </div>
      <div class="accordion">${items}</div>`;
    return { title: `Syllabus · ${sub.name} · Notes Hub`, nav: 'departments', html: resShell(dept, sem, sub, res, 'Module-wise syllabus. Tap a module to expand or collapse its topics.', body) };
  }

  /* --- Papers (PYQ / Model / Series) --- */
  function resPapers(kind, intro) {
    return (dept, sem, sub, res) => {
      const cards = NH.getPapers(kind).map((p) => {
        const url = NH.pdfUrl(dept.id, sem, sub.id, p.file);
        return `<article class="card paper-card">
          <span class="tape" aria-hidden="true"></span>
          <span class="tag ${res.cls}">${esc(p.badge)}</span>
          <div class="p-icon" aria-hidden="true">${res.icon}</div>
          <h3>${esc(p.title)}</h3>
          <p class="p-org">🏛 ${esc(p.org)}</p>
          <p class="p-meta">${esc(p.meta)}</p>
          <div class="actions">
            <button class="btn btn-sm btn-primary" type="button" data-preview="${esc(url)}" data-title="${esc(p.title + ' · ' + sub.name)}">👁 Preview</button>
            <a class="btn btn-sm" href="${esc(url)}" download target="_blank" rel="noopener">⬇ Download</a>
          </div>
        </article>`;
      }).join('');
      const body = `<div class="grid" style="--min:280px;row-gap:32px">${cards}</div>
        <p class="hint" style="margin-top:22px">University name comes from SITE.university in js/data.js.</p>`;
      return { title: `${res.title} · ${sub.name} · Notes Hub`, nav: 'departments', html: resShell(dept, sem, sub, res, intro, body) };
    };
  }

  /* --- YouTube --- */
  function resYoutube(dept, sem, sub, res) {
    const channels = NH.CHANNELS.map((c, i) => `
      <a class="card channel-card" href="${esc(c.url)}" target="_blank" rel="noopener">
        <span class="sticker" style="--rot:${i % 2 ? 5 : -6}deg" aria-hidden="true">${c.icon}</span>
        <span><strong>${esc(c.name)}</strong><span>${esc(c.note)}</span></span>
      </a>`).join('');
    const videos = NH.getVideos(sub).map((v) => `
      <article class="card video-card lift">
        <div class="thumb" style="--h:${v.hue}" data-icon="${sub.icon}">
          <span class="play" aria-hidden="true">▶</span><span class="dur">${esc(v.duration)}</span>
        </div>
        <div class="v-body">
          <h3>${esc(v.title)}</h3>
          <div class="v-channel">${esc(v.channel)}</div>
          <div class="v-meta">${v.lessons} lessons · ${esc(v.duration)}</div>
          <a class="btn btn-sm btn-primary" href="${esc(v.url)}" target="_blank" rel="noopener">▶ Watch on YouTube</a>
        </div>
      </article>`).join('');
    const body = `
      <h2 style="font-size:1.5rem;margin-bottom:14px">Recommended channels</h2>
      <div class="grid" style="--min:240px;margin-bottom:38px">${channels}</div>
      <h2 style="font-size:1.5rem;margin-bottom:6px">Playlists for ${esc(sub.name)}</h2>
      <p class="hint">Watch buttons open a YouTube search for this topic. Durations are sample values — swap in real playlist links in js/data.js.</p>
      <div class="grid" style="--min:280px">${videos}</div>`;
    return { title: `YouTube · ${sub.name} · Notes Hub`, nav: 'departments', html: resShell(dept, sem, sub, res, 'Curated video playlists and channels students trust.', body) };
  }

  /* --- Important questions --- */
  function resImportant(dept, sem, sub, res) {
    const groups = NH.getImportant(sub).map((g) => `
      <section class="card q-group">
        <h3><span aria-hidden="true">${g.icon}</span> ${esc(g.title)}</h3>
        <ol class="q-list">${g.items.map((q) => `
          <li class="q-item ${q.hot ? 'hot' : ''}">
            <span class="q">${esc(q.q)}</span>
            ${q.hot ? '<span class="hot-badge">🔥 Highly important</span>' : ''}
            <span class="q-meta">Module ${q.mod} · ${q.marks} marks</span>
          </li>`).join('')}</ol>
      </section>`).join('');
    const body = `<div class="toolbar"><label class="switch"><input type="checkbox" id="onlyHot" /> Show only highly important</label></div>
      <div id="qWrap">${groups}</div>`;
    return {
      title: `Important Questions · ${sub.name} · Notes Hub`, nav: 'departments',
      html: resShell(dept, sem, sub, res, 'Categorised questions. Highly important ones carry a badge.', body),
      init() { $('#onlyHot').addEventListener('change', (e) => $('#qWrap').classList.toggle('only-hot', e.target.checked)); }
    };
  }

  /* --- Quick revision --- */
  function resRevision(dept, sem, sub, res) {
    const cards = NH.getRevision(sub).map((r) => `
      <article class="card rev-card">
        <header><span class="tag red">MODULE ${r.no}</span><h3>${esc(r.title.replace(/^Module \d+:\s*/, ''))}</h3></header>
        <div class="rev-sec"><h4>Summary</h4><p style="margin:0">${esc(r.summary)}</p></div>
        <div class="rev-sec"><h4>Formula</h4><div class="formula">${esc(r.formula)}</div></div>
        <div class="rev-sec"><h4>Key points</h4><ul class="points">${r.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
        <div class="rev-sec"><h4>Definitions</h4><dl>${r.defs.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>
        <div class="rev-sec"><h4>Flowchart</h4><div class="flow">${r.flow.map((f) => `<span>${esc(f)}</span>`).join('<i>→</i>')}</div></div>
      </article>`).join('');
    const body = `<div class="toolbar"><button class="btn btn-sm btn-yellow" type="button" data-action="print">🖨 Print / save as PDF</button></div>
      <div class="grid" style="--min:340px;row-gap:26px">${cards}</div>`;
    return { title: `Quick Revision · ${sub.name} · Notes Hub`, nav: 'departments', html: resShell(dept, sem, sub, res, 'Last-minute revision cards: summary, formula, key points, definitions and flow.', body) };
  }

  const RES_PAGES = {
    notes: resNotes,
    syllabus: resSyllabus,
    model: resPapers('model', 'Model question papers that follow the real exam pattern.'),
    pyq: resPapers('pyq', 'Previous year university question papers.'),
    series: resPapers('series', 'Internal series exam papers.'),
    youtube: resYoutube,
    important: resImportant,
    revision: resRevision
  };

  /* ======================================================================
     CALENDAR
     ====================================================================== */
  function fmtDay(iso) { return parseISO(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
  function fmtRange(e) { return e.end ? `${fmtDay(e.date)} – ${fmtDay(e.end)}` : fmtDay(e.date); }
  const eventsOn = (iso) => NH.EVENTS.filter((e) => e.date <= iso && iso <= (e.end || e.date));

  function pageCalendar() {
    const todayIso = isoDate(new Date());
    const list = (type) => NH.EVENTS.filter((e) => e.type === type).sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => `<li class="${(e.end || e.date) < todayIso ? 'past' : ''}"><span class="when">${esc(fmtRange(e))}</span><span>${esc(e.title)}</span></li>`).join('');
    const html = `<div class="container page">
      ${breadcrumb([['Home', '#/'], ['Academic Calendar']])}
      <div class="page-title">
        <span class="tag red">CALENDAR</span>
        <h1 style="margin-top:10px">Academic <mark>calendar</mark></h1>
        <p>Exam dates and holidays. These are sample dates — edit EVENTS in js/data.js.</p>
      </div>
      <div class="cal-layout">
        <div class="card cal">
          <div class="cal-head">
            <button class="icon-btn" id="calPrev" type="button" aria-label="Previous month">‹</button>
            <h2 id="calTitle" aria-live="polite"></h2>
            <button class="btn btn-sm" id="calToday" type="button">Today</button>
            <button class="icon-btn" id="calNext" type="button" aria-label="Next month">›</button>
          </div>
          <div class="cal-dow" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
          <div class="cal-grid" id="calGrid"></div>
          <div class="legend"><span><i style="background:var(--margin)"></i>Exam</span><span><i style="background:#1A8F5F"></i>Holiday</span><span><i style="background:var(--blue)"></i>Event</span></div>
          <div class="day-detail" id="dayDetail" aria-live="polite">Tap a date to see what's on.</div>
        </div>
        <div class="cal-side">
          <div class="card widget"><h3>📝 Exam dates</h3><ul class="ev-list">${list('exam')}</ul></div>
          <div class="card widget"><h3>🌴 Holiday list</h3><ul class="ev-list">${list('holiday')}</ul></div>
        </div>
      </div>
    </div>`;
    return {
      title: 'Academic Calendar · Notes Hub', nav: 'calendar', html,
      init() {
        const now = new Date();
        let y = now.getFullYear(), m = now.getMonth(), sel = null;
        const draw = () => {
          $('#calTitle').textContent = new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
          const first = new Date(y, m, 1).getDay();
          const dim = new Date(y, m + 1, 0).getDate();
          let cells = '<div class="cal-day blank"></div>'.repeat(first);
          for (let d = 1; d <= dim; d++) {
            const iso = `${y}-${pad(m + 1)}-${pad(d)}`;
            const evs = eventsOn(iso);
            cells += `<button class="cal-day${iso === todayIso ? ' today' : ''}${iso === sel ? ' sel' : ''}" type="button" data-day="${iso}" aria-label="${esc(fmtDay(iso))}${evs.length ? ', ' + evs.map((e) => esc(e.title)).join(', ') : ''}">
              <span class="d">${d}</span>
              ${evs.slice(0, 2).map((e) => `<span class="ev ${e.type}" title="${esc(e.title)}">${esc(e.title)}</span>`).join('')}
              ${evs.length > 2 ? `<span class="q-meta">+${evs.length - 2} more</span>` : ''}
            </button>`;
          }
          $('#calGrid').innerHTML = cells;
        };
        $('#calPrev').addEventListener('click', () => { m--; if (m < 0) { m = 11; y--; } draw(); });
        $('#calNext').addEventListener('click', () => { m++; if (m > 11) { m = 0; y++; } draw(); });
        $('#calToday').addEventListener('click', () => { y = now.getFullYear(); m = now.getMonth(); draw(); });
        $('#calGrid').addEventListener('click', (e) => {
          const b = e.target.closest('[data-day]');
          if (!b) return;
          sel = b.dataset.day;
          draw();
          const evs = eventsOn(sel);
          $('#dayDetail').innerHTML = `<strong>${esc(parseISO(sel).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</strong>` +
            (evs.length ? `<ul class="ev-list" style="margin-top:10px">${evs.map((x) => `<li><span class="when">${esc(x.type)}</span><span>${esc(x.title)}</span></li>`).join('')}</ul>` : '<p class="muted" style="margin:6px 0 0">Nothing scheduled.</p>');
        });
        draw();
      }
    };
  }

  /* ======================================================================
     INFO PAGES + 404
     ====================================================================== */
  function pageInfo(key) {
    const info = NH.INFO[key];
    if (!info) return page404();
    let extra = '';
    if (key === 'about') {
      extra = `<div class="cmd-chips" style="margin-top:18px">${FEATURES.map((f) => `<span class="chip">${f.icon} ${esc(f.title)}</span>`).join('')}</div>`;
    }
    if (key === 'contact') {
      extra = `<p><a class="btn btn-primary" href="mailto:${esc(SITE.email)}">✉️ ${esc(SITE.email)}</a></p>`;
    }
    if (info.form) {
      extra = `<form class="form" id="feedbackForm">
        <label>Your name<input name="name" required autocomplete="name" /></label>
        <label>Email<input name="email" type="email" required autocomplete="email" /></label>
        <label>Message<textarea name="msg" rows="5" required></textarea></label>
        <div><button class="btn btn-primary" type="submit">Send feedback</button></div>
      </form>`;
    }
    const html = `<div class="container page">
      ${breadcrumb([['Home', '#/'], [info.title]])}
      <article class="card info">
        <p class="margin-note">${esc(info.note)}</p>
        <h1><span aria-hidden="true">${info.icon}</span> ${esc(info.title)}</h1>
        ${info.body.map((p) => `<p>${esc(p)}</p>`).join('')}
        ${extra}
      </article>
    </div>`;
    return {
      title: `${info.title} · Notes Hub`, nav: key === 'about' ? 'about' : '', html,
      init() {
        const f = $('#feedbackForm');
        if (!f) return;
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const d = new FormData(f);
          const body = `Name: ${d.get('name')}\nEmail: ${d.get('email')}\n\n${d.get('msg')}`;
          window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Notes Hub feedback')}&body=${encodeURIComponent(body)}`;
          toast('Opening your mail app…');
        });
      }
    };
  }

  function page404() {
    return {
      title: 'Not found · Notes Hub', nav: '',
      html: `<div class="container page"><article class="card info"><p class="margin-note">oops, this page isn't in the notebook</p>
        <h1>404 · Page not found</h1><p>The page you're looking for doesn't exist or has moved.</p>
        <p><a class="btn btn-primary" href="#/">Back to home</a> <button class="btn" type="button" data-action="search">🔍 Search</button></p></article></div>`
    };
  }

  /* ======================================================================
     ROUTER
     ====================================================================== */
  function resolve(p) {
    const a = p[0];
    if (!a) return pageHome();
    if (a === 'departments') return pageHome('departments');
    if (a === 'calendar') return pageCalendar();
    if (a === 'about') return pageInfo('about');
    if (a === 'page') return pageInfo(p[1]);
    if (a === 'dept') {
      const dept = NH.getDept(p[1]);
      if (!dept) return page404();
      if (p.length === 2) return pageDept(dept);
      if (p[2] === 'sem') {
        const sem = Number(p[3]);
        if (!(sem >= 1 && sem <= 8)) return page404();
        if (p.length === 4) return pageSem(dept, sem);
        if (p[4] === 'sub') {
          const sub = NH.getSubject(dept.id, sem, p[5]);
          if (!sub) return page404();
          if (p.length === 6) return pageSubject(dept, sem, sub);
          const res = RESOURCES.find((r) => r.id === p[6]);
          if (!res || !RES_PAGES[res.id]) return page404();
          return RES_PAGES[res.id](dept, sem, sub, res);
        }
      }
    }
    return page404();
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch (e) { return s; } });
    closeSearch();
    closeNav();
    const r = resolve(parts);
    document.title = r.title;
    app.innerHTML = r.html;
    $$('.nav-links a').forEach((a) => a.classList.toggle('active', a.dataset.nav === r.nav));
    if (r.init) r.init();
    if (r.scrollTo) {
      const el = document.getElementById(r.scrollTo);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
    } else {
      window.scrollTo(0, 0);
    }
    app.focus({ preventScroll: true });
  }

  /* ======================================================================
     GLOBAL SEARCH
     ====================================================================== */
  const ALIASES = {
    'operating-systems': 'os', 'database-management-systems': 'dbms', 'computer-networks': 'cn',
    'design-and-analysis-of-algorithms': 'daa algo', 'software-engineering': 'se', 'compiler-design': 'cd',
    'computer-organization-and-architecture': 'coa', 'data-structures': 'ds dsa', 'machine-learning': 'ml',
    'artificial-intelligence': 'ai', 'object-oriented-programming-using-java': 'oop java', 'internet-of-things': 'iot',
    'natural-language-processing': 'nlp', 'digital-signal-processing': 'dsp', 'formal-languages-and-automata-theory': 'flat toc',
    'object-oriented-programming': 'oop', 'cryptography-and-network-security': 'cns', 'deep-learning': 'dl'
  };
  const CAT_ORDER = ['Departments', 'Semesters', 'Subjects', 'Modules', 'Notes', 'Question Papers', 'Syllabus', 'YouTube', 'Study Tools'];
  let INDEX = null;

  function buildIndex() {
    const idx = [];
    const add = (cat, icon, title, sub, href, extra) => idx.push({ cat, icon, title, sub, href, hay: ' ' + `${title} ${sub} ${extra || ''}`.toLowerCase().replace(/[^a-z0-9&+#]+/g, ' ') });
    DEPARTMENTS.forEach((d) => {
      add('Departments', d.icon, d.name, d.code, hrefDept(d.id), d.short);
      for (let s = 1; s <= 8; s++) {
        add('Semesters', SEM_ICONS[s - 1], `Semester ${s} — ${d.code}`, d.name, hrefSem(d.id, s), `sem ${s}`);
        NH.getSubjects(d.id, s).forEach((sub) => {
          const alias = ALIASES[sub.id] || '';
          const where = `${d.code} · Semester ${s}`;
          const base = hrefSub(d.id, s, sub.id);
          const key = `${sub.name} ${alias} ${d.code} sem ${s}`;
          add('Subjects', sub.icon, sub.name, where, base, `${alias} ${d.name}`);
          NH.getModules(sub).forEach((m, i) => {
            const t = m.title.replace(/^Module \d+:\s*/, '');
            add('Modules', '🧩', `Module ${i + 1}: ${t}`, `${sub.name} · ${where}`, `${base}/syllabus`, `${key} ${m.topics.join(' ')}`);
            add('Notes', '📚', `${sub.name} — Module ${i + 1} notes`, where, `${base}/notes`, `${key} notes pdf ${t}`);
          });
          add('Syllabus', '📖', `${sub.name} — Syllabus`, where, `${base}/syllabus`, key);
          [['pyq', 'Previous Year Questions', '📄', 'pyq previous year questions university exam 2025 2024 2023'],
           ['model', 'Model Question Papers', '📝', 'model question papers'],
           ['series', 'Series Exam Papers', '📑', 'series exam internal papers']].forEach(([r, label, ic, words]) =>
            add('Question Papers', ic, `${sub.name} — ${label}`, where, `${base}/${r}`, `${key} ${words}`));
          NH.getVideos(sub).forEach((v) => add('YouTube', '🎥', v.title, `${v.channel} · ${d.code} Sem ${s}`, `${base}/youtube`, `${key} youtube video playlist ${v.channel}`));
          add('Study Tools', '⭐', `${sub.name} — Important Questions`, where, `${base}/important`, `${key} important questions`);
          add('Study Tools', '⚡', `${sub.name} — Quick Revision`, where, `${base}/revision`, `${key} quick revision formulas`);
        });
      }
    });
    return idx;
  }

  const searchEl = () => $('#searchOverlay');
  const inputEl = () => $('#searchInput');
  const expanded = new Set();

  function runSearch() {
    if (!INDEX) INDEX = buildIndex();
    const q = inputEl().value.trim().toLowerCase().replace(/[^a-z0-9&+#]+/g, ' ').trim();
    const out = $('#searchResults');
    let groups;
    if (!q) {
      groups = {
        'Departments': DEPARTMENTS.map((d) => ({ icon: d.icon, title: d.name, sub: d.code, href: hrefDept(d.id) })),
        'Trending this week': NH.TRENDING.map((t) => ({ icon: '🔥', title: t.title, sub: 'Trending', href: hrefRes(t.dept, t.sem, t.sub, t.res) }))
      };
    } else {
      const toks = q.split(' ');
      const hits = [];
      for (const e of INDEX) {
        let ok = true;
        for (const t of toks) if (!e.hay.includes(' ' + t)) { ok = false; break; }
        if (!ok) continue;
        const tl = ' ' + e.title.toLowerCase();
        const score = toks.reduce((a, t) => a + (tl.includes(' ' + t) ? 2 : 0), 0);
        hits.push({ e, score });
      }
      hits.sort((a, b) => b.score - a.score);
      groups = {};
      CAT_ORDER.forEach((c) => { groups[c] = []; });
      hits.forEach(({ e }) => groups[e.cat].push(e));
    }
    let html = '';
    let total = 0;
    Object.keys(groups).forEach((cat) => {
      const items = groups[cat];
      if (!items.length) return;
      total += items.length;
      const limit = expanded.has(cat) || !q ? items.length : 5;
      html += `<section class="sr-group"><h4>${esc(cat)} <span>${items.length}</span></h4>
        ${items.slice(0, limit).map((i) => `<a class="sr-item" href="${i.href}"><span class="sr-ic" aria-hidden="true">${i.icon}</span><span class="sr-t"><b>${esc(i.title)}</b><small>${esc(i.sub)}</small></span></a>`).join('')}
        ${items.length > limit ? `<button class="sr-more" type="button" data-more="${esc(cat)}">Show ${items.length - limit} more</button>` : ''}
      </section>`;
    });
    out.innerHTML = total ? html : `<div class="sr-empty">No results for “${esc(inputEl().value.trim())}”.<br><span class="muted">Try a subject name, an abbreviation like <b>dbms</b> or <b>os</b>, or a branch like <b>cse</b>.</span></div>`;
  }

  function openSearch(q) {
    lastFocus = document.activeElement;
    searchEl().hidden = false;
    document.body.style.overflow = 'hidden';
    expanded.clear();
    inputEl().value = q || '';
    runSearch();
    inputEl().focus();
    inputEl().select();
  }
  function closeSearch() {
    if (searchEl().hidden) return false;
    searchEl().hidden = true;
    document.body.style.overflow = '';
    return true;
  }

  /* ---------- Mobile nav ---------- */
  function closeNav() {
    $('#navLinks').classList.remove('open');
    $('#burger').setAttribute('aria-expanded', 'false');
  }

  /* ======================================================================
     EVENTS
     ====================================================================== */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const el = (sel) => t.closest(sel);

    let n;
    if ((n = el('[data-action="search"]'))) { e.preventDefault(); openSearch(n.dataset.q || ''); return; }
    if ((n = el('[data-action="close-search"]'))) { closeSearch(); return; }
    if (t === searchEl()) { closeSearch(); return; }
    if ((n = el('.sr-item'))) { closeSearch(); return; }
    if ((n = el('[data-more]'))) { expanded.add(n.dataset.more); runSearch(); return; }

    if ((n = el('[data-action="close-modal"]'))) {
      // clicking inside the dialog must not close it, only backdrop or the close button
      if (n.classList.contains('modal-backdrop') && t !== n) return;
      closeModal();
      return;
    }
    if ((n = el('[data-preview]'))) { openModal(n.dataset.title, n.dataset.preview); return; }
    if ((n = el('[data-action="print"]'))) { window.print(); return; }

    if ((n = el('[data-scroll]'))) {
      const target = document.getElementById(n.dataset.scroll);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if ((n = el('[data-jump]'))) {
      const target = document.getElementById(n.dataset.jump);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if ((n = el('[data-pdf-toggle]'))) {
      const wrap = document.getElementById(n.dataset.pdfToggle);
      const ifr = $('iframe', wrap);
      const willOpen = wrap.hidden;
      wrap.hidden = !willOpen;
      if (willOpen && !ifr.getAttribute('src')) ifr.setAttribute('src', ifr.dataset.src);
      n.setAttribute('aria-expanded', String(willOpen));
      n.textContent = willOpen ? '🙈 Hide preview' : '👁 Preview';
      return;
    }
    if ((n = el('[data-pdf-full]'))) {
      const wrap = document.getElementById(n.dataset.pdfFull);
      const ifr = $('iframe', wrap);
      wrap.hidden = false;
      if (!ifr.getAttribute('src')) ifr.setAttribute('src', ifr.dataset.src);
      const btn = $(`[data-pdf-toggle="${n.dataset.pdfFull}"]`);
      if (btn) { btn.setAttribute('aria-expanded', 'true'); btn.textContent = '🙈 Hide preview'; }
      const req = ifr.requestFullscreen || ifr.webkitRequestFullscreen;
      if (req) req.call(ifr); else toast('Full screen is not supported in this browser.');
      return;
    }

    if ((n = el('[data-acc]'))) {
      const item = n.closest('.acc-item');
      const open = !item.classList.contains('open');
      item.classList.toggle('open', open);
      n.setAttribute('aria-expanded', String(open));
      return;
    }
    if ((n = el('[data-acc-all]'))) {
      const open = n.dataset.accAll === 'open';
      $$('.acc-item').forEach((i) => { i.classList.toggle('open', open); $('[data-acc]', i).setAttribute('aria-expanded', String(open)); });
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (document.activeElement && document.activeElement.isContentEditable);
    if (e.key === 'Escape') {
      if (closeModal()) return;
      if (closeSearch()) return;
      closeNav();
      return;
    }
    if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearch();
    }
  });

  inputEl().addEventListener('input', () => { expanded.clear(); runSearch(); });
  inputEl().addEventListener('keydown', (e) => {
    const first = $('.sr-item', $('#searchResults'));
    if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
    if (e.key === 'Enter' && first) { e.preventDefault(); first.click(); }
  });
  $('#searchResults').addEventListener('keydown', (e) => {
    const items = $$('.sr-item', $('#searchResults'));
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[i]).focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); if (i === 0) inputEl().focus(); else items[i - 1].focus(); }
  });

  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#burger').addEventListener('click', () => {
    const open = $('#navLinks').classList.toggle('open');
    $('#burger').setAttribute('aria-expanded', String(open));
  });

  /* ---------- Boot ---------- */
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  $('#year').textContent = new Date().getFullYear();
  $('#ghLink').href = SITE.github;
  $('#liLink').href = SITE.linkedin;
  window.addEventListener('hashchange', route);
  route();
})();
