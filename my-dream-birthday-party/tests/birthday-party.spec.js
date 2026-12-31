// @ts-check
const { test, expect } = require('@playwright/test');

// ---------- Helpers ----------

// A date relative to today, as "YYYY-MM-DD". Fixed dates would expire and break the tests.
function dateFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Fills every required field with valid data
async function fillValidForm(page) {
  await page.getByLabel("Birthday person's name").fill('Ananya');
  await page.getByLabel('Birthday date').fill(dateFromToday(10));
  await page.getByLabel('Preferred party theme').selectOption('Space Explorer');
  await page.getByLabel('Number of guests').fill('25');
  await page.getByLabel('Available budget').fill('1500');
  await page.getByLabel('Favourite cake flavour').selectOption('Chocolate');
  await page.getByRole('radio', { name: 'Home' }).check();
  await page.getByRole('checkbox', { name: 'Music and dancing' }).check();
  await page.getByRole('checkbox', { name: 'Photography' }).check();
}

function generateParty(page) {
  return page.getByRole('button', { name: 'Generate My Dream Party' }).click();
}

// ---------- Setup and teardown for every test ----------

let consoleErrors;

test.beforeEach(async ({ page }) => {
  consoleErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.goto('/');
});

test.afterEach(() => {
  expect(consoleErrors, 'browser console errors').toEqual([]);
});

// ---------- Tests ----------

test.describe('Page load and navigation', () => {
  test('TC01 application loads successfully', async ({ page }) => {
    await expect(page).toHaveTitle('My Dream Birthday Party');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plan My Dream Birthday Party!');
    await expect(page.getByRole('button', { name: 'Start Planning' })).toBeVisible();
    await expect(page.locator('#party-summary')).toBeHidden();
  });

  test('TC02 Start Planning moves to the name field', async ({ page }) => {
    await page.getByRole('button', { name: 'Start Planning' }).click();

    await expect(page.getByLabel("Birthday person's name")).toBeFocused();
    await expect(page.getByLabel("Birthday person's name")).toBeInViewport();
  });
});

test.describe('Entering details', () => {
  test('TC03 user can enter birthday details', async ({ page }) => {
    await fillValidForm(page);

    await expect(page.getByLabel("Birthday person's name")).toHaveValue('Ananya');
    await expect(page.getByLabel('Birthday date')).toHaveValue(dateFromToday(10));
    await expect(page.getByLabel('Preferred party theme')).toHaveValue('Space Explorer');
    await expect(page.getByLabel('Number of guests')).toHaveValue('25');
    await expect(page.getByLabel('Available budget')).toHaveValue('1500');
    await expect(page.getByLabel('Favourite cake flavour')).toHaveValue('Chocolate');
    await expect(page.getByRole('radio', { name: 'Home' })).toBeChecked();
  });

  test('TC04 user can select and unselect party preferences', async ({ page }) => {
    const music = page.getByRole('checkbox', { name: 'Music and dancing' });
    const games = page.getByRole('checkbox', { name: 'Games and activities' });

    await music.check();
    await games.check();
    await expect(music).toBeChecked();
    await expect(games).toBeChecked();

    await music.uncheck();
    await expect(music).not.toBeChecked();
    await expect(games).toBeChecked();
  });
});

test.describe('Validation', () => {
  test('TC05 empty form shows every required field message', async ({ page }) => {
    await generateParty(page);

    await expect(page.getByRole('alert')).toContainText('8 highlighted fields');
    await expect(page.locator('#birthday-name-error')).toHaveText("Please enter the birthday person's name.");
    await expect(page.locator('#birthday-date-error')).toHaveText('Please choose the birthday date.');
    await expect(page.locator('#party-theme-error')).toHaveText('Please choose a party theme.');
    await expect(page.locator('#guest-count-error')).toHaveText('Please enter the number of guests.');
    await expect(page.locator('#budget-error')).toHaveText('Please enter your available budget.');
    await expect(page.locator('#cake-flavour-error')).toHaveText('Please choose a cake flavour.');
    await expect(page.locator('#location-error')).toHaveText('Please choose a party location.');
    await expect(page.locator('#preferences-error')).toHaveText('Please choose at least one party preference.');
    await expect(page.getByLabel("Birthday person's name")).toBeFocused();
    await expect(page.locator('#party-summary')).toBeHidden();
  });

  // One test is created for each row of this table
  const invalidInputs = [
    { title: 'name containing digits', label: "Birthday person's name", value: 'R2D2', error: '#birthday-name-error', message: 'only contain letters' },
    { title: 'one-letter name', label: "Birthday person's name", value: 'A', error: '#birthday-name-error', message: 'at least 2 characters' },
    { title: 'name of only spaces', label: "Birthday person's name", value: '   ', error: '#birthday-name-error', message: 'Please enter' },
    { title: 'yesterday as the date', label: 'Birthday date', value: dateFromToday(-1), error: '#birthday-date-error', message: 'cannot be in the past' },
    { title: 'zero guests', label: 'Number of guests', value: '0', error: '#guest-count-error', message: 'between 1 and 500' },
    { title: '501 guests', label: 'Number of guests', value: '501', error: '#guest-count-error', message: 'between 1 and 500' },
    { title: 'half a guest', label: 'Number of guests', value: '2.5', error: '#guest-count-error', message: 'whole number' },
    { title: 'zero budget', label: 'Available budget', value: '0', error: '#budget-error', message: 'at least $1' },
    { title: 'budget over the limit', label: 'Available budget', value: '1000001', error: '#budget-error', message: 'cannot be more than' },
  ];

  for (const { title, label, value, error, message } of invalidInputs) {
    test(`TC06 rejects ${title}`, async ({ page }) => {
      await fillValidForm(page);
      await page.getByLabel(label).fill(value);
      await generateParty(page);

      await expect(page.locator(error)).toContainText(message);
      await expect(page.getByRole('alert')).toContainText('1 highlighted field ');
      await expect(page.locator('#party-summary')).toBeHidden();
    });
  }

  const boundaryValues = [
    { title: 'today, 1 guest and $1', date: 0, guests: '1', budget: '1' },
    { title: '500 guests and $1,000,000', date: 365, guests: '500', budget: '1000000' },
  ];

  for (const { title, date, guests, budget } of boundaryValues) {
    test(`TC07 accepts boundary values: ${title}`, async ({ page }) => {
      await fillValidForm(page);
      await page.getByLabel('Birthday date').fill(dateFromToday(date));
      await page.getByLabel('Number of guests').fill(guests);
      await page.getByLabel('Available budget').fill(budget);
      await generateParty(page);

      await expect(page.locator('#party-summary')).toBeVisible();
    });
  }

  test('TC08 an error message disappears once the field is fixed', async ({ page }) => {
    await generateParty(page);
    await expect(page.locator('#birthday-name-error')).not.toBeEmpty();

    await page.getByLabel("Birthday person's name").fill('Ananya');

    await expect(page.locator('#birthday-name-error')).toBeEmpty();
    await expect(page.getByRole('alert')).toContainText('7 highlighted fields');
  });
});

