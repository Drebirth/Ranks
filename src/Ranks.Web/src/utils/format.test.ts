import { describe, expect, it } from 'vitest';
import {
  formatAveragePosition,
  formatGlobalScore,
  formatRelativeDate,
  getCategoryIcon,
  isGuid,
} from './format';

describe('format utilities', () => {
  it('converts globalScore 0..1 to pt-BR scale 0..100 with 1 decimal', () => {
    expect(formatGlobalScore(0.833333, 2)).toBe('83,3');
    expect(formatGlobalScore(0.964, 10)).toBe('96,4');
    expect(formatGlobalScore(0, 0)).toBe('—');
  });

  it('formats average position safely', () => {
    expect(formatAveragePosition(1.4)).toBe('1,4');
    expect(formatAveragePosition(null)).toBe('—');
    expect(formatAveragePosition(undefined)).toBe('—');
  });

  it('maps fixed category slugs to Material Symbols icons', () => {
    expect(getCategoryIcon('games')).toBe('sports_esports');
    expect(getCategoryIcon('hqs-mangas')).toBe('auto_stories');
    expect(getCategoryIcon('desconhecida')).toBe('leaderboard');
  });

  it('validates GUID format', () => {
    expect(isGuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isGuid('melhores-rpgs')).toBe(false);
  });

  it('formats relative dates in Portuguese', () => {
    const now = new Date('2026-12-04T15:00:00Z');
    expect(formatRelativeDate('2026-12-04T14:59:30Z', now)).toBe('agora mesmo');
    expect(formatRelativeDate('2026-12-04T13:00:00Z', now)).toBe('há 2 horas');
    expect(formatRelativeDate('2026-12-03T15:00:00Z', now)).toBe('há 1 dia');
  });
});
