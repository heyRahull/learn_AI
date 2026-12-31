# My Dream Birthday Party 🎂

A one-page birthday party planner, tested automatically with Playwright.

**Built with:** HTML, CSS, JavaScript, Playwright
**Goal:** learn UI automation, then grow it into an AI UI Testing Agent.

![Welcome screen](docs/screenshots/1-welcome.png)

---

## 1. What the app does

**Fill the form → Generate → get a party plan.**

### Fill in the details
![Party form](docs/screenshots/2-form.png)

### Mistakes are caught
![Validation messages](docs/screenshots/3-validation.png)

### Get the party summary
![Party summary](docs/screenshots/4-summary.png)

### Works on mobile
<img src="docs/screenshots/5-mobile.png" alt="Mobile view" width="300" />

### Rules

| Field | Rule |
|-------|------|
| Name | 2+ characters, no numbers or symbols |
| Date | Today or later |
| Guests | Whole number, 1 to 500 |
| Budget | $1 to $1,000,000 |
| Theme, cake, location | Must choose ("Other" location needs details) |
| Preferences | At least one |

---

## 2. The three phases

### Phase 1: Build the app
- Welcome area, form, preferences, summary, confetti, reset.
- Responsive and keyboard friendly.

### Phase 2: Playwright and test cases
- Installed Playwright.
- **Codegen** records your clicks as starter code.
- Final tests were written with AI help, adding checks that recording alone misses.

| ID | Checks |
|----|--------|
| TC01-02 | Page loads, Start Planning works |
| TC03-04 | Typing and ticking work |
| TC05-08 | Errors, limits, errors clearing |
| TC09-11 | Summary, "Other" location, typed HTML stays plain text |
| TC12 | Both reset buttons |
| TC13 | Enter key submits |

### Phase 3: Run and collect evidence
- **23 tests × 2 screens** (desktop, mobile) = **46 runs, all passed**.
- Screenshot for every test. Trace (step replay) for failures.
- HTML report.

![Passing report](docs/screenshots/6-report-pass.png)

A deliberate failure, to show what one looks like:

![Failing report](docs/screenshots/7-report-fail.png)

---

## 3. Commands

Open the project folder in VS Code, then **Terminal → New Terminal**.
Run **one command at a time**.

**First time on a new machine** (needs Node.js and Python):
```powershell
npm install
npx playwright install chromium
```

| Task | Command |
|------|---------|
| Start the app | `python -m http.server 5500 --bind 127.0.0.1` |
| Open the app | http://127.0.0.1:5500 |
| Record with Codegen | `npx playwright codegen http://127.0.0.1:5500` |
| Run all tests | `npx playwright test` |
| Watch one test | `npx playwright test -g "TC09" --project=desktop --headed` |
| Step through one test | `npx playwright test -g "TC09" --project=desktop --debug` |
| Open UI mode | `npx playwright test --ui` |
| Open the report | `npx playwright show-report` |
| Stop a command | **Ctrl+C** |

**Failing test demo** (keeps the main report safe):
```powershell
$env:DEMO='1'; $env:PLAYWRIGHT_HTML_OUTPUT_DIR='demo-report'; $env:PLAYWRIGHT_HTML_OPEN='never'
npx playwright test demo-failure --project=desktop --reporter=html
Remove-Item Env:DEMO, Env:PLAYWRIGHT_HTML_OUTPUT_DIR, Env:PLAYWRIGHT_HTML_OPEN
npx playwright show-report demo-report
```

---

## 4. Demo script

### Before you start
- [ ] Run `npx playwright test` once. Expect **46 passed**.
- [ ] Close other report or UI windows.

### Step 1: Introduce
**Say:** "I built a party planner and automated its testing with Playwright, in three phases."

### Step 2: Show the app
**Do:** Terminal 1: start the app. Open it in the browser.
1. Click **Start Planning**.
2. Click **Generate** with an empty form.
3. Fill the form, choose a future date, click **Generate**.
4. Click **Plan Another Party**.

**Say:** "It checks input, builds a summary and resets."

### Step 3: Show Codegen
**Do:** Terminal 2: run Codegen. Type a name, pick a theme, tick a box. Close the windows.

**Say:** "Codegen turns my actions into code. It is a starting point; I still need checks."

### Step 4: Show the tests
**Do:** Open [tests/birthday-party.spec.js](tests/birthday-party.spec.js) and show TC09.

**Say:** "Each test does three things: open the page, act, and `expect` a result."

### Step 5: Run them live
**Do:** Run UI mode. Click **▶**. Click TC09 and move along the timeline.

**Say:** "I can see each step and what the page looked like."

### Step 6: Show the report
**Do:** Close UI mode, then open the report. Click any test to see its screenshot.

**Say:** "46 runs passed, on desktop and mobile sizes."

### Step 7: Show a failure
**Do:** Run the failing test demo. Point at **Expected** and **Received**, then **View Trace**.

**Say:** "It expected 'Picnic' but found 'Party'. Here the test is wrong, not the app."

### Step 8: Wrap up
**Say:** "Next, I want an AI agent that helps write tests and explain failures."

---

## 5. If something goes wrong

| Problem | Fix |
|---------|-----|
| No browser appears during tests | Normal. Add `--headed` or use `--ui` |
| Report does not open | Run the command once, on its own line |
| "Address already in use" | Press **Ctrl+C** in the terminal already running it |
| "Executable doesn't exist" | `npx playwright install chromium` |
| App page does not load | Start the app (section 3) |

## Project files

```
index.html             page structure
style.css              design
script.js              behaviour
playwright.config.js   test settings
tests/                 test cases
docs/screenshots/      images used in this guide
```
