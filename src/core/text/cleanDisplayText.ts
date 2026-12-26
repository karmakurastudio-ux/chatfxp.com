/**
 * Shared client-side HTML entity decoder and display text sanitizer.
 * Guarantees raw HTML entities (e.g., `&#039;`, `&#8226;`, `&quot;`, `&amp;#39;`)
 * and stray HTML markup never leak into RSS tickers, news popups, or notifications.
 */

const WIN1252_C1_MAP: Readonly<Record<number, string>> = {
  0x80: '€',
  0x82: '‚',
  0x83: 'ƒ',
  0x84: '„',
  0x85: '…',
  0x86: '†',
  0x87: '‡',
  0x88: 'ˆ',
  0x89: '‰',
  0x8a: 'Š',
  0x8b: '‹',
  0x8c: 'Œ',
  0x8e: 'Ž',
  0x91: '‘',
  0x92: '’',
  0x93: '“',
  0x94: '”',
  0x95: '•',
  0x96: '–',
  0x97: '—',
  0x98: '˜',
  0x99: '™',
  0x9a: 'š',
  0x9b: '›',
  0x9c: 'œ',
  0x9e: 'ž',
  0x9f: 'Ÿ',
};

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  zwj: '',
  zwnj: '',
  lrm: '',
  rlm: '',
  ndash: '–',
  mdash: '—',
  horbar: '―',
  bull: '•',
  middot: '·',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  sbquo: '‚',
  ldquo: '“',
  rdquo: '”',
  bdquo: '„',
  laquo: '«',
  raquo: '»',
  lsaquo: '‹',
  rsaquo: '›',
  prime: '′',
  Prime: '″',
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  larr: '←',
  rarr: '→',
  uarr: '↑',
  darr: '↓',
  harr: '↔',
};

const ENTITY_RE = /&(?:#x([0-9a-fA-F]{1,8})|#(\d{1,10})|([a-zA-Z][a-zA-Z0-9]{1,31}));/g;
const SCRIPT_STYLE_RE = /<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>|<!--[\s\S]*?-->/gi;
const TAG_RE = /<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s[^<>]*)?\/?>/g;
const UNICODE_SPACES_RE = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;
const INVISIBLE_RE = /[\u00AD\u200B\uFEFF]/g;

function decodeCodePoint(cp: number): string {
  if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff) return '';
  if (cp >= 0xd800 && cp <= 0xdfff) return '';
  if (cp >= 0x80 && cp <= 0x9f) return WIN1252_C1_MAP[cp] ?? '';
  if ((cp < 0x20 && cp !== 0x09 && cp !== 0x0a && cp !== 0x0d) || cp === 0x7f) return '';
  if (cp === 0x00a0) return ' ';
  try {
    return String.fromCodePoint(cp);
  } catch {
    return '';
  }
}

export function decodeHtmlEntities(input: string, maxPasses = 3): string {
  if (!input || !input.includes('&')) return input;
  let current = input;
  const passes = Math.max(1, Math.min(maxPasses, 4));
  for (let i = 0; i < passes; i += 1) {
    if (!current.includes('&')) break;
    const next = current.replace(
      ENTITY_RE,
      (match, hex: string | undefined, dec: string | undefined, named: string | undefined) => {
        if (hex !== undefined) return decodeCodePoint(parseInt(hex, 16));
        if (dec !== undefined) return decodeCodePoint(parseInt(dec, 10));
        if (named !== undefined) {
          if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, named)) {
            return NAMED_ENTITIES[named];
          }
          const lower = named.toLowerCase();
          if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)) {
            return NAMED_ENTITIES[lower];
          }
        }
        return match;
      },
    );
    if (next === current) break;
    current = next;
  }
  return current;
}

/**
 * Clean human-readable text from RSS feeds, tickers, external APIs, or notifications:
 * unwraps CDATA, strips tags (before & after decoding), decodes double-encoded entities,
 * and normalizes whitespace cleanly.
 */
export function cleanDisplayText(raw: unknown, maxLength?: number): string {
  if (typeof raw !== 'string' || !raw) return '';
  let text = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  if (text.includes('<')) {
    text = text.replace(SCRIPT_STYLE_RE, ' ').replace(TAG_RE, ' ');
  }
  text = decodeHtmlEntities(text, 3);
  if (text.includes('<')) {
    text = text.replace(SCRIPT_STYLE_RE, ' ').replace(TAG_RE, ' ');
  }
  if (text.includes('&')) {
    text = decodeHtmlEntities(text, 2);
  }
  text = text
    .replace(UNICODE_SPACES_RE, ' ')
    .replace(INVISIBLE_RE, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (maxLength && maxLength > 0 && text.length > maxLength) {
    return text.slice(0, maxLength).trim();
  }
  return text;
}

export function cleanDisplayUrl(raw: unknown, maxLength = 500): string {
  if (typeof raw !== 'string' || !raw) return '';
  const decoded = decodeHtmlEntities(raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'), 3);
  const cleaned = decoded.replace(/[\u0000-\u001F\u007F\r\n\t]+/g, '').trim();
  return maxLength > 0 && cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}
