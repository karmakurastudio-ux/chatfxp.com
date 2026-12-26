/**
 * Shared zero-dependency UTF-8 text & HTML-entity normalization helpers
 * for Cloudflare Workers (`chatfxp-ingest`, `chatfxp-api`).
 *
 * Designed for < 5ms CPU on Free-Tier Workers: pure string/regex operations,
 * bounded iterative entity decoding (handles double/triple-encoded entities),
 * Windows-1252 C1 mapping, stray HTML tag stripping, and whitespace cleanup.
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

const NAMED_HTML_ENTITIES: Readonly<Record<string, string>> = {
  // Core XML
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",

  // Spaces & invisible directional / soft-hyphen controls
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  zwj: '',
  zwnj: '',
  lrm: '',
  rlm: '',

  // Typography & punctuation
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
  frasl: '⁄',
  tilde: '˜',
  circ: 'ˆ',

  // Symbols, currency & math
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  curren: '¤',
  sect: '§',
  para: '¶',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  micro: 'µ',
  frac14: '¼',
  frac12: '½',
  frac34: '¾',
  sup1: '¹',
  sup2: '²',
  sup3: '³',
  iexcl: '¡',
  iquest: '¿',
  permil: '‰',
  dagger: '†',
  Dagger: '‡',
  larr: '←',
  uarr: '↑',
  rarr: '→',
  darr: '↓',
  harr: '↔',
  le: '≤',
  ge: '≥',
  ne: '≠',
  asymp: '≈',
  equiv: '≡',
  minus: '−',
  infin: '∞',
  radic: '√',

  // Common Latin-1 accented letters (lowercase & uppercase)
  aacute: 'á',
  agrave: 'à',
  acirc: 'â',
  auml: 'ä',
  aring: 'å',
  aelig: 'æ',
  ccedil: 'ç',
  eacute: 'é',
  egrave: 'è',
  ecirc: 'ê',
  euml: 'ë',
  iacute: 'í',
  igrave: 'ì',
  icirc: 'î',
  iuml: 'ï',
  ntilde: 'ñ',
  oacute: 'ó',
  ograve: 'ò',
  ocirc: 'ô',
  ouml: 'ö',
  oslash: 'ø',
  uacute: 'ú',
  ugrave: 'ù',
  ucirc: 'û',
  uuml: 'ü',
  szlig: 'ß',
  Aacute: 'Á',
  Agrave: 'À',
  Acirc: 'Â',
  Auml: 'Ä',
  Aring: 'Å',
  AElig: 'Æ',
  Ccedil: 'Ç',
  Eacute: 'É',
  Egrave: 'È',
  Ecirc: 'Ê',
  Euml: 'Ë',
  Iacute: 'Í',
  Igrave: 'Ì',
  Icirc: 'Î',
  Iuml: 'Ï',
  Ntilde: 'Ñ',
  Oacute: 'Ó',
  Ograve: 'Ò',
  Ocirc: 'Ô',
  Ouml: 'Ö',
  Oslash: 'Ø',
  Uacute: 'Ú',
  Ugrave: 'Ù',
  Ucirc: 'Û',
  Uuml: 'Ü',
};

const ENTITY_RE = /&(?:#x([0-9a-fA-F]{1,8})|#(\d{1,10})|([a-zA-Z][a-zA-Z0-9]{1,31}));/g;
const SCRIPT_STYLE_COMMENT_RE = /<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>|<!--[\s\S]*?-->/gi;
const BLOCK_OR_BR_TAG_RE = /<br\s*\/?>|<\/?(?:p|div|li|ul|ol|tr|td|th|table|h[1-6]|blockquote|section|article|header|footer|aside|nav|hr|pre)\b[^>]*>/gi;
const REMAINING_TAG_RE = /<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s[^<>]*)?\/?>/g;
const UNICODE_SPACES_RE = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;
const INVISIBLE_CLUTTER_RE = /[\u00AD\u200B\uFEFF]/g;

function decodeCodePoint(cp: number): string {
  if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff) return '';
  // Reject UTF-16 surrogates
  if (cp >= 0xd800 && cp <= 0xdfff) return '';
  // Map Windows-1252 C1 range (common in legacy Israeli/news RSS feeds)
  if (cp >= 0x80 && cp <= 0x9f) {
    return WIN1252_C1_MAP[cp] ?? '';
  }
  // Reject non-whitespace ASCII control chars
  if ((cp < 0x20 && cp !== 0x09 && cp !== 0x0a && cp !== 0x0d) || cp === 0x7f) {
    return '';
  }
  if (cp === 0x00a0) return ' ';
  try {
    return String.fromCodePoint(cp);
  } catch {
    return '';
  }
}

/**
 * Decodes named, decimal (`&#...;`), and hex (`&#x...;`) HTML/XML entities.
 * Runs up to `maxPasses` (default 3) iterative passes so double/triple-encoded
 * entities like `&amp;#8226;`, `&amp;#39;`, and `&amp;quot;` decode cleanly.
 */
