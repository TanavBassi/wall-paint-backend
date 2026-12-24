import { setServers } from 'node:dns';
import type { ConfigService } from '@nestjs/config';
import type { MongooseModuleFactoryOptions } from '@nestjs/mongoose';
import type { Env } from './env.js';

export function databaseOptions(
  config: ConfigService<Env, true>,
): MongooseModuleFactoryOptions {
  const dnsServers = config.get('DNS_SERVERS', { infer: true });
  // This changes only this program, not the computer's network settings.
  if (dnsServers) setServers(dnsServers.split(',').map((s) => s.trim()));
  return {
    uri: config.get('MONGODB_URI', { infer: true }),
    serverSelectionTimeoutMS: 10_000,
    retryAttempts: 2,
    connectionErrorFactory: explainDatabaseError,
  };
}

/** Turns the usual connection errors into a message that says what to do. */
export function explainDatabaseError(
  error: Error & { code?: unknown; syscall?: unknown },
): Error {
  const help = advice(error);
  return help
    ? new Error(`Cannot connect to MongoDB. ${help}`, { cause: error })
    : error;
}

function advice({
  name,
  message,
  code,
  syscall,
}: Error & { code?: unknown; syscall?: unknown }) {
  if (syscall === 'querySrv' || syscall === 'queryTxt') {
    return code === 'ENOTFOUND' || code === 'ENODATA'
      ? 'The address in MONGODB_URI does not exist. Copy it again from Atlas: Connect > Drivers.'
      : 'This computer could not look up the MongoDB address (a DNS problem, not a wrong password). Put DNS_SERVERS=8.8.8.8,1.1.1.1 in .env and start again.';
  }
  if (
    code === 8000 ||
    code === 18 ||
    /bad auth|authentication failed/i.test(message)
  ) {
    return 'The database user name or password in MONGODB_URI is wrong. Check it in Atlas: Database Access.';
  }
  if (
    name === 'MongooseServerSelectionError' ||
    name === 'MongoServerSelectionError'
  ) {
    return 'The database did not answer. In Atlas, open Network Access and add your current IP address. For a database on this computer, check that it is running.';
  }
  return undefined;
}
