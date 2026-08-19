import { describe, it, expect } from 'vitest';
import { stripHtml, normalizeSource, parseDate, generateContentHash } from '../src/utils/normalizer';

describe('Normalizer Utility Tests', () => {
  it('should strip HTML tags correctly', () => {
    const rawHtml = '<p>Hello <strong>world</strong>!</p>';
    expect(stripHtml(rawHtml)).toBe('Hello world!');
  });

  it('should normalize source names correctly', () => {
    expect(normalizeSource(' TWITTER ')).toBe('Twitter');
    expect(normalizeSource('News_Portal')).toBe('News_Portal');
  });

  it('should parse valid dates and return null for invalid ones', () => {
    const validDate = parseDate('2026-08-19T10:00:00Z');
    expect(validDate).toBeInstanceOf(Date);
    expect(parseDate('invalid-date-string')).toBeNull();
  });

  it('should generate identical SHA-256 hash for identical content regardless of casing/whitespace', () => {
    const hash1 = generateContentHash(' Title ', 'Content ', ' Twitter ');
    const hash2 = generateContentHash('title', 'content', 'twitter');
    expect(hash1).toBe(hash2);
  });
});
