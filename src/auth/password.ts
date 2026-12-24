import bcrypt from 'bcryptjs';

/** Scrambles a password one way. 12 rounds makes guessing slow but keeps login quick. */
export const hashPassword = (password: string) => bcrypt.hash(password, 12);
