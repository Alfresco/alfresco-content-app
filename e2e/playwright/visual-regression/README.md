# Visual Regression Tests

These tests use Playwright screenshot comparison (`toHaveScreenshot`) to catch unintended UI changes.
The test runner runs on your machine, but the browser runs inside the pinned Playwright Docker image
(`playwright run-server`), so screenshots are identical locally and on CI.

## How it works

1. `scripts/ci/run-visual-regression.sh` starts the browser container on `127.0.0.1:3000`.
2. `playwright test` runs on the host and connects to it (`connectOptions.wsEndpoint`).
3. `exposeNetwork: '<loopback>'` lets the browser in Docker reach the app on the host's `localhost`.
4. Browser flags (font hinting, LCD text) are set in `launchOptions`, which Playwright forwards to the browser server.

## Prerequisites

- Docker (only for the browser container; started and removed by the script)
- A running ACS backend and app (`pnpm start`, default `http://localhost:4200`)
- A `.env` file with `BASE_URL`, `PLAYWRIGHT_E2E_HOST`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`
- Dependencies installed on the host (`pnpm install`) and the shared library built (`pnpm ci:build aca-playwright-shared`)

## Run

```bash
pnpm e2e:vr                     # run all tests
pnpm e2e:vr search.e2e.ts       # run a single spec
nx e2e visual-regression-e2e    # same, via Nx / Nx Console
```

Nx configurations (also available in Nx Console): `update-snapshots`, `ui`, `debug`.
For example, `nx e2e visual-regression-e2e -c update-snapshots`. The browser always runs headless in Docker,
so there is no `headed` mode; use `ui` or `debug` to watch and step through a test.

Optional environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VR_SERVER_PORT` | `3000` | Port for the browser container (the script sets `VR_WS_ENDPOINT` from it) |
| `VR_WS_ENDPOINT` | `ws://127.0.0.1:3000/` | Browser server endpoint; only used when running `playwright test` directly against a browser server you started yourself |

## Update baselines

```bash
pnpm e2e:vr:update                  # regenerate all baselines
pnpm e2e:vr:update actions.e2e.ts   # regenerate baselines for one spec
```

Always generate baselines through the script. Screenshots from a browser running directly on the host will not match CI.

After a failed local run, the standard Playwright HTML reporter opens the report, the same as in other suites.

## Structure

| Path | Purpose |
| --- | --- |
| `src/tests/` | Specs (one test per Xray ID, e.g. `XAT-21081`) |
| `snapshots/` | Baseline images |
| `playwright.config.ts` | Uses `getVisualRegressionConfig` |

## Writing a test

- Use `expectVisualMatch(locator, 'XAT-<id>-<name>.png')` from `@alfresco/aca-playwright-shared`. It takes a `Locator`, so capture
  only the component under test, for example `expectVisualMatch(personalFiles.sidenav.getRoot(), 'XAT-21084-sidebar.png')`.
- Each spec runs in one worker (`fullyParallel: false`), so `beforeAll` data is created once per spec.
- Use deterministic data: no timestamps or random names in the visible area. Otherwise, mask them.
- Wait for the UI to be stable (data loaded, menus open) before taking the screenshot.

## CI

- **Reusable workflow:** `.github/workflows/e2e-visual-regression-reusable.yml`
- **Daily:** runs in its own workflow, `cron-e2e-visual-regression.yml` (06:00 UTC, also via manual dispatch). It doesn't run on pull requests, and it is not part of the E2E dashboard, so VR failures don't affect the daily chrome run.
- **Diffs:** download the `visual-regression-results` artifact to see expected, actual and diff images.
- **Report Portal:** failures are reported in a separate launch, `ACA - <workflow> - visual-regression`, with `Browser: chromium`.
