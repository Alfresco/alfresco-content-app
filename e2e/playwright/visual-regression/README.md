# Visual Regression Tests

These tests use Playwright screenshot comparison (`toHaveScreenshot`) to catch unintended UI changes.
They run inside the pinned Playwright Docker image, so local and CI renders are identical.

## Prerequisites

- Docker
- A running ACS backend and app (`pnpm start`, default `http://localhost:4200`)
- A `.env` file with `BASE_URL`, `PLAYWRIGHT_E2E_HOST`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`

## Run

```bash
pnpm e2e:vr                     # run all tests
pnpm e2e:vr search.e2e.ts       # run a single spec
```

## Update baselines

```bash
pnpm e2e:vr:update                  # regenerate all baselines
pnpm e2e:vr:update actions.e2e.ts   # regenerate baselines for one spec
```

Always generate baselines through the script (Docker). Screenshots taken on a host machine will not match CI.

## Structure

| Path | Purpose |
| --- | --- |
| `src/tests/` | Specs (one test per Xray ID, e.g. `XAT-21081`) |
| `snapshots/` | Baseline images |
| `playwright.config.ts` | Uses `getVisualRegressionConfig` |

## Writing a test

- Use `expectVisualMatch(page, 'XAT-<id>-<name>.png')` from `@alfresco/aca-playwright-shared`.
- Use deterministic data: no timestamps or random names in the visible area. Otherwise, mask them.
- Wait for the UI to be stable (data loaded, menus open) before taking the screenshot.

## CI

- **Reusable workflow:** `.github/workflows/e2e-visual-regression-reusable.yml`
- **Daily:** runs in `cron-e2e-chrome.yml` (06:00 UTC, also via manual dispatch). It doesn't run on pull requests.
- **Diffs:** download the `visual-regression-results` artifact to see expected, actual and diff images.