test.describe('Party summary', () => {
  test('TC09 summary shows exactly what the user entered', async ({ page }) => {
    await fillValidForm(page);
    await generateParty(page);

    await expect(page.locator('#party-summary')).toBeVisible();
    await expect(page.locator('#success-message')).toHaveText("Hooray! Ananya's dream party is ready!");
    await expect(page.locator('#summary-name')).toHaveText('Ananya');
    await expect(page.locator('#summary-countdown')).toHaveText('10 days to go!');
    await expect(page.locator('#summary-theme')).toHaveText('Space Explorer');
    await expect(page.locator('#summary-guests')).toHaveText('25 guests');
    await expect(page.locator('#summary-budget')).toHaveText('$1,500');
    await expect(page.locator('#summary-budget-per-guest')).toHaveText('$60');
    await expect(page.locator('#summary-location')).toHaveText('Home');
    await expect(page.locator('#summary-cake')).toHaveText('Chocolate');
    await expect(page.locator('#summary-preferences li')).toHaveText(['Music and dancing', 'Photography']);
    await expect(page.locator('.confetti-piece')).toHaveCount(120);
  });

  test('TC10 "Other" location asks for details and uses them', async ({ page }) => {
    await fillValidForm(page);
    const otherBox = page.getByLabel('Where will the party be?');
    await expect(otherBox).toBeHidden();

    await page.getByRole('radio', { name: 'Other' }).check();
    await generateParty(page);
    await expect(page.locator('#other-location-error')).toContainText('where the party will be');

    await otherBox.fill("Grandma's garden");
    await generateParty(page);
    await expect(page.locator('#summary-location')).toHaveText("Grandma's garden");
  });

  test('TC11 typed HTML is shown as plain text, not run', async ({ page }) => {
    const attack = '<img src=x onerror=alert(1)>';
    await fillValidForm(page);
    await page.getByRole('radio', { name: 'Other' }).check();
    await page.getByLabel('Where will the party be?').fill(attack);
    await generateParty(page);

    await expect(page.locator('#summary-location')).toHaveText(attack);
    await expect(page.locator('#party-summary img')).toHaveCount(0);
  });
});

test.describe('Reset', () => {
  async function expectEmptyForm(page) {
    await expect(page.getByLabel("Birthday person's name")).toHaveValue('');
    await expect(page.getByLabel('Birthday date')).toHaveValue('');
    await expect(page.getByLabel('Preferred party theme')).toHaveValue('');
    await expect(page.getByLabel('Number of guests')).toHaveValue('');
    await expect(page.getByLabel('Available budget')).toHaveValue('');
    await expect(page.getByLabel('Favourite cake flavour')).toHaveValue('');
    await expect(page.locator('input:checked')).toHaveCount(0);
    await expect(page.locator('#party-summary')).toBeHidden();
  }

  for (const buttonName of ['Reset Form', 'Plan Another Party']) {
    test(`TC12 "${buttonName}" clears the form and summary`, async ({ page }) => {
      await fillValidForm(page);
      await generateParty(page);
      await expect(page.locator('#party-summary')).toBeVisible();

      await page.getByRole('button', { name: buttonName }).click();

      await expectEmptyForm(page);
    });
  }
});

test.describe('Keyboard', () => {
  test('TC13 form can be submitted with the Enter key', async ({ page }) => {
    await fillValidForm(page);
    await page.getByLabel("Birthday person's name").press('Enter');

    await expect(page.locator('#party-summary')).toBeFocused();
    await expect(page).toHaveURL('/'); // no reload and no "?name=..." in the address
  });
});
