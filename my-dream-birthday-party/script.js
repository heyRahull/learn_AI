/* =========================================================
   My Dream Birthday Party - Behaviour
   ========================================================= */

// ---------- 1. Find the page elements we need ----------
const form = document.getElementById('party-form');
const plannerSection = document.getElementById('planner');
const summarySection = document.getElementById('party-summary');
const formErrorSummary = document.getElementById('form-error-summary');

const startPlanningBtn = document.getElementById('start-planning-btn');
const resetBtn = document.getElementById('reset-btn');
const planAgainBtn = document.getElementById('plan-again-btn');

const nameInput = document.getElementById('birthday-name');
const dateInput = document.getElementById('birthday-date');
const themeSelect = document.getElementById('party-theme');
const guestsInput = document.getElementById('guest-count');
const budgetInput = document.getElementById('budget');
const cakeSelect = document.getElementById('cake-flavour');
const otherLocationWrapper = document.getElementById('other-location-wrapper');
const otherLocationInput = document.getElementById('other-location');
const locationRadios = document.querySelectorAll('input[name="location"]');
const preferenceCheckboxes = document.querySelectorAll('input[name="preferences"]');

// Becomes true after the first "Generate" click, so we only re-check fields live after that
let hasTriedToSubmit = false;
let confettiTimer = null;

// ---------- 2. Small helper functions ----------

// Today's date as "YYYY-MM-DD" (the same format a date input uses), in the user's local time
function getTodayAsString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Turn "YYYY-MM-DD" into a local Date (new Date("YYYY-MM-DD") would use UTC and can be a day off)
function parseDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function getSelectedLocation() {
  const checkedRadio = document.querySelector('input[name="location"]:checked');
  return checkedRadio ? checkedRadio.value : '';
}

function getSelectedPreferences() {
  return Array.from(preferenceCheckboxes)
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);
}

