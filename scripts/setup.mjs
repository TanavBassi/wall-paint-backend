// Creates .env from .env.example with a random JWT secret.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) {
  console.log('.env already exists, so nothing was changed.');
} else {
  const secret = randomBytes(48).toString('hex');
  const template = readFileSync('.env.example', 'utf8');
  writeFileSync('.env', template.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`), { mode: 0o600 });
  console.log('Created .env. Open it and fill in MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD.');
}
