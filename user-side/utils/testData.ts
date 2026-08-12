function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var ${name} - copy .env.example to .env and fill in real values.`);
  }
  return value;
}

export const users = {
  standard: {
    email: requiredEnv('TEST_USER_EMAIL'),
    password: requiredEnv('TEST_USER_PASSWORD'),
  },
  admin: {
    email: process.env.ADMIN_USER_EMAIL ?? '',
    password: process.env.ADMIN_USER_PASSWORD ?? '',
  },
  unregisteredEmail: process.env.UNREGISTERED_EMAIL ?? 'no-such-user-jssd-qa@example.com',
};

export const hasAdminAccount = () => Boolean(users.admin.email && users.admin.password);

/** Unique-ish suffix for data created during a test run (contact form, messages, new members). */
export function runTag(): string {
  return `qa-${process.env.TEST_RUN_ID ?? 'local'}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Letters-only random suffix, for name fields that reject digits/hyphens
 * (the Sign Up and Edit Members forms both validate "letters and spaces only").
 */
export function randomNameSuffix(length = 6): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return Array.from({ length }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

/**
 * A fresh 10-digit phone number each call - needed anywhere a test EDITS an
 * existing record (e.g. TS_20's "edit member" tests), since a hardcoded
 * value becomes a no-op ("No changes to save") once a prior run already set
 * that same value on a re-run against this shared account.
 */
export function randomPhoneNumber(): string {
  const digits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
  return `555${digits}`;
}