function formatMoney(amount) {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function isReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ---------- 3. Validation rules ----------
// Each function returns an error message, or an empty string ('') when the value is valid.

function validateName() {
  const name = nameInput.value.trim();
  if (name === '') return "Please enter the birthday person's name.";
  if (name.length < 2) return 'Name must be at least 2 characters long.';
  // \p{L} means "any letter in any language", so names like "Zoë" or "José" are allowed
  if (!/^[\p{L}\s'.-]+$/u.test(name)) {
    return "Name can only contain letters, spaces, hyphens and apostrophes.";
  }
  return '';
}

function validateDate() {
  const value = dateInput.value;
  if (value === '') return 'Please choose the birthday date.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Please enter a valid date.';
  // "YYYY-MM-DD" strings can be compared alphabetically to compare dates
  if (value < getTodayAsString()) {
    return 'The party date cannot be in the past. Please choose today or a future date.';
  }
  return '';
}

function validateTheme() {
  return themeSelect.value === '' ? 'Please choose a party theme.' : '';
}

function validateGuests() {
  // badInput is true when the browser couldn't understand what was typed (e.g. "abc")
  if (guestsInput.validity.badInput) return 'Please enter a valid number of guests.';
  if (guestsInput.value === '') return 'Please enter the number of guests.';
  const guests = Number(guestsInput.value);
  if (!Number.isInteger(guests)) return 'Number of guests must be a whole number.';
  if (guests < 1 || guests > 500) return 'Number of guests must be between 1 and 500.';
  return '';
}

function validateBudget() {
  if (budgetInput.validity.badInput) return 'Please enter a valid budget amount.';
  if (budgetInput.value === '') return 'Please enter your available budget.';
  const budget = Number(budgetInput.value);
  if (budget < 1) return 'Budget must be at least $1.';
  if (budget > 1000000) return 'Budget cannot be more than $1,000,000.';
  return '';
}

function validateCake() {
  return cakeSelect.value === '' ? 'Please choose a cake flavour.' : '';
}

function validateLocation() {
  return getSelectedLocation() === '' ? 'Please choose a party location.' : '';
}

function validateOtherLocation() {
  // Only required when "Other" is selected
  if (getSelectedLocation() !== 'Other') return '';
  return otherLocationInput.value.trim() === '' ? 'Please tell us where the party will be.' : '';
}

function validatePreferences() {
  return getSelectedPreferences().length === 0 ? 'Please choose at least one party preference.' : '';
}

// The list of rules, in the same order the fields appear on the page.
// "field" is what receives keyboard focus if that rule fails.
const validationRules = [
  { field: nameInput, errorId: 'birthday-name-error', validate: validateName },
  { field: dateInput, errorId: 'birthday-date-error', validate: validateDate },
  { field: themeSelect, errorId: 'party-theme-error', validate: validateTheme },
  { field: guestsInput, errorId: 'guest-count-error', validate: validateGuests },
  { field: budgetInput, errorId: 'budget-error', validate: validateBudget },
  { field: cakeSelect, errorId: 'cake-flavour-error', validate: validateCake },
  { field: locationRadios[0], errorId: 'location-error', validate: validateLocation },
  { field: otherLocationInput, errorId: 'other-location-error', validate: validateOtherLocation },
  { field: preferenceCheckboxes[0], errorId: 'preferences-error', validate: validatePreferences },
];

// Show (or clear, when message is '') the error for one rule
function showFieldError(rule, message) {
  const errorElement = document.getElementById(rule.errorId);
  const fieldContainer = rule.field.closest('.form-field');
  const hasError = message !== '';

  errorElement.textContent = message;
  fieldContainer.classList.toggle('has-error', hasError);

  // aria-invalid tells screen readers the field has a problem
  fieldContainer.querySelectorAll('input, select').forEach((element) => {
    if (hasError) {
      element.setAttribute('aria-invalid', 'true');
    } else {
      element.removeAttribute('aria-invalid');
    }
  });
}

// Check every rule. Returns the list of fields that failed.
function validateForm() {
  const invalidFields = [];
  validationRules.forEach((rule) => {
    const message = rule.validate();
    showFieldError(rule, message);
    if (message !== '') invalidFields.push(rule.field);
  });
  return invalidFields;
}

function updateErrorSummary(errorCount) {
  if (errorCount === 0) {
    formErrorSummary.hidden = true;
    formErrorSummary.textContent = '';
    return;
  }
  const fieldWord = errorCount === 1 ? 'field' : 'fields';
  formErrorSummary.textContent =
    `Oops! Please fix the ${errorCount} highlighted ${fieldWord} before we can plan your party.`;
  formErrorSummary.hidden = false;
}

// ---------- 4. Building the party summary ----------

function getCountdownText(dateString) {
  const partyDate = parseDate(dateString);
  const today = parseDate(getTodayAsString());
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  // Math.round smooths out daylight-saving hour changes
  const daysToGo = Math.round((partyDate - today) / millisecondsPerDay);

  if (daysToGo === 0) return 'The party is today!';
  if (daysToGo === 1) return 'Just 1 day to go!';
  return `${daysToGo} days to go!`;
}

function getLocationText() {
  const location = getSelectedLocation();
  return location === 'Other' ? otherLocationInput.value.trim() : location;
}

// Friendly wording for the intro sentence, e.g. "at home" or "outdoors"
function getLocationPhrase() {
  const phrases = {
    Home: 'at home',
    Restaurant: 'at a restaurant',
    Outdoor: 'outdoors',
  };
  const location = getSelectedLocation();
  return phrases[location] || `at ${otherLocationInput.value.trim()}`;
}

function showPartySummary() {
  const name = nameInput.value.trim();
  const theme = themeSelect.value;
  const guests = Number(guestsInput.value);
  const budget = Number(budgetInput.value);
  const formattedDate = parseDate(dateInput.value).toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const guestWord = guests === 1 ? 'guest' : 'guests';

  // textContent (not innerHTML) safely displays whatever the user typed as plain text
  document.getElementById('success-message').textContent = `Hooray! ${name}'s dream party is ready!`;
  document.getElementById('summary-intro').textContent =
    `Get ready for a ${theme} celebration ${getLocationPhrase()} on ${formattedDate}, ` +
    `with ${guests} ${guestWord} and a delicious ${cakeSelect.value} cake!`;

  document.getElementById('summary-name').textContent = name;
  document.getElementById('summary-date').textContent = formattedDate;
  document.getElementById('summary-countdown').textContent = getCountdownText(dateInput.value);
  document.getElementById('summary-theme').textContent = theme;
  document.getElementById('summary-guests').textContent = `${guests} ${guestWord}`;
  document.getElementById('summary-budget').textContent = formatMoney(budget);
  document.getElementById('summary-budget-per-guest').textContent = formatMoney(budget / guests);
  document.getElementById('summary-location').textContent = getLocationText();
  document.getElementById('summary-cake').textContent = cakeSelect.value;

  // Rebuild the list of chosen preferences
  const preferencesList = document.getElementById('summary-preferences');
  preferencesList.replaceChildren();
  getSelectedPreferences().forEach((preference) => {
    const listItem = document.createElement('li');
    listItem.textContent = preference;
    preferencesList.appendChild(listItem);
  });

  summarySection.hidden = false;
  summarySection.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  // Move focus so keyboard and screen reader users land on the result
  summarySection.focus({ preventScroll: true });
}

// ---------- 5. Confetti ----------
function launchConfetti() {
  if (isReducedMotion()) return;

  const container = document.getElementById('confetti-container');
  const colours = ['#f0438c', '#6e4df5', '#ffc93c', '#1fb5a8', '#ff8a3d', '#4cc9f0'];

  clearTimeout(confettiTimer);
  container.replaceChildren();

  for (let i = 0; i < 120; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.backgroundColor = colours[Math.floor(Math.random() * colours.length)];
    piece.style.animationDuration = `${2.5 + Math.random() * 2}s`;
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    piece.style.setProperty('--drift', `${Math.random() * 200 - 100}px`);
    container.appendChild(piece);
  }

  // Remove the pieces once they have finished falling
  confettiTimer = setTimeout(() => container.replaceChildren(), 5500);
}

// ---------- 6. Show/hide the "Other location" text box ----------
function toggleOtherLocation() {
  const isOther = getSelectedLocation() === 'Other';
  otherLocationWrapper.hidden = !isOther;
  if (!isOther) otherLocationInput.value = '';
}

// ---------- 7. Reset everything ----------
function resetPlanner() {
  form.reset();
  hasTriedToSubmit = false;
  validationRules.forEach((rule) => showFieldError(rule, ''));
  updateErrorSummary(0);
  toggleOtherLocation();
  summarySection.hidden = true;

  plannerSection.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  nameInput.focus({ preventScroll: true });
}

// ---------- 8. Event listeners (connect the buttons to the functions above) ----------

startPlanningBtn.addEventListener('click', () => {
  plannerSection.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  nameInput.focus({ preventScroll: true });
});

form.addEventListener('submit', (event) => {
  // Stop the browser's default behaviour of reloading the page
  event.preventDefault();
  hasTriedToSubmit = true;

  const invalidFields = validateForm();
  updateErrorSummary(invalidFields.length);

  if (invalidFields.length > 0) {
    summarySection.hidden = true;
    invalidFields[0].focus();
    return;
  }

  showPartySummary();
  launchConfetti();
});

// After the first submit attempt, re-check fields as the user fixes them
form.addEventListener('input', () => {
  if (!hasTriedToSubmit) return;
  const invalidFields = validateForm();
  updateErrorSummary(invalidFields.length);
});

locationRadios.forEach((radio) => radio.addEventListener('change', toggleOtherLocation));

resetBtn.addEventListener('click', resetPlanner);
planAgainBtn.addEventListener('click', resetPlanner);

// ---------- 9. Page setup ----------
// Stop the date picker from offering past dates
dateInput.min = getTodayAsString();
