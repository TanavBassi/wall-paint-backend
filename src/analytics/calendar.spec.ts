import { lastDays, safeTimeZone } from './calendar.js';

describe('lastDays', () => {
  it('lists days in order and ends with today', () => {
    expect(lastDays(3, 'UTC', new Date('2026-03-01T10:00:00Z'))).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
    ]);
  });

  it('uses the local day, not the UTC day', () => {
    // 20:00 UTC on the 24th is already 01:30 on the 25th in India.
    expect(
      lastDays(1, 'Asia/Kolkata', new Date('2026-12-24T20:00:00Z')),
    ).toEqual(['2026-12-25']);
  });

  it('does not skip or repeat a day when clocks change', () => {
    expect(
      lastDays(3, 'America/New_York', new Date('2026-03-09T03:30:00Z')),
    ).toEqual(['2026-03-06', '2026-03-07', '2026-03-08']);
  });
});

describe('safeTimeZone', () => {
  it('falls back to UTC for an unknown name', () => {
    expect(safeTimeZone('Asia/Kolkata')).toBe('Asia/Kolkata');
    expect(safeTimeZone('Mars/Base')).toBe('UTC');
  });
});