export function decodeHtmlEntities(input: string, maxPasses = 3): string {
  if (!input || !input.includes('&')) return input;
  let current = input;
  const passes = Math.max(1, Math.min(maxPasses, 5));

  for (let i = 0; i < passes; i++) {
    if (!current.includes('&')) break;
    const next = current.replace(
      ENTITY_RE,
      (match, hex: string | undefined, dec: string | undefined, named: string | undefined) => {
        if (hex !== undefined) {
          return decodeCodePoint(parseInt(hex, 16));
        }
        if (dec !== undefined) {
          return decodeCodePoint(parseInt(dec, 10));
        }
        if (named !== undefined) {
          if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, named)) {
            return NAMED_HTML_ENTITIES[named];
          }
          const lower = named.toLowerCase();
          if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, lower)) {
            return NAMED_HTML_ENTITIES[lower];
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
 * Strips `<script>`/`<style>` blocks, HTML comments, and stray HTML/XML tags
 * while preserving non-tag angle brackets (e.g. `5 < 10 & 20 > 15`).
 */
export function stripHtmlTags(input: string, preserveNewlines = false): string {
  if (!input || !input.includes('<')) return input;
  const blockSep = preserveNewlines ? '\n' : ' ';
  return input
    .replace(SCRIPT_STYLE_COMMENT_RE, ' ')
    .replace(BLOCK_OR_BR_TAG_RE, blockSep)
    .replace(REMAINING_TAG_RE, ' ');
}

/**
 * Normalizes Unicode spaces, removes invisible formatting clutter, and
 * collapses whitespace/newlines cleanly.
 */
export function normalizeWhitespace(input: string, preserveNewlines = false): string {
  if (!input) return '';
  let out = input
    .replace(UNICODE_SPACES_RE, ' ')
    .replace(INVISIBLE_CLUTTER_RE, '')
    .replace(/\r\n?/g, '\n');

  if (preserveNewlines) {
    out = out
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return out;
  }

  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Full pipeline for human-readable feed headlines, summaries, titles, and snippets:
 * CDATA unwrap -> strip tags -> iterative entity decode -> strip tags exposed by
 * entity decoding -> final entity pass if needed -> normalize whitespace -> optional slice.
 */
export function sanitizeText(
  raw: unknown,
  maxLength?: number,
  opts?: { preserveNewlines?: boolean },
): string {
  if (typeof raw !== 'string' || !raw) return '';
  const preserveNewlines = Boolean(opts?.preserveNewlines);

  let str = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  str = stripHtmlTags(str, preserveNewlines);
  str = decodeHtmlEntities(str, 3);
  str = stripHtmlTags(str, preserveNewlines);
  if (str.includes('&')) {
    str = decodeHtmlEntities(str, 2);
  }
  let out = normalizeWhitespace(str, preserveNewlines);

  if (maxLength && maxLength > 0 && out.length > maxLength) {
    out = out.slice(0, maxLength).trim();
  }
  return out;
}

/**
 * Sanitizes URLs extracted from XML/HTML attributes or tags:
 * unwraps CDATA, decodes entities (e.g. `&amp;` -> `&` in query strings),
 * and strips control characters/whitespace without corrupting URL syntax.
 */
export function sanitizeUrl(raw: unknown, maxLength = 400): string {
  if (typeof raw !== 'string' || !raw) return '';
  let str = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  str = decodeHtmlEntities(str, 3);
  str = str.replace(/[\u0000-\u001F\u007F\r\n\t]+/g, '').trim();
  if (maxLength > 0 && str.length > maxLength) {
    str = str.slice(0, maxLength);
  }
  return str;
}

function escapeTagRegex(tag: string): string {
  return tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractXmlTagText(block: string, tag: string, maxLength?: number): string {
  const safeTag = escapeTagRegex(tag);
  const match = block.match(new RegExp(`<${safeTag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${safeTag}>`, 'i'));
  return match ? sanitizeText(match[1], maxLength) : '';
}

export function extractXmlTagUrl(block: string, tag: string, maxLength = 400): string {
  const safeTag = escapeTagRegex(tag);
  const match = block.match(new RegExp(`<${safeTag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${safeTag}>`, 'i'));
  return match ? sanitizeUrl(match[1], maxLength) : '';
}

export function sanitizeFeedItem<
  T extends {
    title?: string;
    summary?: string;
    link?: string;
    source?: string;
    category?: string;
    publishedAt?: string;
  },
>(item: T): T {
  const copy = { ...item };
  if (typeof copy.title === 'string') copy.title = sanitizeText(copy.title, 180);
  if (typeof copy.summary === 'string') copy.summary = sanitizeText(copy.summary, 240);
  if (typeof copy.link === 'string') copy.link = sanitizeUrl(copy.link, 400);
  if (typeof copy.source === 'string') copy.source = sanitizeText(copy.source, 80);
  if (typeof copy.category === 'string') copy.category = sanitizeText(copy.category, 80);
  if (typeof copy.publishedAt === 'string') copy.publishedAt = sanitizeText(copy.publishedAt, 80);
  return copy;
}
