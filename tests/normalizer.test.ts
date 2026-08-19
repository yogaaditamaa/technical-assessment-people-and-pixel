import { describe, it, expect } from 'vitest';
import {
  normalizeSource,
  parseDate,
  sanitizeContent,
  parseEngagement,
  computeContentHash,
} from '../src/utils/normalizer';

describe('Data Normalizer Utilities Unit Tests', () => {
  describe('normalizeSource', () => {
    it('mengubah variasi nama sumber ke format resmi (canonical)', () => {
      expect(normalizeSource('thestar')).toBe('The Star');
      expect(normalizeSource('The Star')).toBe('The Star');
      expect(normalizeSource('malaysiakini ')).toBe('Malaysiakini');
      expect(normalizeSource('TWITTER')).toBe('Twitter');
    });

    it('memberikan kapitalisasi kata untuk sumber yang belum terdaftar', () => {
      expect(normalizeSource('tech crunch')).toBe('Tech Crunch');
      expect(normalizeSource(null)).toBe('Unknown');
    });
  });

  describe('parseDate', () => {
    it('mengurai string tanggal ISO8601', () => {
      const d = parseDate('2026-08-10T08:15:00Z');
      expect(d).not.toBeNull();
      expect(d?.toISOString()).toBe('2026-08-10T08:15:00.000Z');
    });

    it('mengurai SQL datetime string dengan spasi', () => {
      const d = parseDate('2026-08-10 08:20:00');
      expect(d).not.toBeNull();
      expect(d?.toISOString()).toContain('2026-08-10T08:20:00');
    });

    it('mengurai tanggal format UK (DD/MM/YYYY)', () => {
      const d = parseDate('11/08/2026');
      expect(d).not.toBeNull();
      expect(d?.getUTCFullYear()).toBe(2026);
      expect(d?.getUTCMonth()).toBe(7); // Bulan Agustus (0-indexed)
      expect(d?.getUTCDate()).toBe(11);
    });

    it('mengurai Unix timestamp angka dalam detik', () => {
      const d = parseDate(1786435200);
      expect(d).not.toBeNull();
      expect(d?.getTime()).toBe(1786435200 * 1000);
    });

    it('mengembalikan null jika tanggal kosong/invalid', () => {
      expect(parseDate(null)).toBeNull();
      expect(parseDate('')).toBeNull();
      expect(parseDate('invalid-date')).toBeNull();
    });
  });

  describe('sanitizeContent', () => {
    it('membersihkan tag HTML dan script XSS', () => {
      const result = sanitizeContent(
        '<p>Ringgit menguat buoyed by&nbsp;sentiment.</p><script>alert(1)</script>'
      );
      expect(result.cleanText).not.toContain('<p>');
      expect(result.cleanText).not.toContain('<script>');
      expect(result.cleanText).toContain('Ringgit menguat');
    });
  });

  describe('parseEngagement', () => {
    it('mengubah string berformat koma menjadi integer', () => {
      expect(parseEngagement('1,204')).toBe(1204);
      expect(parseEngagement('3,402')).toBe(3402);
    });

    it('menangani input angka murni dan null', () => {
      expect(parseEngagement(412)).toBe(412);
      expect(parseEngagement(null)).toBe(0);
    });
  });

  describe('computeContentHash', () => {
    it('menghasilkan hash SHA256 konsisten', () => {
      const h1 = computeContentHash('https://example.com', 'Judul', 'Konten');
      const h2 = computeContentHash('https://example.com', 'Judul', 'Konten');
      expect(h1).toBe(h2);
      expect(h1.length).toBe(64);
    });
  });
});
