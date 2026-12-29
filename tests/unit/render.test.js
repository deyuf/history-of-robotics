/**
 * Rendering tests — boot app.js in jsdom and verify the rendered DOM
 * matches the data. Exercises most code paths in app.js.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { mountPage, DATA_TIMELINE, DATA_HUMANOID } from '../setup.js';

const countEvents = d => d.eras.reduce((n, e) => n + e.events.length, 0);

describe('index.html — main chronicle rendering', () => {
  beforeEach(() => mountPage('main'));

  it('boots and exposes __HOR__ hook', () => {
    expect(window.__HOR__).toBeTruthy();
    expect(window.__HOR__.state.data).toBeTruthy();
    expect(window.__HOR__.state.lang).toBe('en');
  });

  it('renders all 8 era sections', () => {
    const eras = document.querySelectorAll('.era');
    expect(eras.length).toBe(8);
    // Each must have an h2
    eras.forEach((era, i) => {
      const h2 = era.querySelector('h2');
      expect(h2.textContent).toBeTruthy();
      expect(era.id).toBe(DATA_TIMELINE.eras[i].id);
    });
  });

  it('renders every event with year + title + at least one source', () => {
    const events = document.querySelectorAll('.event');
    expect(events.length).toBe(countEvents(DATA_TIMELINE));
    events.forEach(ev => {
      expect(ev.querySelector('.event-year').textContent).toBeTruthy();
      expect(ev.querySelector('h3').textContent).toBeTruthy();
      const sources = ev.querySelectorAll('.event-sources a');
      expect(sources.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders 8 navigation tabs with § + roman numerals', () => {
    const tabs = document.querySelectorAll('#tabs a');
    expect(tabs.length).toBe(8);
    const romans = ['I','II','III','IV','V','VI','VII','VIII'];
    tabs.forEach((tab, i) => {
      expect(tab.querySelector('.roman').textContent).toContain(romans[i]);
      expect(tab.getAttribute('href')).toBe('#' + DATA_TIMELINE.eras[i].id);
    });
  });

  it('renders the era index grid (8 entries)', () => {
    const idx = document.querySelectorAll('#era-index a');
    expect(idx.length).toBe(8);
  });

  it('renders one sourced card per person', () => {
    const cards = document.querySelectorAll('.person');
    expect(cards.length).toBe(DATA_TIMELINE.people.length);
    cards.forEach(c => {
      expect(c.querySelector('.name').textContent).toBeTruthy();
      expect(c.querySelector('.role').textContent).toBeTruthy();
      expect(c.querySelector('.person-source a').href).toMatch(/^https?:\/\//);
      expect(c.querySelector('.quote')).toBeNull();
    });
  });

  it('renders the cover hero with title, lede and 3-stat grid', () => {
    expect(document.getElementById('hero-title').innerHTML.length).toBeGreaterThan(20);
    expect(document.getElementById('hero-lede').textContent.length).toBeGreaterThan(40);
    const stats = document.querySelectorAll('#hero-stats .stat');
    expect(stats.length).toBe(3);
    expect(stats[0].querySelector('.val').textContent).toBe(String(countEvents(DATA_TIMELINE)));
  });

  it('renders two SVG charts in the data section', () => {
    const charts = document.querySelectorAll('#data svg');
    expect(charts.length).toBe(2);
    // Both must contain text labels
    charts.forEach(c => {
      expect(c.querySelectorAll('text').length).toBeGreaterThan(3);
    });
  });

  it('image figures use the Wikimedia Special:FilePath URL pattern', () => {
    const imgs = document.querySelectorAll('.event-img img');
    expect(imgs.length).toBeGreaterThan(5);
    imgs.forEach(img => {
      expect(img.src).toContain('commons.wikimedia.org/wiki/Special:FilePath/');
    });
  });

  it('every attached image is uniquely tied to a single event (no duplicates)', () => {
    // Accuracy over coverage: each image must depict exactly one event.
    const srcs = Array.from(document.querySelectorAll('.event-img img'))
      .map(img => img.src);
    expect(new Set(srcs).size).toBe(srcs.length);
  });

  it('does not render portraits in people cards (text-only by design)', () => {
    const portraits = document.querySelectorAll('.person-portrait, .person img');
    expect(portraits.length).toBe(0);
  });

  it('event sources are external links with rel=noopener', () => {
    const links = document.querySelectorAll('.event-sources a');
    expect(links.length).toBeGreaterThan(100);
    links.forEach(a => {
      expect(a.target).toBe('_blank');
      expect(a.rel).toContain('noopener');
      expect(a.href).toMatch(/^https?:\/\//);
    });
  });

  it('renders footer left + right blocks', () => {
    expect(document.getElementById('footer-left').textContent).toContain('CC BY 4.0');
    expect(document.getElementById('footer-right').textContent).toContain('github');
  });

  it('does NOT leak Chinese characters anywhere on the page in EN mode', () => {
    // Era titles, leads, tabs, rail, hero — everything should be pure English.
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('script, style').forEach(n => n.remove());
    const txt = clone.textContent;
    expect(/[一-鿿]/.test(txt), 'Found CJK characters in EN-mode body').toBe(false);
  });

  it('does not credit historyofmarket anywhere on the page', () => {
    expect(document.body.textContent.toLowerCase()).not.toContain('historyofmarket');
  });

  it('renders a right-side navigation rail with section + sister title', () => {
    const rail = document.getElementById('rail-right');
    expect(rail).toBeTruthy();
    expect(rail.querySelectorAll('a[data-target]').length).toBeGreaterThanOrEqual(11);
    // Sister-title block must contain a link to the humanoid edition
    const sister = rail.querySelector('.sister-block a');
    expect(sister).toBeTruthy();
    expect(sister.getAttribute('href')).toBe('./humanoid.html');
  });

  it('mast-foot prominently shows the sister-edition link', () => {
    const sister = document.querySelector('.mast-foot a.is-sister');
    expect(sister).toBeTruthy();
    expect(sister.getAttribute('href')).toBe('./humanoid.html');
  });
});

describe('humanoid.html — sister page rendering', () => {
  beforeEach(() => mountPage('humanoid'));

  it('renders 6 era sections', () => {
    expect(document.querySelectorAll('.era').length).toBe(6);
  });

  it('renders every humanoid event', () => {
    expect(document.querySelectorAll('.event').length).toBe(countEvents(DATA_HUMANOID));
  });

  it('renders the roster table', () => {
    const rows = document.querySelectorAll('#roster-table tbody tr');
    expect(rows.length).toBe(DATA_HUMANOID.roster.length);
    // Each row has 9 cells (Robot, Year, Origin, Height, Weight, DOF, Payload, Drive, Status)
    rows.forEach(r => expect(r.children.length).toBe(9));
  });

  it('renders the comparison table', () => {
    const rows = document.querySelectorAll('#compare-table tbody tr');
    expect(rows.length).toBe(DATA_HUMANOID.compare.rows.length);
    rows.forEach(r => expect(r.children.length).toBe(DATA_HUMANOID.compare.headers.length));
  });

  it('does NOT leak Chinese characters anywhere on the page in EN mode', () => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('script, style').forEach(n => n.remove());
    expect(clone.textContent.match(/[一-鿿]+/g)).toBeNull();
  });

  it('shows Chinese names and specs only in the Chinese UI', () => {
    document.getElementById('lang-toggle').click();
    const text = document.querySelector('#compare-table').textContent;
    expect(text).toContain(DATA_HUMANOID.compare.rows[0].label);
    const named = DATA_HUMANOID.people.find(p => p.nameZh);
    expect(document.getElementById('people-grid').textContent).toContain(named.nameZh);
  });

  it('roster names link to their primary source', () => {
    const links = document.querySelectorAll('#roster-table tbody td.name a');
    expect(links.length).toBe(DATA_HUMANOID.roster.length);
    links.forEach(a => expect(a.href).toMatch(/^https?:\/\//));
  });

  it('every humanoid image is uniquely tied to a single event', () => {
    // Accuracy over coverage: only attach an image where it actually
    // depicts the subject. Events without a faithful Commons photo
    // (Sanctuary Phoenix, 1X NEO, Fourier GR-1, …) simply have no image.
    const srcs = Array.from(document.querySelectorAll('.event-img img'))
      .map(img => img.src);
    expect(new Set(srcs).size).toBe(srcs.length);
  });

  it('cross-page link in the cover body points to the main chronicle', () => {
    const body = document.getElementById('hero-body');
    const link = body.querySelector('a[href$="index.html"]');
    expect(link).toBeTruthy();
  });

  it('right rail has roster/compare/people/method + sister title', () => {
    const rail = document.getElementById('rail-right');
    expect(rail).toBeTruthy();
    const sister = rail.querySelector('.sister-block a');
    expect(sister).toBeTruthy();
    expect(sister.getAttribute('href')).toBe('./index.html');
  });

  it('mast-foot shows the main-chronicle link as the sister', () => {
    const sister = document.querySelector('.mast-foot a.is-sister');
    expect(sister.getAttribute('href')).toBe('./index.html');
  });
});
