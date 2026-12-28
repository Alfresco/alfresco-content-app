---
applyTo: "e2e/playwright/**/*.e2e.ts"
---

# Playwright Spec Rules (ACA)

Rules for writing `*.e2e.ts` specs under `e2e/playwright/<suite>/src/tests/`.
Section numbers (§N) refer to `playwright-e2e.instructions.md`.

Legend:
- **ESLint: `<rule>` (error|warn)**: enforced by `.eslintrc.e2e.json` (`plugin:playwright/playwright-test`).
- **🎯 Target state — not yet available**: the rule is the goal, but ACA does not support it yet. See [Framework gaps](#framework-gaps).

---

## Quick checklist

A spec MUST:
- Start with the license header (`license-header-aca.txt`).
- Import `test` and fixtures/utilities from `@alfresco/aca-playwright-shared`.
- Create test data via the API in `beforeAll`/`beforeEach`, never through the UI.
- Log in via `Utils.tryLoginUser` in `beforeEach`.
- Clean up via `Utils.deleteNodesSitesEmptyTrashcan` in `afterAll`.
- Name each test `[XAT-XXXXX] <descriptive imperative title>`.
- Use page-object fixtures (`personalFiles`, `myLibrariesPage`, …) for all UI interaction.

A spec MUST NOT:

| ❌ Never | ✅ Instead | Ref |
|---|---|---|
| `page.locator(...)`, CSS / `data-automation-id` strings in specs | Page-object members | §3 · ESLint: `no-raw-locators` (warn) |
| `page.waitForTimeout(n)` | Auto-waiting assertions, `waitFor({ state: 'visible' })`, `spinnerWaitForReload()` | §6 |
| `test.use({ launchOptions: { slowMo } })` | Proper waits | §6 |
| `page.reload()` (unless verifying persistence across reload) | Auto-waiting assertions | §6 |
| Literal timeouts (`5000`, `40_000`) | `timeouts.*` constants | §7 |
| `await` on sync matchers (`toBe`, `toEqual`, `toHaveLength`) | Plain `expect(x).toBe(y)` | §11 · ESLint: `no-useless-await` (warn) |
| Missing `await` on locator matchers | `await expect(locator).toBeVisible()` | §11 · ESLint: `missing-playwright-await` (error) |
| `test.skip` / `test.only` / deleting tests | Entry in `exclude.tests.json` | ESLint: `no-skipped-test`, `no-focused-test` (error) |
| `page.pause()` | — | ESLint: `no-page-pause` (error) |
| Comments (other than license header) | Self-describing names | §8 |
| Swallowing setup errors (`catch { console.error }`) | Let it throw | §14 |
| Generic names (`user-${Utils.random()}`) | Include the test ID (`xat-5142-folder-${Utils.random()}`) | §12 |
| Loops / conditional logic in tests | One test per scenario | §4 |
| Angular Material selectors | Page-object members | §16 · ESLint: `@alfresco/eslint-angular/no-angular-material-selectors` (error) |

---

## §10 Imports

```ts
import { expect } from '@playwright/test';
import { ApiClientFactory, NodesApi, TrashcanApi, Utils, test, timeouts } from '@alfresco/aca-playwright-shared';
```

- `test` MUST come from `@alfresco/aca-playwright-shared` (it carries the page/API fixtures).
- `expect` is currently imported from `@playwright/test`. 🎯 Target state — not yet available: import `expect` from the shared library too.

## §12 Naming

- Title: `[XAT-XXXXX] <imperative description>`, e.g. `'[XAT-4398] Breadcrumb updates correctly when folder is renamed'`.
- Test data names include the test ID:

```ts
const folderName = `xat-4398-folder-${Utils.random()}`;
```

❌ `e2e/playwright/special-permissions-folders-repository/src/tests/folders-actions.e2e.ts:39`, `` `user-${Utils.random()}` ``.

## §14 Data setup & cleanup

- Create data only via the API: `ApiClientFactory`, `setUpAcaBackend('admin')`, `createUser({ username })`, `NodesApi.initialize`.
- Use `Utils.random()` for unique names.
- Clean up with `Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed : ')`.
- Do not catch and swallow setup failures.

❌ `e2e/playwright/create-actions/src/tests/create-file-from-template.e2e.ts:135-137`: the `beforeEach` catch only calls `console.error`, so the test runs on broken state.

## §15 Structure

- Use one `test.describe` per distinct setup. Each describe owns its `beforeAll` data.
- Keep code simple. No helpers or abstractions inside spec files (§5).

```ts
/*!
 * <license header>
 */

import { expect } from '@playwright/test';
import { ApiClientFactory, NodesApi, TrashcanApi, Utils, test } from '@alfresco/aca-playwright-shared';

test.describe('Breadcrumb', () => {
  const username = `user-xat-4398-${Utils.random()}`;
  const folderName = `xat-4398-folder-${Utils.random()}`;
  const folderRenamed = `xat-4398-renamed-${Utils.random()}`;
  let folderId: string;
  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  test.beforeAll(async () => {
    const apiClientFactory = new ApiClientFactory();
    await apiClientFactory.setUpAcaBackend('admin');
    await apiClientFactory.createUser({ username });
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    folderId = (await nodesApi.createFolder(folderName)).entry.id;
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed : ');
  });

  test('[XAT-4398] Breadcrumb updates correctly when folder is renamed', async ({ personalFiles }) => {
    await nodesApi.renameNode(folderId, folderRenamed);
    await personalFiles.navigate({ remoteUrl: `#/personal-files/${folderId}` });
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(personalFiles.breadcrumb.currentItem).toHaveText(folderRenamed);
  });
});
```

Reference spec: `e2e/playwright/favorite-actions/src/tests/mark-favorite.e2e.ts` (apart from its generic data names).

## §3 Locators

Locator priority for page objects: `getByRole()` → `getByLabel()` → `getByPlaceholder()` → `getByText()` → automation IDs.
Specs never build locators themselves.

❌ `e2e/playwright/a11y-personal-files/src/tests/personal-files-core-a11y.e2e.ts:95,105`: raw `page.locator(...)` in a spec.

## §6 Waits & reloads

- No `page.waitForTimeout()`.
  ❌ `e2e/playwright/share-action/src/tests/share/share-file.e2e.ts:126,196`, `e2e/playwright/pagination/src/tests/multiple-pages-files.e2e.ts`.
- No `slowMo`.
  ❌ `e2e/playwright/search/src/tests/search-highlighting.e2e.ts:28`, `search-filters-date.e2e.ts:28`.
- `page.reload()` is allowed only when the test verifies persistence across a reload.
  ❌ `e2e/playwright/library-actions/src/tests/my-libraries-actions.e2e.ts:191` (reload inside `toPass` to work around stale state).
  ❌ `e2e/playwright/navigation/src/tests/breadcrumb.e2e.ts:172`.

```ts
await personalFiles.dataTable.spinnerWaitForReload();
await expect(personalFiles.dataTable.getRowByName(folderName)).toBeVisible();
```

## §7 Timeouts

- Usually no explicit timeout is needed (`expect` defaults to `timeouts.medium` via `getGlobalConfig`).
- When needed, use `timeouts` from `@alfresco/aca-playwright-shared`:

```ts
test.setTimeout(timeouts.extendedTest);
await expect(personalFiles.dataTable.getRowByName(fileName)).toBeVisible({ timeout: timeouts.large });
```

| Constant | ms |
|---|---|
| `tiny` / `short` / `normal` | 500 / 1000 / 2000 |
| `medium` / `big` / `large` | 5000 / 7500 / 10000 |
| `extraLarge` / `fortySeconds` / `sixtySeconds` | 20000 / 40000 / 60000 |
| `globalTest` / `extendedTest` / `extendedLongTest` | 85000 / 150000 / 200000 |

If no constant fits, add one to `projects/aca-playwright-shared/src/utils/timeouts.ts`.

❌ Raw values:
- `e2e/playwright/folder-information-actions/src/tests/folder-information.e2e.ts:142` (`timeout: 5_000`)
- `e2e/playwright/edit-actions/src/tests/edit-offline.e2e.ts:72` (`{ timeout: 5000 }`)
- `e2e/playwright/library-actions/src/tests/my-libraries-actions.e2e.ts:197` (`40_000`)
- `e2e/playwright/library-actions/src/tests/search-page-lib-actions.e2e.ts:220` (`50_000`)

## §8 Comments

Only the license header. Names must explain intent.

❌ `e2e/playwright/a11y-personal-files/src/tests/personal-files-core-a11y.e2e.ts:80-82`.

## §9 Steps

🎯 Target state — not yet available: group multi-action tests with `test.step('...')`. It is currently used in 0 ACA specs, so it is optional.

## §11 Assertions

- Locator matchers are async, so always `await` them: `await expect(locator).toBeVisible()`.
- Sync matchers take no `await`: `expect(fileIds).toHaveLength(51)` (✅ `e2e/playwright/pagination/src/tests/multiple-pages-files.e2e.ts:129`).
- Prefer web-first assertions over `expect(await x.isVisible()).toBe(true)`.
- `expect.soft` is allowed for independent checks within one test.

## §13 Feature flags

🎯 Target state — not yet available. ACA has no feature-flag test utilities.

## Suite config & exclusions

Each suite's `playwright.config.ts` stays thin:

```ts
import { PlaywrightTestConfig } from '@playwright/test';
import { getGlobalConfig, getExcludedTestsRegExpArray, createSuiteProjects } from '@alfresco/aca-playwright-shared';
import EXCLUDED_JSON from './exclude.tests.json';

