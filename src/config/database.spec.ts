import { explainDatabaseError } from './database.js';

const error = (message: string, extra: object) =>
  Object.assign(new Error(message), extra);

describe('explainDatabaseError', () => {
  it.each([
    [
      'a DNS problem',
      error('querySrv ECONNREFUSED', {
        code: 'ECONNREFUSED',
        syscall: 'querySrv',
      }),
      'DNS_SERVERS=8.8.8.8',
    ],
    [
      'a wrong address',
      error('querySrv ENOTFOUND', { code: 'ENOTFOUND', syscall: 'querySrv' }),
      'does not exist',
    ],
    [
      'a wrong password',
      error('bad auth : authentication failed', { code: 8000 }),
      'password in MONGODB_URI is wrong',
    ],
    [
      'a blocked IP address',
      error('timed out', { name: 'MongooseServerSelectionError' }),
      'Network Access',
    ],
  ])('explains %s', (_, cause, expected) => {
    const explained = explainDatabaseError(cause);
    expect(explained.message).toContain(expected);
    expect(explained.cause).toBe(cause);
  });

  it('leaves other errors as they are', () => {
    const other = new Error('something else');
    expect(explainDatabaseError(other)).toBe(other);
  });
});
