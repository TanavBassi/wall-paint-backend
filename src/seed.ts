// Fills an empty database with starter colours and patterns and creates the first administrator.
// Run it with "npm run seed". Running it again changes nothing that already exists.
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { Model } from 'mongoose';
import { AppModule } from './app.module.js';
import { RegisterDto } from './auth/auth.dto.js';
import { hashPassword } from './auth/password.js';
import { Color } from './colors/color.schema.js';
import { Pattern } from './patterns/pattern.schema.js';
import { COLORS, PATTERNS } from './seed-data.js';
import { UsersService } from './users/users.service.js';

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  const colors = app.get<Model<Color>>(getModelToken(Color.name), {
    strict: false,
  });
  const patterns = app.get<Model<Pattern>>(getModelToken(Pattern.name), {
    strict: false,
  });
  for (const { name, ...rest } of COLORS) {
    await colors.updateOne({ name }, { $setOnInsert: rest }, { upsert: true });
  }
  for (const { name, ...rest } of PATTERNS) {
    await patterns.updateOne(
      { name },
      { $setOnInsert: rest },
      { upsert: true },
    );
  }
  console.log(
    `Ready: ${COLORS.length} colours and ${PATTERNS.length} patterns.`,
  );
  await createAdmin(app.get(UsersService, { strict: false }));
} finally {
  await app.close();
}

async function createAdmin(users: UsersService) {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log(
      'No administrator created. Fill in ADMIN_EMAIL and ADMIN_PASSWORD in .env first.',
    );
    return;
  }
  const admin = plainToInstance(RegisterDto, {
    name: ADMIN_NAME || 'Admin',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  const problems = (await validate(admin)).flatMap((e) =>
    Object.values(e.constraints ?? {}),
  );
  if (problems.length) {
    console.error(`Administrator not created: ${problems.join(', ')}`);
    process.exitCode = 1;
    return;
  }
  if (await users.findByEmailWithPassword(admin.email)) {
    console.log(
      `${admin.email} already has an account, so it was left unchanged.`,
    );
    return;
  }
  await users.create({
    name: admin.name,
    email: admin.email,
    passwordHash: await hashPassword(admin.password),
    role: 'admin',
  });
  console.log(`Administrator ${admin.email} created.`);
}
