// @ts-check
// This test FAILS ON PURPOSE so you can practise reading a failure report.
const { test, expect } = require('@playwright/test');

test('DEMO wrong expected heading', async ({ page }) => {
  await page.goto('/');

  // The real heading ends with "Party!", not "Picnic!"
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plan My Dream Birthday Picnic!');
});
