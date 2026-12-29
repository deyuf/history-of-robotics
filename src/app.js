/* =============================================================
   History of Robot — main application script (ES module)
   - Shared between index.html (main chronicle) and humanoid.html
   - Modern web platform: View Transitions API, <dialog>, ⌘K
     command palette, scroll-driven progress (via CSS), animated
     section reveals.
   - Default language: English. Persisted in localStorage.
   ============================================================= */

  const $  = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const page = document.body.dataset.page || 'main';
  const dataURL = document.body.dataset.data || './data/timeline.json';

  const state = {
    lang: document.documentElement.dataset.lang || 'en',
    data: null,
    cmd: { open: false, query: '', results: [], selected: 0 }
  };

  // ── Helpers ──────────────────────────────────────────────────
  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  // Pick zh / en field by current language; fall back to base key
  const pick = (obj, key) => {
    if (!obj) return '';
    if (state.lang === 'en' && obj[key + 'En'] != null) return obj[key + 'En'];
    return obj[key] != null ? obj[key] : (obj[key + 'En'] || '');
  };

  const ui = () => state.data && state.data.ui ? state.data.ui[state.lang] : {};

  const imageURL = (file, w) =>
    'https://commons.wikimedia.org/wiki/Special:FilePath/' +
    encodeURIComponent(file) + '?width=' + (w || 800);
  const commonsPage = file =>
    'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file);

  const isRomanIndex = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const roman = n => isRomanIndex[n - 1] || String(n);
  const eventAnchor = (era, event) => `${era.id}-${String(event.titleEn || event.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || era.events.indexOf(event)}`;

  // ── Render: i18n swap of static text ─────────────────────────
  function renderStaticI18n() {
    $$('[data-i18n-en]').forEach(el => {
      el.textContent = state.lang === 'en'
        ? (el.dataset.i18nEn || el.dataset.i18nZh || el.textContent)
        : (el.dataset.i18nZh || el.dataset.i18nEn || el.textContent);
    });
  }

  // ── Render: cover (hero) ─────────────────────────────────────
  function renderCover() {
    const d = state.data;
    if (!d) return;
    const u = ui();

    // Title — supports inline HTML (em / br) from the data
    const titleHTML = state.lang === 'en'
      ? (page === 'humanoid'
          ? 'The Humanoid<br/>Robot<span style="color:var(--ink-mute)">,</span> <em>From One Step</em><br/>to Ten Thousand Units'
          : 'From the <em>Temple</em> and the Factory<span style="color:var(--ink-mute)">,</span><br/>to <em>Embodied</em> General Intelligence')
      : (page === 'humanoid'
          ? '<em>从一步</em>到一万台<span style="color:var(--ink-mute)">：</span><br/>人形机器人五十年'
          : '从神殿与工厂<span style="color:var(--ink-mute)">，</span><br/>到具身的<em>通用智能</em>');
    $('#hero-title').innerHTML = titleHTML;

    // Left lede: the meta.lead in full. Right column: an independent
    // editorial standfirst plus a cross-publication link. Splitting the
    // lead into halves used to leave the right column near-empty.
    $('#hero-lede').textContent = pick(d.meta, 'lead') || '';

    const eventCount = d.eras.reduce((a, e) => a + e.events.length, 0);
    const standfirst = page === 'humanoid'
      ? (state.lang === 'en'
          ? [
              "WABOT-1 needed about 45 seconds for each step in 1973. Fifty-three years later, one market researcher estimates that more than 38,000 humanoids shipped in nine months.",
              `This edition follows the path between the two: Honda's E and P series, the research platforms of the 2000s, the DARPA Robotics Challenge, and the companies that came after. ${eventCount} entries, each linked to a source.`
            ]
          : [
              "1973 年，WABOT-1 每迈一步约需 45 秒。五十三年后，有市场研究机构估计，九个月内就有超过 3.8 万台人形机器人出货。",
              `本刊记录两者之间的历程：本田的 E 系列与 P 系列、2000 年代的研究平台、DARPA 机器人挑战赛，以及随后出现的公司。共 ${eventCount} 个条目，每条都附来源。`
            ])
      : (state.lang === 'en'
          ? [
              "The word “robot” comes from a play written in 1920. Unimate started work at a General Motors plant in 1961, Honda showed a walking humanoid with its power on board in 1996, and by 2026 humanoids were shipping in the tens of thousands.",
              `This chronicle covers eight eras in ${eventCount} entries. Each links to a source, and the data file keeps the passage we relied on. The humanoid edition looks at walking robots in more detail.`
            ]
          : [
              "“robot”一词出自 1920 年的一部剧本。1961 年，Unimate 在通用汽车的工厂上岗；1996 年，本田展示了自带电源、能行走的人形机器人；到 2026 年，人形机器人的年出货量已以万台计。",
              `这份编年史分八个时代，共 ${eventCount} 个条目。每条都附来源，数据文件中保存了所依据的原文段落。人形机器人特刊则更详细地记录双足机器人。`
            ]);

    const crossLink = page === 'humanoid'
      ? { href: './index.html', label: state.lang === 'en' ? '← Back to the main chronicle' : '← 回到主编年史' }
      : { href: './humanoid.html', label: state.lang === 'en' ? 'Read the humanoid edition →' : '阅读人形机器人特刊 →' };

    $('#hero-body').innerHTML =
      standfirst.map(p => `<p>${esc(p)}</p>`).join('') +
      `<p style="margin-top:18px"><a href="${crossLink.href}">${esc(crossLink.label)}</a></p>`;

    // Stats grid
    const sourceCount = d.eras.reduce((a, e) =>
      a + e.events.reduce((b, ev) => b + (ev.sources || []).length, 0), 0);
    const span = u.spanValue || '';

    $('#hero-stats').innerHTML = `
      <div class="stat">
        <div class="lbl">${esc(state.lang === 'en' ? 'Events' : '事件')}</div>
        <div class="val tnum">${eventCount}</div>
      </div>
      <div class="stat">
        <div class="lbl">${esc(state.lang === 'en' ? 'Sources' : '来源')}</div>
        <div class="val tnum">${sourceCount}</div>
      </div>
      <div class="stat">
        <div class="lbl">${esc(state.lang === 'en' ? 'Span' : '跨度')}</div>
        <div class="val tnum">${esc(span)}</div>
      </div>
    `;

    // Issue date
    $('#issue-date').textContent = d.meta.updated;
    if ($('#mast-date')) $('#mast-date').textContent = formatMastDate(d.meta.updated);
  }

  function formatMastDate(yyyymmdd) {
    const days = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
    const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    try {
      const d = new Date(yyyymmdd);
      return `${days[d.getUTCDay()]} · ${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    } catch (e) { return yyyymmdd; }
  }

  // ── Render: tabs (top section nav) ───────────────────────────
  const TAB_LABELS = {
    'era-1-automata':            { en: 'Myth',         zh: '神话' },
    'era-2-pre-industrial':      { en: 'Mechanism',    zh: '机械' },
    'era-3-cybernetics':         { en: 'Cybernetics',  zh: '控制论' },
    'era-4-industrial':          { en: 'Industrial',   zh: '工业' },
    'era-5-mobility-humanoids':  { en: 'Mobility',     zh: '人形' },
    'era-6-service-cobots':      { en: 'Service',      zh: '服务' },
    'era-7-deep-learning':       { en: 'Deep L.',      zh: '深度学习' },
    'era-8-embodied-ai':         { en: 'Embodied',     zh: '具身' },
    'era-h1-pioneers':           { en: 'Pioneers',     zh: '先驱' },
    'era-h2-honda-secret':       { en: 'P-Series',     zh: 'P 系列' },
    'era-h3-platforms':          { en: 'Platforms',    zh: '研究平台' },
    'era-h4-drc':                { en: 'DRC',          zh: 'DRC' },
    'era-h5-commercial':         { en: 'Commercial',   zh: '商用' },
    'era-h6-embodied':           { en: 'LLM × Body',   zh: 'LLM × 体' }
  };

  function tabLabel(era) {
    const t = TAB_LABELS[era.id];
    if (t) return t[state.lang] || t.en;
    return pick(era, 'title').split(/[\s&,·]+/).slice(0, 2).join(' ');
  }

  function renderTabs() {
    const d = state.data;
    $('#tabs').innerHTML = d.eras.map((e, i) => `
      <a class="tab" href="#${e.id}" data-target="${e.id}">
        <span class="roman">§ ${esc(roman(i + 1))}</span>
        <span class="label">${esc(tabLabel(e))}</span>
      </a>
    `).join('');
  }

  // ── Render: right-side rail TOC ──────────────────────────────
  function renderRailRight() {
    const rail = $('#rail-right');
    if (!rail) return;
    const d = state.data;
    const eraItems = d.eras.map((e, i) => ({
      target: e.id, roman: roman(i + 1), title: tabLabel(e)
    }));
    const sectionItems = (page === 'humanoid'
      ? [
          { target: 'roster',  title: state.lang === 'en' ? 'Roster'     : '机型档案' },
          { target: 'compare', title: state.lang === 'en' ? 'Compare'    : '对照表' },
          { target: 'people',  title: state.lang === 'en' ? 'People'     : '人物' },
          { target: 'method',  title: state.lang === 'en' ? 'Method'     : '方法' }
        ]
      : [
          { target: 'data',    title: state.lang === 'en' ? 'Data'       : '数据' },
          { target: 'people',  title: state.lang === 'en' ? 'People'     : '人物' },
          { target: 'method',  title: state.lang === 'en' ? 'Method'     : '方法' }
        ]);
    const startRoman = eraItems.length;
    const sectionHTML = sectionItems.map((s, i) => `
      <li><a href="#${s.target}" data-target="${s.target}">
        <span class="roman">§ ${esc(roman(startRoman + i + 1))}</span>
        <span class="ttl">${esc(s.title)}</span>
      </a></li>`).join('');
    const eraHTML = eraItems.map(e => `
      <li><a href="#${e.target}" data-target="${e.target}">
        <span class="roman">§ ${esc(e.roman)}</span>
        <span class="ttl">${esc(e.title)}</span>
      </a></li>`).join('');

    const sister = page === 'humanoid'
      ? { href: './index.html', title: state.lang === 'en' ? 'Main chronicle' : '主编年史' }
      : { href: './humanoid.html', title: state.lang === 'en' ? 'Humanoid edition' : '人形机器人特刊' };

    rail.innerHTML = `
      <ol>${eraHTML}${sectionHTML}</ol>
      <div class="sister-block">
        <a href="${sister.href}"><span>${esc(sister.title)}</span></a>
      </div>
    `;
  }

  // ── Render: era index ────────────────────────────────────────
  function renderEraIndex() {
    const d = state.data;
    $('#era-index').innerHTML = d.eras.map((e, i) => `
      <a href="#${e.id}">
        <span class="roman">§ ${esc(roman(i + 1))}</span>
        <div>
          <span class="ttl">${esc(pick(e, 'title'))}</span>
          <span class="sub">${esc(pick(e, 'range'))}</span>
        </div>
      </a>
    `).join('');
  }

  // ── Render: eras + events ────────────────────────────────────
  function renderEras() {
    const d = state.data;
    $('#eras').innerHTML = d.eras.map((era, i) => `
      <section class="era" id="${era.id}">
        <header class="era-head">
          <div>
            <div class="era-marker">§ ${esc(roman(i + 1))} &middot; ${esc(pick(era, 'range'))}</div>
            <h2>${esc(pick(era, 'title'))}</h2>
          </div>
          <p class="era-lead">${esc(pick(era, 'lead'))}</p>
        </header>
        <ol class="events">
          ${era.events.map(ev => renderEvent(ev, eventAnchor(era, ev))).join('')}
        </ol>
      </section>
    `).join('');
  }

  // Never enlarge a small original, and keep tall portraits to about a screen.
  const FIGURE_MAX_W = 520, FIGURE_MAX_H = 600;
  const figureWidth = ({ width, height }) =>
    Math.round(Math.min(FIGURE_MAX_W, width, FIGURE_MAX_H * width / height));

  function renderEvent(ev, id) {
    const sources = (ev.sources || []).map(s =>
      `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`
    ).join('');
    const isLogo = ev.image && /\.svg$/i.test(ev.image.file);
    const img = ev.image ? `
      <figure class="event-img${isLogo ? ' is-logo' : ''}"${isLogo ? '' : ` style="max-width:${figureWidth(ev.image)}px"`}>
        <a href="${commonsPage(ev.image.file)}" target="_blank" rel="noopener">
          <img src="${imageURL(ev.image.file, 800)}" alt="${esc(pick(ev.image, 'caption'))}"${ev.image.width && ev.image.height ? ` width="${ev.image.width}" height="${ev.image.height}"` : ''} loading="lazy" />
        </a>
        <figcaption>${esc(pick(ev.image, 'caption'))} <span class="source">${esc(ev.image.credit)} · Wikimedia Commons</span></figcaption>
      </figure>` : '';
    return `
      <li class="event"${id ? ` id="${esc(id)}"` : ''}>
        <div class="event-year tnum">${esc(pick(ev, 'year'))}</div>
        <div class="event-body">
          <h3>${esc(pick(ev, 'title'))}</h3>
          <p class="event-desc">${esc(pick(ev, 'desc'))}</p>
          ${img}
          ${sources ? `<div class="event-sources"><span class="sources-label">${esc(state.lang === 'en' ? 'SOURCES' : '来源')}</span>${sources}</div>` : ''}
        </div>
      </li>
    `;
  }

  // `name` / `company` hold the English form; `nameZh` / `companyZh` are
  // optional Chinese forms, shown only in the Chinese UI.
  const localName = (obj, key = 'name') =>
    (state.lang === 'zh' && obj[key + 'Zh']) || obj[key];

  // ── Render: people grid (text only — portraits intentionally omitted) ─
  function renderPeople() {
    const d = state.data;
    if (!d.people) return;
    $('#people-grid').innerHTML = d.people.map(p => `
      <article class="person">
        <h3 class="name">${esc(localName(p))}</h3>
        ${p.years ? `<div class="years">${esc(p.years)}</div>` : ''}
        <div class="role">${esc(pick(p, 'role'))}</div>
        <div class="person-source"><a href="${esc(p.source.url)}" target="_blank" rel="noopener">${esc(p.source.label)}</a></div>
      </article>
    `).join('');
  }

  // ── Render: humanoid roster + compare ────────────────────────
  function renderRoster() {
    if (!state.data.roster) return;
    const r = state.data.roster;
    const headers = state.lang === 'en'
      ? ['Robot', 'Year', 'Origin', 'Height', 'Weight', 'DOF', 'Payload', 'Drive', 'Status']
      : ['机型', '年份', '国家', '身高', '体重', '自由度', '负载', '动力', '状态'];
    const head = `<thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>`;
    const body = '<tbody>' + r.map(item => `
      <tr>
        <td class="name"><a href="${esc(item.source.url)}" target="_blank" rel="noopener">${esc(item.name)}</a><span class="company">${esc(localName(item, 'company'))}</span></td>
        <td class="num">${esc(item.year)}</td>
        <td>${esc(pick(item, 'country'))}</td>
        <td class="num">${esc(pick(item, 'height'))}</td>
        <td class="num">${esc(pick(item, 'weight'))}</td>
        <td class="num">${esc(pick(item, 'dof'))}</td>
        <td class="num">${esc(pick(item, 'payload'))}</td>
        <td>${esc(pick(item, 'drive'))}</td>
        <td><a href="${esc(item.statusSource.url)}" target="_blank" rel="noopener">${esc(pick(item, 'status'))}</a></td>
      </tr>`).join('') + '</tbody>';
    $('#roster-table').innerHTML = head + body;
  }

  function renderCompare() {
    if (!state.data.compare) return;
    const c = state.data.compare;
    const head = `<thead><tr>${pick(c, 'headers').map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>`;
    const body = '<tbody>' + c.rows.map(row => `
      <tr>
        <td>${esc(pick(row, 'label'))}</td>
        ${pick(row, 'values').map(v => `<td>${esc(v)}</td>`).join('')}
      </tr>`).join('') + '</tbody>';
    $('#compare-table').innerHTML = head + body;
  }

  // ── Render: data section (charts) ────────────────────────────
  function renderDataSection() {
    if (!state.data.stats) return;
    const u = ui();
    if ($('#data-title') && u.chart_section) $('#data-title').textContent = u.chart_section;
    if ($('#data-marker') && u.chart_eyebrow) $('#data-marker').textContent = u.chart_eyebrow + ' · ' + (state.lang === 'en' ? 'INSTALLATIONS & FUNDING' : '安装量与融资');
    if ($('#data-lead') && u.chart_lead) $('#data-lead').textContent = u.chart_lead;
    renderIndustrialChart();
    renderFundingChart();
  }

  const getVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function renderIndustrialChart() {
    const c = state.data.stats.industrialInstalls;
    if (!c) return;
    const W = 880, H = 320;
    const m = { l: 56, r: 16, t: 18, b: 36 };
    const innerW = W - m.l - m.r, innerH = H - m.t - m.b;
    const years = c.data.map(d => d.year), vals = c.data.map(d => d.value);
    const xMin = Math.min(...years), xMax = Math.max(...years);
    const yMax = Math.ceil(Math.max(...vals) / 100) * 100;
    const x = y => m.l + (innerW * (y - xMin) / (xMax - xMin));
    const y = v => m.t + innerH - (innerH * v / yMax);
    const ink = getVar('--ink'), inkMute = getVar('--ink-mute'), rule = getVar('--rule-soft');

    const grid = [];
    for (let i = 0; i <= 5; i++) {
      const v = (yMax / 5) * i, yy = y(v);
      grid.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}" stroke="${rule}" stroke-dasharray="1 4"/>`);
      grid.push(`<text x="${m.l - 8}" y="${yy + 4}" text-anchor="end" font-size="10" font-family="JetBrains Mono, monospace" fill="${inkMute}">${v}</text>`);
    }
    const xTicks = [];
    for (let yr = Math.ceil(xMin / 5) * 5; yr <= xMax; yr += 5) {
      const xx = x(yr);
      xTicks.push(`<line x1="${xx}" x2="${xx}" y1="${m.t + innerH}" y2="${m.t + innerH + 4}" stroke="${inkMute}"/>`);
      xTicks.push(`<text x="${xx}" y="${m.t + innerH + 18}" text-anchor="middle" font-size="10" font-family="JetBrains Mono, monospace" fill="${inkMute}">${yr}</text>`);
    }
    const path = c.data.map((d, i) =>
      (i === 0 ? 'M' : 'L') + x(d.year).toFixed(1) + ',' + y(d.value).toFixed(1)).join(' ');
    const labelYears = [xMin, 2009, 2017, 2021, xMax];
    const points = c.data.map(d => {
      const isL = labelYears.includes(d.year);
      const anchor = d.year === xMin ? 'start' : 'middle';
      return `<circle cx="${x(d.year)}" cy="${y(d.value)}" r="${isL ? 4 : 2.4}" fill="${ink}"/>` +
        (isL ? `<text x="${x(d.year)}" y="${y(d.value) - 10}" text-anchor="${anchor}" font-size="11" font-weight="600" font-family="JetBrains Mono, monospace" fill="${ink}">${d.value}</text>` : '');
    }).join('');
    const ann2009X = x(2009);
    const crisisLabel = pick(c, 'annotationCrisis');
    const annotation = `
      <line x1="${ann2009X}" x2="${ann2009X}" y1="${y(60) - 84}" y2="${y(60) - 26}" stroke="${inkMute}" stroke-dasharray="2 3"/>
      <text x="${ann2009X + 6}" y="${y(60) - 76}" font-size="10" font-family="JetBrains Mono, monospace" fill="${inkMute}">${esc(crisisLabel)}</text>`;

    const svg = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img">
        ${grid.join('')}
        <path d="${path}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
        ${points}
        ${xTicks.join('')}
        ${annotation}
        <text x="${m.l}" y="${m.t - 4}" font-size="10" font-family="JetBrains Mono, monospace" fill="${inkMute}" letter-spacing="0.1em">${esc(pick(c, 'unitLabel'))}</text>
      </svg>`;

    $('#chart-industrial').innerHTML = `
      <div class="chart-head">
        <h3>${esc(pick(c, 'title'))}</h3>
        <div class="chart-sub">${esc(pick(c, 'subtitle'))}</div>
      </div>
      <figure>${svg}</figure>
      <div class="chart-source">${esc(state.lang === 'en' ? 'DATA' : '数据')} &middot; ${c.sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>`).join(' &middot; ')}</div>`;
  }

  function renderFundingChart() {
    const c = state.data.stats.humanoidFunding;
    if (!c) return;
    const items = c.data.slice().sort((a, b) => a.value - b.value);
    const W = 880, H = 30 * items.length + 60;
    const m = { l: 220, r: 80, t: 24, b: 28 };
    const innerW = W - m.l - m.r;
    const max = Math.max(...items.map(d => d.value));
    const x = v => m.l + (innerW * v / max);
    const ink = getVar('--ink'), inkMute = getVar('--ink-mute'), rule = getVar('--rule-soft');

    const bars = items.map((d, i) => {
      const yy = m.t + i * 30;
      const bw = x(d.value) - m.l;
      return `
        <a href="${esc(d.source.url)}" target="_blank" rel="noopener"><text x="${m.l - 12}" y="${yy + 14}" text-anchor="end" font-size="12" font-family="Inter, sans-serif" fill="${ink}" text-decoration="underline">${esc(d.label)}</text></a>
        <text x="${m.l - 12}" y="${yy + 26}" text-anchor="end" font-size="10" font-family="JetBrains Mono, monospace" fill="${inkMute}">${d.year}</text>
        <rect x="${m.l}" y="${yy + 6}" width="${bw}" height="16" fill="${ink}" fill-opacity="${d.value >= 500 ? 1 : 0.55}"/>
        <text x="${m.l + bw + 6}" y="${yy + 18}" font-size="11" font-weight="600" font-family="JetBrains Mono, monospace" fill="${ink}">$${d.value}M</text>`;
    }).join('');
    const ticks = [0, 500, 1000, 1500].filter(t => t <= max);
    const tickStr = ticks.map(t => `
      <line x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${H - m.b + 4}" stroke="${rule}" stroke-dasharray="1 4"/>
      <text x="${x(t)}" y="${H - m.b + 18}" text-anchor="middle" font-size="10" font-family="JetBrains Mono, monospace" fill="${inkMute}">$${t}M</text>`).join('');

    $('#chart-funding').innerHTML = `
      <div class="chart-head">
        <h3>${esc(pick(c, 'title'))}</h3>
        <div class="chart-sub">${esc(pick(c, 'subtitle'))}</div>
      </div>
      <figure><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img">${tickStr}${bars}</svg></figure>
      <div class="chart-source">${esc(state.lang === 'en' ? 'DATA' : '数据')} &middot; ${esc(state.lang === 'en' ? 'company announcements and press reports; select a name to open its source' : '公司公告与媒体报道；点击名称查看来源')}</div>`;
  }

  // ── Render: method + footer ──────────────────────────────────
  function renderMethod() {
    const u = ui();
    if ($('#method-title') && u.methods_section) $('#method-title').textContent = u.methods_section;
    if ($('#method-marker') && u.methods_eyebrow) $('#method-marker').textContent = u.methods_eyebrow;
    if ($('#method-sources-head') && u.methods_sources_head) $('#method-sources-head').textContent = u.methods_sources_head;
    if ($('#method-body')) {
      $('#method-body').innerHTML = [u.methods_para_1, u.methods_para_2, u.methods_para_3]
        .filter(Boolean).map(p => `<p>${p}</p>`).join('');
    }
    if ($('#method-sources')) {
      $('#method-sources').innerHTML = mostCited().map(r =>
        `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a><span class="cite-count tnum"> × ${r.count}</span></li>`
      ).join('');
    }
  }

  // The sites this edition actually cites, most-cited first.
  function mostCited(limit = 12) {
    const sites = new Map();
    state.data.eras.forEach(era => era.events.forEach(ev => (ev.sources || []).forEach(s => {
      const { origin } = new URL(s.url);
      const site = sites.get(origin) || { url: origin, label: s.label.split(' · ')[0], count: 0 };
      site.count += 1;
      sites.set(origin, site);
    })));
    return [...sites.values()].sort((a, b) => b.count - a.count).slice(0, limit);
  }

  function renderRosterUI() {
    if (!$('#roster-title')) return;
    const u = ui();
    $('#roster-title').textContent = u.roster_section || 'Living Humanoids — A Field Guide';
    $('#roster-marker').textContent = u.roster_eyebrow + ' · ' + (state.lang === 'en' ? 'SPECIFICATIONS' : '公开规格');
    $('#roster-lead').textContent = u.roster_lead || '';
    $('#compare-title').textContent = u.compare_section || 'Six Commercial Humanoids at a Glance';
    $('#compare-marker').textContent = u.compare_eyebrow + ' · ' + (state.lang === 'en' ? 'SIX MODELS' : '六款机型');
    $('#compare-lead').textContent = u.compare_lead || '';
    $('#people-title').textContent = u.people_section || 'Builders of the Walking Robot';
    $('#people-marker').textContent = u.people_eyebrow;
  }

  function renderFooter() {
    const u = ui();
    if ($('#footer-left'))  $('#footer-left').innerHTML  = u.footer_left || '';
    if ($('#footer-right')) $('#footer-right').innerHTML = u.footer_right || '';
  }

  // ── Toggles ──────────────────────────────────────────────────
  function setupThemeToggle() {
    const btn = $('#theme-toggle');
    if (!btn) return;
    const update = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      btn.textContent = dark ? 'NIGHT' : 'DAY';
    };
    update();
    btn.addEventListener('click', () => {
      const swap = () => {
        const dark = document.documentElement.dataset.theme === 'dark';
        if (dark) { document.documentElement.removeAttribute('data-theme'); localStorage.setItem('hor-theme', 'light'); }
        else { document.documentElement.setAttribute('data-theme', 'dark'); localStorage.setItem('hor-theme', 'dark'); }
        update();
        // re-render charts to pick up new colours
        if (state.data && state.data.stats) {
          renderIndustrialChart();
          renderFundingChart();
        }
      };
      if (document.startViewTransition) document.startViewTransition(swap);
      else swap();
    });
  }

  function setupLangToggle() {
    const btn = $('#lang-toggle');
    if (!btn) return;
    const update = () => { btn.textContent = state.lang === 'en' ? 'EN ▾' : '中文 ▾'; };
    update();
    btn.addEventListener('click', () => {
      const swap = () => {
        state.lang = state.lang === 'en' ? 'zh' : 'en';
        localStorage.setItem('hor-lang', state.lang);
        const url = new URL(location.href);
        url.searchParams.set('lang', state.lang);
        history.replaceState(null, '', url);
        document.documentElement.setAttribute('lang', state.lang === 'zh' ? 'zh-CN' : 'en');
        document.documentElement.setAttribute('data-lang', state.lang);
        renderAll();
        update();
      };
      if (document.startViewTransition) document.startViewTransition(swap);
      else swap();
    });
  }

  // ── Command palette (⌘K) ─────────────────────────────────────
  function setupCommandPalette() {
    const dlg = $('#cmd-palette');
    const input = $('#cmd-input');
    const results = $('#cmd-results');
    const count = $('#cmd-count');
    if (!dlg || !input || !results) return;

    function buildIndex() {
      const items = [];
      const bilingual = obj => Object.entries(obj).filter(([key, value]) =>
        typeof value === 'string' && /^(title|desc|role|range|name|company|year)(En|Zh)?$/.test(key)
      ).map(([, value]) => value).join(' ').toLowerCase();
      const datasets = {
        main: window.__HOR_DATA__?.timeline,
        humanoid: window.__HOR_DATA__?.humanoid
      };
      datasets[page] = state.data;
      Object.entries(datasets).forEach(([edition, data]) => {
        if (!data) return;
        const hrefFor = id => edition === page ? '#' + id :
          `./${edition === 'main' ? 'index' : 'humanoid'}.html?lang=${state.lang}#${id}`;
        const editionLabel = edition === 'main'
          ? (state.lang === 'en' ? 'Main chronicle' : '主编年史')
          : (state.lang === 'en' ? 'Humanoid edition' : '人形机器人特刊');
        data.eras.forEach((e, i) => {
          items.push({
            kind: 'era',
            key: `§ ${roman(i + 1)}`,
            title: pick(e, 'title'),
            sub: editionLabel + ' · ' + pick(e, 'range'),
            href: hrefFor(e.id),
            search: bilingual(e)
          });
          (e.events || []).forEach(ev => {
            items.push({
              kind: 'event',
              key: ev.year,
              title: pick(ev, 'title'),
              sub: editionLabel + ' · ' + pick(e, 'title'),
              href: hrefFor(eventAnchor(e, ev)),
              search: bilingual(ev)
            });
          });
        });
        (data.people || []).forEach(p => {
          items.push({
            kind: 'person',
            key: state.lang === 'en' ? 'PERSON' : '人物',
            title: localName(p),
            sub: editionLabel + ' · ' + pick(p, 'role'),
            href: hrefFor('people'),
            search: bilingual(p)
          });
        });
        (data.roster || []).forEach(r => {
          items.push({
            kind: 'roster',
            key: r.year,
            title: r.name,
            sub: localName(r, 'company'),
            href: r.source.url,
            external: true,
            search: bilingual(r)
          });
        });
      });
      return items;
    }

    function search(q) {
      const idx = state.cmd.index || (state.cmd.index = buildIndex());
      q = (q || '').trim().toLowerCase();
      if (!q) return idx.slice(0, 12);
      return idx.filter(it =>
        it.title.toLowerCase().includes(q) ||
        (it.sub || '').toLowerCase().includes(q) ||
        (it.search || '').includes(q) ||
        String(it.key).toLowerCase().includes(q)
      ).slice(0, 30);
    }

    function render() {
      const list = state.cmd.results;
      results.innerHTML = list.length
        ? list.map((it, i) => `
          <li role="option" aria-selected="${i === state.cmd.selected}" data-idx="${i}">
            <span class="key">${esc(String(it.key))}</span>
            <span class="ttl">${esc(it.title)}</span>
            <span class="sub">${esc(it.sub || '')}</span>
          </li>`).join('')
        : `<li class="cmd-empty">${esc(state.lang === 'en' ? 'No results.' : '无结果。')}</li>`;
      count.textContent = `${list.length} ${state.lang === 'en' ? 'RESULTS' : '条结果'}`;
    }

    function open() {
      state.cmd.index = buildIndex();
      state.cmd.results = search(input.value);
      state.cmd.selected = 0;
      render();
      dlg.showModal();
      setTimeout(() => input.focus(), 0);
    }
    function close() { try { dlg.close(); } catch (e) {} }

    function select(idx) {
      state.cmd.selected = Math.max(0, Math.min(state.cmd.results.length - 1, idx));
      render();
      const sel = results.querySelector(`[data-idx="${state.cmd.selected}"]`);
      if (sel) sel.scrollIntoView({ block: 'nearest' });
    }
    function activate(idx) {
      const it = state.cmd.results[idx];
      if (!it) return;
      close();
      const url = new URL(location.href);
      url.searchParams.delete('q');
      history.replaceState(null, '', url);
      if (it.external) { window.open(it.href, '_blank', 'noopener'); }
      else if (it.href.startsWith('#')) {
        const id = it.href.replace(/^#/, '');
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', '#' + id);
      } else { location.assign(it.href); }
    }

    $('#cmd-open').addEventListener('click', open);
    input.addEventListener('input', () => {
      const url = new URL(location.href);
      if (input.value.trim()) url.searchParams.set('q', input.value.trim());
      else url.searchParams.delete('q');
      history.replaceState(null, '', url);
      state.cmd.results = search(input.value);
      state.cmd.selected = 0;
      render();
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); select(state.cmd.selected + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); select(state.cmd.selected - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); activate(state.cmd.selected); }
      else if (e.key === 'Escape') { close(); }
    });
    results.addEventListener('click', e => {
      const li = e.target.closest('li[data-idx]');
      if (li) activate(+li.dataset.idx);
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });

    window.addEventListener('keydown', e => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault(); open();
      }
    });
    const query = new URLSearchParams(location.search).get('q');
    if (query) { input.value = query; open(); }
  }

  // ── Scroll → top tabs + right-rail active state ──────────────
  function setupScroll() {
    if (!('IntersectionObserver' in window)) return;
    const tabs = $$('#tabs a');
    const railLinks = $$('#rail-right a[data-target]');
    const tabsById = new Map(tabs.map(a => [a.dataset.target, a]));
    const railById = new Map(railLinks.map(a => [a.dataset.target, a]));
    const targets  = $$('[id]').filter(el =>
      el.matches('.era, .section, #data, #people, #method, #roster, #compare')
    );
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        tabs.forEach(l => l.classList.toggle('active', l.dataset.target === id));
        railLinks.forEach(l => l.classList.toggle('active', l.dataset.target === id));
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
    targets.forEach(t => io.observe(t));
  }

  // ── Smooth scroll for hash links ─────────────────────────────
  function setupHashLinks() {
    document.addEventListener('click', e => {
      // Ignore middle/right click and modifier-clicks so the user can still
      // open the link in a new tab.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      // Set the hash FIRST (synchronous) so anything observing
      // `location.hash` sees the update even if scrollIntoView throws
      // or is silently dropped (some headless / reduced-motion runtimes).
      try { history.replaceState(null, '', '#' + id); } catch (_) {}
      // Honour the CSS `scroll-behavior` (smooth in normal mode, auto
      // under prefers-reduced-motion) by not overriding it from JS.
      try { el.scrollIntoView({ block: 'start' }); } catch (_) {}
    });
  }

  // ── Deep links ───────────────────────────────────────────────
  // Event anchors only exist after rendering, and web fonts keep changing the
  // height of everything above the target for a moment afterwards. Jump there,
  // then hold the target in place until the page settles or the reader moves.
  const DEEP_LINK_HOLD_MS = 4000;
  function restoreDeepLink() {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    // The browser's own scroll restoration would fight ours on reload.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const align = () => target.scrollIntoView({ behavior: 'instant', block: 'start' });
    align();
    if (!('ResizeObserver' in window)) return;
    const observer = new ResizeObserver(align);
    const userEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const release = () => {
      observer.disconnect();
      clearTimeout(timer);
      userEvents.forEach(type => window.removeEventListener(type, release));
    };
    const timer = setTimeout(release, DEEP_LINK_HOLD_MS);
    userEvents.forEach(type => window.addEventListener(type, release, { passive: true }));
    observer.observe(document.body);
  }

  // ── Render all ───────────────────────────────────────────────
  function renderAll() {
    if (!state.data) return;
    renderStaticI18n();
    renderTabs();
    renderEraIndex();
    renderCover();
    renderEras();
    renderPeople();
    if (page === 'humanoid') {
      renderRoster();
      renderCompare();
      renderRosterUI();
    } else {
      renderDataSection();
    }
    renderMethod();
    renderFooter();
    renderRailRight();
    setupScroll();
  }

  // ── Data loader ──────────────────────────────────────────────
  // Loading strategies, in order:
  //   1. Global injected by sibling <script src="./data/*.data.js"> (works on file://)
  //   2. Inline <script type="application/json" id="hor-data"> embed
  //   3. fetch(dataURL) — needs HTTP
  async function loadData() {
    const key = page === 'humanoid' ? 'humanoid' : 'timeline';
    if (window.__HOR_DATA__ && window.__HOR_DATA__[key]) {
      return window.__HOR_DATA__[key];
    }
    const inline = document.getElementById('hor-data');
    if (inline && inline.textContent.trim()) {
      try { return JSON.parse(inline.textContent); } catch (e) { /* fall through */ }
    }
    const res = await fetch(dataURL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' fetching ' + dataURL);
    return res.json();
  }

  // ── Boot ─────────────────────────────────────────────────────
  async function boot() {
    try {
      state.data = await loadData();

      renderAll();
      setupThemeToggle();
      setupLangToggle();
      setupCommandPalette();
      setupHashLinks();
      restoreDeepLink();

      // Expose minimal hooks for tests (no-op in production usage)
      window.__HOR__ = {
        state,
        rerender: renderAll,
        version: '1.0.0'
      };
    } catch (err) {
      console.error(err);
      const isFile = err && /fetch|file/i.test(err.message || '');
      const msg = state.lang === 'en'
        ? `Load failed: ${err.message}. ${isFile ? 'Use a static HTTP server (e.g. python3 -m http.server) instead of opening the file directly.' : ''}`
        : `加载失败：${err.message}。${isFile ? '请使用静态 HTTP 服务器访问（如 python3 -m http.server），不要直接双击 HTML。' : ''}`;
      const eras = $('#eras');
      if (eras) eras.innerHTML = `<p style="color:var(--negative); padding:24px; border:1px solid var(--rule-soft);">${esc(msg)}</p>`;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

// ── Named exports for tests (no-op when loaded as a browser module) ──
export {
  boot, loadData, renderAll,
  renderCover, renderTabs, renderEras, renderEvent, renderPeople,
  renderRoster, renderCompare, renderMethod, renderFooter,
  renderIndustrialChart, renderFundingChart,
  setupThemeToggle, setupLangToggle, setupCommandPalette,
  state, tabLabel, roman
};
