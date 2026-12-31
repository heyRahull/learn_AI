// @ts-check
const os = require('os');
const path = require('path');
const { defineConfig, devices } = require('@playwright/test');

const BASE_URL = 'http://127.0.0.1:5500';

module.exports = defineConfig({
  testDir: './tests',

  // Outside OneDrive, which locks folders while syncing and causes EPERM errors
  outputDir: path.join(os.tmpdir(), 'birthday-party-test-results'),

  // demo-failure.spec.js fails on purpose, so it only runs when DEMO=1 is set
  testIgnore: process.env.DEMO ? [] : ['**/demo-failure.spec.js'],

  fullyParallel: true,

  // "list" prints pass/fail in the terminal, "html" builds the report
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],

  // Evidence collected while tests run
  use: {
    baseURL: BASE_URL, // lets tests write page.goto('/')
    screenshot: { mode: 'on', fullPage: true }, // end-of-test screenshot, pass or fail
    trace: 'retain-on-failure', // step-by-step recording of failed tests
  },

  // Every test runs once per project
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],

  // Playwright starts the web server itself (or reuses one already running)
  webServer: {
    command: 'python -m http.server 5500 --bind 127.0.0.1',
    url: BASE_URL,
    reuseExistingServer: true,
  },
});
