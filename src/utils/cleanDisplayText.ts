/**
 * Isomorphic, XSS-safe display text sanitizer for all user-facing strings
 * sourced from RSS feeds, external APIs, Cloudflare KV, caches, or Firestore.
 *
 * - Decodes named HTML entities (&quot;, &amp;, &apos;, &nbsp;, &lt;, &gt;, typography, etc.)
 * - Decodes decimal numeric entities (&#8226;, &#39;, &#1488;, ...) including Windows-1252 quirks
 * - Decodes hex numeric entities (&#x2022;, &#x27;, &#x00A0;, ...)
 * - Unwraps CDATA blocks and strips <script>/<style> blocks plus any leftover HTML tags
 * - Safely handles double-encoded entities (up to 3 passes) WITHOUT using dangerouslySetInnerHTML
 * - Collapses redundant whitespace and trims
 */

const NAMED_HTML_ENTITIES: Readonly<Record<string, string>> = {
  quot: '"',
  amp: '&',
  apos: "'",
  nbsp: ' ',
  lt: '<',
  gt: '>',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  sbquo: '‚',
  ldquo: '“',
  rdquo: '”',
  bdquo: '„',
  hellip: '…',
  bull: '•',
  middot: '·',
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  sect: '§',
  para: '¶',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  minus: '−',
  prime: '′',
  Prime: '″',
  laquo: '«',
  raquo: '»',
  lsaquo: '‹',
  rsaquo: '›',
  frac14: '¼',
  frac12: '½',
  frac34: '¾',
  larr: '←',
  rarr: '→',
  uarr: '↑',
  darr: '↓',
  harr: '↔',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  zwj: '',
  zwnj: '',
  lrm: '',
  rlm: '',
  // Hebrew punctuation & nikud aliases occasionally seen in feeds
  geresh: '׳',
  gershayim: '״',
  maqaf: '־',
};

/**
 * Legacy Windows-1252 mappings for numeric entities 128..159 (common in older RSS feeds).
 */
const WIN1252_MAP: Readonly<Record<number, string>> = {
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

function decodeNumericCodePoint(codePoint: number): string {
  if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
    return '';
  }
  if (codePoint >= 0x80 && codePoint <= 0x9f) {
    return WIN1252_MAP[codePoint] ?? '';
  }
  // Drop C0 control characters (keep tab/newline/CR for whitespace collapsing)
  if ((codePoint < 0x20 && codePoint !== 0x09 && codePoint !== 0x0a && codePoint !== 0x0d) || codePoint === 0x7f) {
    return '';
  }
  if (codePoint === 0xa0) return ' ';
  try {
    return String.fromCodePoint(codePoint);
  } catch {
    return '';
  }
}

const ENTITY_PATTERN = /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g;
// Handles malformed feeds omitting the trailing semicolon (e.g. "&#034כומתת") or reversing "#" and digits in RTL ("&034#;")
const MALFORMED_NUMERIC_ENTITY_PATTERN = /&#(x[0-9a-fA-F]{2,6}|\d{2,5})(?=[^0-9a-fA-F;]|$)|&(\d{2,5})#;/g;
const INVISIBLE_BIDI_PATTERN = /[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]+/g;

function decodeEntitiesOnce(text: string): string {
  const decoded = text.replace(ENTITY_PATTERN, (full, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = Number.parseInt(body.slice(2), 16);
      return decodeNumericCodePoint(code);
    }
    if (body.startsWith('#')) {
      const code = Number.parseInt(body.slice(1), 10);
      return decodeNumericCodePoint(code);
    }
    const lower = body.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, body)) {
      return NAMED_HTML_ENTITIES[body];
    }
    if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, lower)) {
      return NAMED_HTML_ENTITIES[lower];
    }
    return full;
  });

  return decoded.replace(MALFORMED_NUMERIC_ENTITY_PATTERN, (full, normal?: string, reversed?: string) => {
    if (reversed) {
      const code = Number.parseInt(reversed, 10);
      if (code === 34 || code === 39 || code === 38 || code === 60 || code === 62 || code === 160 || (code >= 8210 && code <= 8231)) {
        return decodeNumericCodePoint(code);
      }
      return full;
    }
    if (!normal) return full;
    if (normal.startsWith('x') || normal.startsWith('X')) {
      const code = Number.parseInt(normal.slice(1), 16);
      return code === 0x22 || code === 0x27 || code === 0x26 || code === 0xa0 || (code >= 0x2010 && code <= 0x2027)
        ? decodeNumericCodePoint(code)
        : full;
    }
    const code = Number.parseInt(normal, 10);
    return code === 34 || code === 39 || code === 38 || code === 60 || code === 62 || code === 160 || (code >= 8210 && code <= 8231)
      ? decodeNumericCodePoint(code)
      : full;
  });
}

function stripTagsAndWrappers(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:p|div|li|ul|ol|h[1-6]|tr|td|th|blockquote|section|article)\b[^>]*>/gi, ' ')
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ');
}

export interface CleanDisplayTextOptions {
  /** Optional maximum character length after cleaning. */
  maxLength?: number;
  /** Preserve line breaks for multi-line user posts or comments. Default false. */
  preserveNewlines?: boolean;
}

/**
 * Safely decodes HTML entities (named, decimal, hex), strips leftover HTML tags,
 * and collapses extra whitespace without ever touching innerHTML or dangerouslySetInnerHTML.
 */
export function cleanDisplayText(
  input: unknown,
  options?: CleanDisplayTextOptions | number,
): string {
  if (input === null || input === undefined) return '';
  let text = typeof input === 'string' ? input : String(input);
  if (!text) return '';

  const maxLength = typeof options === 'number' ? options : options?.maxLength;
  const preserveNewlines = typeof options === 'object' ? Boolean(options?.preserveNewlines) : false;

  // Strip invisible BiDi/zero-width marks before decoding so they never split HTML entities
  text = text.replace(INVISIBLE_BIDI_PATTERN, '');

  // Iteratively unwrap CDATA/tags and decode entities (handles deeply double-encoded RSS/API strings)
  for (let pass = 0; pass < 6; pass += 1) {
    const prev = text;
    text = stripTagsAndWrappers(text);
    text = decodeEntitiesOnce(text);
    // Strip any tags that only became visible after decoding (&lt;b&gt; -> <b>)
    if (text.includes('<') && text.includes('>')) {
      text = stripTagsAndWrappers(text);
    }
    if (text === prev) break;
  }

  // Final sweep for dangling unclosed tag fragments like "<img src=..."
  if (text.includes('<')) {
    text = text.replace(/<\/?[a-zA-Z][^>]*$/g, '');
  }

  if (preserveNewlines) {
    text = text
      .replace(/\r\n?/g, '\n')
      .replace(/[\u00A0\u2002\u2003\u2009\t\f\v]+/g, ' ')
      .replace(/ {2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .split('\n')
      .map((line) => line.trim())
      .join('\n')
      .trim();
  } else {
    text = text
      .replace(/[\u00A0\u2002\u2003\u2009\s]+/g, ' ')
      .trim();
  }

  if (typeof maxLength === 'number' && maxLength > 0 && text.length > maxLength) {
    return text.slice(0, maxLength).trim();
  }

  return text;
}
