import { secondsToAdd } from './visit-time.js';

const at = (seconds: number) => new Date(seconds * 1000);

describe('secondsToAdd', () => {
  it('adds the time since the last signal', () => {
    expect(secondsToAdd(at(0), at(60))).toBe(60);
  });

  it('adds at most 90 seconds after a silence', () => {
    expect(secondsToAdd(at(0), at(20 * 60))).toBe(90);
  });

  it('starts a new visit after more than 30 minutes', () => {
    expect(secondsToAdd(at(0), at(30 * 60 + 1))).toBeNull();
  });

  it('never takes time away', () => {
    expect(secondsToAdd(at(10), at(5))).toBe(0);
  });
});
