import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

const BASE_URL = process.env.BASE_URL ?? 'https://jssd-react.bitcotapps.com';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  // The backend has real, sometimes-significant latency under load (cold starts,
  // server actions) - default assertion timeout is generous to absorb that.
  expect: { timeout: 20_000 },
  fullyParallel: false, // flows share seeded member/family data - run serially to avoid cross-test interference
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 1,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'public',
      testMatch: /ts0[1-4]-.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'authenticated',
      // Every spec except the public (ts01-04) ones, rather than an explicit
      // ts05-29 range - a future ts30+ spec would otherwise silently match no
      // project and never run under `npm test`/`test:auth`.
      testMatch: /\.spec\.ts$/,
      testIgnore: /ts0[1-4]-.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
      },
      dependencies: ['setup'],
    },
    // Cross-browser variants of the same two suites, reusing the one 'setup'
    // project's storage state (it's just serialized cookies/localStorage, not
    // tied to a browser engine, so every project can safely share the file).
    // `public`/`authenticated` above stay the default (Chromium) so existing
    // `npm test` / `npm run test:public` / `npm run test:auth` behavior is
    // unchanged - these are opt-in via `--project=<name>`.
    {
      name: 'public-firefox',
      testMatch: /ts0[1-4]-.*\.spec\.ts/,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'authenticated-firefox',
      testMatch: /\.spec\.ts$/,
      testIgnore: /ts0[1-4]-.*\.spec\.ts/,
      use: {
        ...devices['Desktop Firefox'],
        storageState: 'playwright/.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'public-webkit',
      testMatch: /ts0[1-4]-.*\.spec\.ts/,
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'authenticated-webkit',
      testMatch: /\.spec\.ts$/,
      testIgnore: /ts0[1-4]-.*\.spec\.ts/,
      use: {
        ...devices['Desktop Safari'],
        storageState: 'playwright/.auth/user.json',
      },
      dependencies: ['setup'],
    },
  ],
});