const config: PlaywrightTestConfig = {
  ...getGlobalConfig,
  grepInvert: getExcludedTestsRegExpArray(EXCLUDED_JSON, 'Share Action'),
  projects: createSuiteProjects('Share Action', './src/tests')
};

export default config;
```

To disable a failing test, add it to the suite's `exclude.tests.json` with a tracking ticket. Never delete it or `.skip()` it:

```json
{ "all": { "XAT-4370": "https://hyland.atlassian.net/browse/ACS-5479" } }
```

---

## Framework gaps

1. `expect` is not re-exported from `@alfresco/aca-playwright-shared`; specs import it from `@playwright/test`.
2. No feature-flag utilities (no `TestFlags`, no skip-by-flag helper).
3. `test.step` is not adopted in any spec.
4. No generic `waitForRootElement()` on `BasePage`; `waitForPageLoad()` exists only on `PersonalFilesPage` and `FavoritesPage`.
5. ESLint `no-wait-for-timeout` and `prefer-web-first-assertions` are `off`; `no-raw-locators` is only `warn`.
6. `visual-regression` and `a11y-personal-files` suites do not extend `.eslintrc.e2e.json`.
7. `getGlobalConfig` uses a raw `actionTimeout: 40 * 1000` instead of `timeouts.fortySeconds`.
8. No API-mocking base (`BaseMock` equivalent).
9. No lint rule enforcing literal-timeout bans, comment bans or naming conventions.
