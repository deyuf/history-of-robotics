import { describe, it, expect } from 'vitest';
import { classify, collectSources, containsQuote } from '../../tools/check-sources.mjs';

describe('source checker', () => {
  it('separates dead pages from sites that merely refuse robots', () => {
    expect(classify(200)).toBe('ok');
    expect(classify(404)).toBe('dead');
    expect(classify(410)).toBe('dead');
    expect(classify(0, 6)).toBe('dead'); // host does not resolve
    expect(classify(403)).toBe('blocked');
    expect(classify(429)).toBe('blocked');
    expect(classify(0, 28)).toBe('blocked'); // timeout
  });

  it('matches quotes across markup, entities and typographic quotes', () => {
    const html = '<p>The robot&rsquo;s <b>first</b>&nbsp;step &#8212; in 1973.</p>';
    expect(containsQuote(html, "The robot's first step - in 1973.")).toBe(true);
    expect(containsQuote(html, 'The robot ... in 1973')).toBe(true);
    expect(containsQuote(html, 'The robot’s second step')).toBe(false);
    expect(containsQuote(html, '')).toBe(false);
  });

  it('finds quotes that only exist in embedded page data', () => {
    expect(containsQuote('<script>{"t":"it\\u2019s 1.7 m tall"}</script>', 'it’s 1.7 m tall')).toBe(true);
  });

  it('collects every kind of citation', () => {
    const found = collectSources({
      eras: [{ events: [{ titleEn: 'E', sources: [{ url: 'https://a', quote: 'q' }] }] }],
      people: [{ name: 'P', source: { url: 'https://b' } }],
      roster: [{ name: 'R', source: { url: 'https://c' } }],
      stats: { s: { titleEn: 'S', sources: [{ label: 'l', url: 'https://d' }], data: [{ label: 'x', source: { url: 'https://e' } }, { year: 1 }] } }
    }, 'f');
    expect(found.map(f => f.url)).toEqual(['https://a', 'https://b', 'https://c', 'https://d', 'https://e']);
    expect(found.map(f => f.where)).toEqual(['f · E', 'f · P', 'f · R', 'f · S', 'f · x']);
  });
});
