import crypto from 'crypto';

export interface RawMention {
  id?: string | number;
  external_id?: string | number;
  title?: string;
  content?: string;
  source?: string;
  url?: string;
  author?: string;
  published_at?: string | number;
  created_at?: string | number;
  engagement?: string | number;
  [key: string]: any;
}

export interface CleanMention {
  external_id: string | null;
  title: string;
  content: string;
  cleaned_content: string;
  source: string;
  url: string | null;
  author: string | null;
  published_at: Date | null;
  engagement: number;
  content_hash: string;
  raw_payload: any;
}

// Strip HTML tags and non-Latin1 emojis
export function stripHtml(html: string): string {
  if (!html) return '';
  const clean = html
    .replace(/<script\b[^<]*>([\s\S]*?)<\/script>/gi, '')
    .replace(/<style\b[^<]*>([\s\S]*?)<\/style>/gi, '')
    .replace(/<[^>]*>?/gm, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

  return clean.replace(/[^\x00-\x7F\xA0-\xFF]/g, '').trim();
}

// Sanitize content helper
export function sanitizeContent(html: string) {
  const cleanText = stripHtml(html);
  const safeRawText = (html || '').replace(/[^\x00-\x7F\xA0-\xFF]/g, '').trim();
  return {
    cleanText,
    rawText: safeRawText,
  };
}

// Normalize source name
export function normalizeSource(source?: string | null): string {
  if (!source || !source.trim()) return 'Unknown';

  const clean = source.trim();
  const lower = clean.toLowerCase();

  const canonicalMap: Record<string, string> = {
    thestar: 'The Star',
    'the star': 'The Star',
    malaysiakini: 'Malaysiakini',
    twitter: 'Twitter',
    facebook: 'Facebook',
    instagram: 'Instagram',
    nst: 'New Straits Times',
    'new straits times': 'New Straits Times',
    news_portal: 'News_Portal',
  };

  if (canonicalMap[lower]) {
    return canonicalMap[lower];
  }

  return clean
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Parse date string (ISO8601, UK format, unix timestamp)
export function parseDate(dateStr?: string | number | null): Date | null {
  if (!dateStr) return null;

  if (typeof dateStr === 'number') {
    const ms = dateStr < 1e11 ? dateStr * 1000 : dateStr;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }

  const str = String(dateStr).trim();
  if (!str) return null;

  if (/^\d{9,12}$/.test(str)) {
    const ts = parseInt(str, 10);
    return new Date(ts * 1000);
  }

  const ukMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ukMatch) {
    const day = parseInt(ukMatch[1], 10);
    const month = parseInt(ukMatch[2], 10) - 1;
    const year = parseInt(ukMatch[3], 10);
    return new Date(Date.UTC(year, month, day));
  }

  let isoStr = str.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})/, '$1T$2');
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(isoStr)) {
    isoStr += 'Z';
  }

  const d = new Date(isoStr);
  return isNaN(d.getTime()) ? null : d;
}

// Parse engagement count
export function parseEngagement(engagement?: string | number | null): number {
  if (engagement === null || engagement === undefined) return 0;
  if (typeof engagement === 'number') return Math.max(0, Math.floor(engagement));

  const cleanStr = String(engagement).replace(/,/g, '').trim();
  const val = parseInt(cleanStr, 10);
  return isNaN(val) ? 0 : Math.max(0, val);
}

// Generate SHA-256 content hash
export function computeContentHash(url?: string | null, title?: string | null, content?: string | null): string {
  const normUrl = (url || '').trim().toLowerCase();
  const normTitle = (title || '').trim().toLowerCase();
  const normContent = stripHtml(content || '').trim().toLowerCase();
  const base = `${normUrl}|${normTitle}|${normContent}`;
  return crypto.createHash('sha256').update(base).digest('hex');
}

export function generateContentHash(title: string, cleanedContent: string, source: string): string {
  const normalizedString = `${title.trim().toLowerCase()}|${cleanedContent.trim().toLowerCase()}|${source.trim().toLowerCase()}`;
  return crypto.createHash('sha256').update(normalizedString).digest('hex');
}

// Normalize raw payload
export function normalizeMention(raw: RawMention): CleanMention {
  const title = (raw.title || 'Untitled').trim();
  const rawContent = (raw.content || '').replace(/[^\x00-\x7F\xA0-\xFF]/g, '').trim();
  const cleanedContent = stripHtml(rawContent);
  const source = normalizeSource(raw.source);
  const publishedAt = parseDate(raw.published_at || raw.created_at);
  const externalId = raw.external_id ? String(raw.external_id) : raw.id ? String(raw.id) : null;
  const hash = generateContentHash(title, cleanedContent, source);
  const engagement = parseEngagement(raw.engagement);

  return {
    external_id: externalId,
    title,
    content: rawContent,
    cleaned_content: cleanedContent,
    source,
    url: raw.url || null,
    author: raw.author || null,
    published_at: publishedAt,
    engagement,
    content_hash: hash,
    raw_payload: raw,
  };
}
