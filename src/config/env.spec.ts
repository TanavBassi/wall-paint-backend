import { validateEnv } from './env.js';

const good = {
  MONGODB_URI: 'mongodb://localhost/test',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('fills in defaults and turns numbers into numbers', () => {
    const env = validateEnv({ ...good, PORT: '4000' });
    expect(env.PORT).toBe(4000);
    expect(env.JWT_EXPIRES_IN_DAYS).toBe(7);
  });

  it('explains what is missing', () => {
    expect(() => validateEnv({ ...good, MONGODB_URI: '' })).toThrow(
      'MONGODB_URI',
    );
    expect(() => validateEnv({ ...good, JWT_SECRET: 'short' })).toThrow(
      'JWT_SECRET',
    );
  });
});
