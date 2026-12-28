---
applyTo: "{e2e/playwright/**,projects/aca-playwright-shared/src/**}"
---

# Playwright E2E & Library Authoring Guidelines (ACA)

> Applies to:
> - Every spec (`e2e/playwright/<suite>/src/tests/**/*.e2e.ts`)
> - The shared framework `projects/aca-playwright-shared/src/**` (`@alfresco/aca-playwright-shared`)
> - Suite-level helpers under `e2e/playwright/<suite>/src/helpers/`
>
> Companion files: `playwright-spec.instructions.md` (spec checklist), `playwright-pom.instructions.md` (page objects).
>
> Legend: **ESLint: `<rule>` (error|warn)** = enforced by `.eslintrc.e2e.json`. **🎯 Target state — not yet available** = desired rule without framework support yet (see [Framework gaps](#framework-gaps)).

---

## ⛔ Critical rules

- **§3** No locators in specs. ESLint: `playwright/no-raw-locators` (warn).
- **§5** Helpers are pure utilities. No locators, interactions or assertions.
- **§6** No hard waits or `slowMo`. Use `page.reload()` only to verify persistence.
- **§7** No magic numbers. Use `timeouts.*` constants and named variables for numeric test data.
- **§8** No comments in specs (license header only).
- **§10** Import `test` from `@alfresco/aca-playwright-shared`.
- **§12** Title every test `[XAT-XXXXX] <imperative description>`.
- **§18** Create and remove test data via the API only.

---

## 1. Component-driven Page Object pattern

### Class hierarchy (`projects/aca-playwright-shared/src/page-objects/`)

```
PlaywrightBase (abstract)            playwright-base.ts
├── page: Page
├── logger: LoggerLike
├── spinnerWaitForReload()
│
├─► BasePage (abstract)              pages/base.page.ts
│     ├── snackBar: SnackBarComponent   ← auto-created
│     ├── navigate(options?: Partial<NavigateOptions>)
│     └── reload(options?)
│
└─► BaseComponent (abstract)         components/base.component.ts
      ├── getRoot(): Locator
      └── getChild(cssLocator, { hasText?, has? }?)
```

```ts
export interface NavigateOptions {
  query?: string;
  waitForRequest?: boolean;
  waitUntil?: 'networkidle' | 'commit' | 'load' | 'domcontentloaded';
  remoteUrl?: string;
}
```

| Create a **Page** when… | Create a **Component** when… |
|---|---|
| The UI is a distinct route (`personal-files`, `libraries`, `trashcan`) | The UI is a reusable widget (data table, dialog, toolbar) |
| e.g. `PersonalFilesPage`, `MyLibrariesPage` | e.g. `DataTableComponent`, `AdfFolderDialogComponent`, `Breadcrumb` |

### `rootElement`

Scope every component to a semantic root: the component tag or a unique class.

```ts
export class AdfFolderDialogComponent extends BaseComponent {
  private static readonly rootElement = 'adf-folder-dialog';

  public createButton = this.getChild('[id="adf-folder-create-button"]');

  constructor(page: Page) {
    super(page, AdfFolderDialogComponent.rootElement);
  }
}
```

### Composing pages

```ts
export class PersonalFilesPage extends BasePage {
  private static readonly pageUrl = 'personal-files';

  public acaHeader = new AcaHeader(this.page);
  public dataTable = new DataTableComponent(this.page);
  public breadcrumb = new Breadcrumb(this.page);

  constructor(page: Page) {
    super(page, PersonalFilesPage.pageUrl);
  }
}
```

`BasePage` already creates `snackBar`. Do not redeclare it.
❌ `projects/aca-playwright-shared/src/page-objects/pages/personal-files.page.ts` redeclares `public snackBar = new SnackBarComponent(this.page)`.

---

## 2. Library scope

| Reused by | Location |
|---|---|
| One suite only | `e2e/playwright/<suite>/src/` |
| Several suites | `projects/aca-playwright-shared/src/` (`page-objects/`, `api/`, `utils/`) |

- Export new symbols from the nearest `index.ts`.
- Import via `@alfresco/aca-playwright-shared`. Never use deep relative paths across suites.

## 3. No locators in specs

`page.locator(...)`, CSS and `data-automation-id` strings belong in page objects only.
ESLint: `playwright/no-raw-locators` (warn).

Locator priority (page objects): `getByRole()` → `getByLabel()` → `getByPlaceholder()` → `getByText()` → automation IDs / CSS.

```ts
await expect(personalFiles.dataTable.getRowByName(folderName)).toBeVisible();
```

❌ `e2e/playwright/a11y-personal-files/src/tests/personal-files-core-a11y.e2e.ts:95,105` uses a raw `page.locator(...)` in a spec.

## 4. No logic or loops in tests

One scenario per test. No `if`/`for` to branch assertions. Split into separate tests instead.
ESLint `playwright/no-conditional-in-test` is `off` (🎯 target state).

## 5. Helpers are pure utilities

Helpers may build data, names or values. They must not take `page`, locate elements, click or assert.
Interaction belongs in a `BaseComponent`/`BasePage` subclass.

## 6. No hard waits, no reload

| ❌ | ✅ |
|---|---|
| `page.waitForTimeout(n)` | `await expect(locator).toBeVisible()` |
| `Utils.delayInSeconds(n)` | `locator.waitFor({ state: 'visible' })` |
| `test.use({ launchOptions: { slowMo } })` | `spinnerWaitForReload()` |
| `page.reload()` to work around stale UI | `reload()` only when asserting persistence |

ESLint `playwright/no-wait-for-timeout` is `off` (🎯 target state).

❌ Real occurrences:
- `e2e/playwright/share-action/src/tests/share/share-file.e2e.ts:126,196`: `waitForTimeout`
- `e2e/playwright/search/src/tests/search-highlighting.e2e.ts:28`, `search-filters-date.e2e.ts:28`: `slowMo: 500`
- `e2e/playwright/library-actions/src/tests/my-libraries-actions.e2e.ts:191`: `page.reload()` inside `toPass`
- `e2e/playwright/navigation/src/tests/breadcrumb.e2e.ts:172`: `page.reload()`

## 7. Timeouts & magic numbers

Most waits need no timeout. `expect` defaults to `timeouts.medium` (set by `getGlobalConfig`).

```ts
import { timeouts } from '@alfresco/aca-playwright-shared';

test.setTimeout(timeouts.extendedTest);
await expect(personalFiles.dataTable.getRowByName(fileName)).toBeVisible({ timeout: timeouts.large });
```

| Constant | ms | Typical use |
|---|---|---|
| `typingDelay` | 50 | `pressSequentially` delay |
| `tiny` | 500 | — |
| `short` | 1000 | — |
| `normal` | 2000 | spinner detach |
| `medium` | 5000 | default `expect` timeout |
| `big` | 7500 | — |
| `large` | 10000 | slow UI element |
| `extraLarge` | 20000 | — |
| `fortySeconds` | 40000 | — |
| `sixtySeconds` | 60000 | — |
| `globalTest` | 85000 | default test timeout |
| `extendedTest` | 150000 | long test |
| `extendedLongTest` | 200000 | very long test |
| `webServer` | 240000 | web server start |
| `globalSpec` | 900000 | global timeout |

If none fits, add a constant to `projects/aca-playwright-shared/src/utils/timeouts.ts`.

Numeric test data must be named:

```ts
const filesCount = 51;
expect(fileIds).toHaveLength(filesCount);
```

❌ Raw timeouts:
- `e2e/playwright/folder-information-actions/src/tests/folder-information.e2e.ts:142` (`timeout: 5_000`)
- `e2e/playwright/edit-actions/src/tests/edit-offline.e2e.ts:72` (`5000`)
- `my-libraries-actions.e2e.ts:197` (`40_000`)
- `search-page-lib-actions.e2e.ts:220` (`50_000`)
- `pages/base.page.ts` `navigate()` (`timeout: 60000`)

## 8. No comments

- Specs: license header only.
- Page objects: rely on names. Keep JSDoc only for public shared-library methods whose parameters are non-obvious (as in `BasePage.navigate`).

❌ `e2e/playwright/a11y-personal-files/src/tests/personal-files-core-a11y.e2e.ts:80-82`.

## 9. `test.step`

🎯 Target state — not yet available. No ACA spec uses `test.step` today. It is optional for long multi-action tests and must not be nested (ESLint: `playwright/no-nested-step` (warn)).

## 10. Imports

```ts
import { expect } from '@playwright/test';
import { ApiClientFactory, NodesApi, TrashcanApi, Utils, test, timeouts } from '@alfresco/aca-playwright-shared';
```

- `test` must come from the shared library: it carries the page, API and flow fixtures (§17).
- `expect` comes from `@playwright/test`. 🎯 Target state: re-export `expect` from the shared library.

## 11. Assertions

- Prefer web-first assertions: `await expect(locator).toBeVisible()` / `toHaveText()` / `toHaveCount()`.
- Always `await` locator matchers. ESLint: `playwright/missing-playwright-await` (error).
- Never `await` sync matchers (`toBe`, `toEqual`, `toHaveLength`, `toContain`). ESLint: `playwright/no-useless-await` (warn).
- `expect.soft` is allowed for independent checks.
- No `expect` in page objects or helpers. Assertions live in specs.
  ESLint: `playwright/no-standalone-expect` (error) covers hooks and top-level code.
- `expect(...).toPass({ intervals, timeout })` is allowed for eventual-consistency API checks. Use `timeouts.*` constants for its values.

## 12. Naming

- Title: `[XAT-XXXXX] <imperative description>`.
- Data names include the test ID: `` `xat-4398-folder-${Utils.random()}` ``.
- Use `Utils.random()` for uniqueness.

❌ Generic names:
- `e2e/playwright/special-permissions-folders-repository/src/tests/folders-actions.e2e.ts:39` (`` `user-${Utils.random()}` ``)
- `e2e/playwright/favorite-actions/src/tests/mark-favorite.e2e.ts` (`` `parent-fev-…` ``)

## 13. Feature flags

🎯 Target state — not yet available. ACA has no feature-flag test helpers or tags. Gate unfinished features by adding the test to `exclude.tests.json` (§24).

## 14. Hooks

- `beforeAll`: API setup (`ApiClientFactory.setUpAcaBackend('admin')`, `createUser`, `*Api.initialize`).
- `beforeEach`: `Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed')`.
- `afterAll`: `Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed : ', sitesApi, siteIds)`.
- Never swallow setup errors. Let them throw.
- No duplicate hooks per describe. ESLint: `playwright/no-duplicate-hooks` (error).

❌ `e2e/playwright/create-actions/src/tests/create-file-from-template.e2e.ts:135-137` catches the error and only calls `console.error`.

## 15. Spec structure

```ts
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

Use one `test.describe` per distinct setup.

## 16. No Angular Material selectors

Do not target `mat-*` / `.mat-mdc-*` internals in new code. Prefer roles, labels and ADF/ACA tags.
ESLint: `@alfresco/eslint-angular/no-angular-material-selectors` (error).

## 17. Fixture chain

```
@playwright/test  base
  └─ projects/aca-playwright-shared/src/fixtures/page-initialization.ts
       test = base.extend<Pages & Api & Flows>
```

| Group | Fixtures |
|---|---|
| Pages | `personalFiles`, `nodesPage`, `myLibrariesPage`, `recentFilesPage`, `sharedPage`, `searchPage`, `favoritePage`, `favoritesLibrariesPage`, `favoriteLibrariesPage`, `trashPage`, `loginPage`, `repositoryPage`, `savedSearchesPage` |
| API (pre-initialised) | `uploadApiAction` (hruser), `shareAction` (hruser), `favoritesPageAction` (hruser), `nodesApiAction` (admin), `sitesApiAction` (hruser) |
| Flows | `versionManager` (`VersionManagerFlow`) |

- Add new shared fixtures to `page-initialization.ts`. Do not re-create them in suites.
- If a suite needs extra fixtures, extend the shared `test`, never `@playwright/test` directly.

## 18. API layer

Wrappers live in `projects/aca-playwright-shared/src/api/`. Each exposes `static initialize(userName, password?)`.

| Class | Key methods |
|---|---|
| `ApiClientFactory` | `setUpAcaBackend`, `createUser`, `login`, `changePassword`, `waitForUser` |
| `NodesApi` | `createFolder`, `renameNode`, … |
| `UploadApi` | `uploadFile`, `uploadFileContent`, `uploadNewVersionFile` |
| `SitesApi` | `createSite`, `addSiteMember`, `deleteSites`, `getDocLibId` |
| `TrashcanApi` | `emptyTrashcan`, `waitForDeletedNode` |
| Others | `FavoritesApi`, `SharedLinksApi`, `SearchApi`, `QueriesApi`, `RulesApi`, `CategoriesApi`, `TagsApi` |

Never prepare data through the UI unless the UI flow is the subject of the test.

## 19. Existing components (reuse before creating)

| Area | Components |
|---|---|
| Layout | `AcaHeader`, `PageLayoutHeaderComponent`, `SidenavComponent`, `Breadcrumb`, `PaginationComponent`, `ErrorComponent` |
| Data | `DataTableComponent`, `MatMenuComponent`, `ActionsDropdownComponent` |
| Dialogs | `AdfConfirmDialogComponent`, `AdfFolderDialogComponent`, `AdfLibraryDialogComponent`, `ContentNodeSelectorDialog`, `CreateFromTemplateDialogComponent`, `AdfDeleteTrashComponent`, `EditDialog`, `FolderInformationDialogComponent`, `LinkRulesDialog`, `ManageVersionsDialog`, `PasswordOverlayDialogComponent`, `SaveSearchDialogComponent`, `ShareDialogComponent`, `UploadDialog`, `UploadNewVersionDialog`, `ViewerOverlayDialogComponent` |
| Viewer / details | `ViewerComponent`, `ViewerToolbarComponent`, `InfoDrawerComponent`, `DetailsPageComponent`, `EditModeComponent`, `VersionListComponent` |
| Rules | `ManageRules`, `ManageRulesDialogComponent`, `RulesToolbarComponent`, `ConditionComponent` |
| Search | `SearchInputComponent`, `SearchFilters`, `SearchInDialogComponent`, `SearchMenuCard`, `SearchSortingPicker` |
| Misc | `SnackBarComponent`, `DateTimePicker` |

## 20. Utilities (`projects/aca-playwright-shared/src/utils/`)

| Symbol | Purpose |
|---|---|
| `Utils.random(length = 5)` | Unique suffix |
| `Utils.tryLoginUser(loginPage, user, pass, msg)` | Login in `beforeEach` |
| `Utils.deleteNodesSitesEmptyTrashcan(...)` | Cleanup |
| `Utils.retryCall(fn, retry, delay)` | Retry API call |
| `Utils.waitForApiResponse(...)` | Wait for a response |
| `timeouts` | Timeout constants (§7) |
| `getUserState(user)` | Path to stored auth state (`hruser`, `admin`) |
| `paths` | Output/user-state folders |
| `APP_ROUTES`, `SIDEBAR_LABELS`, `SITE_ROLES`, `SITE_VISIBILITY` | App constants |
| `errorStrings`, `library-errors` | Expected error texts |
| `getExcludedTestsRegExpArray` | Test exclusion (§24) |
| `a11y-validators`, `visual-regression` | A11y / VR helpers |

Avoid in new code: `Utils.delayInSeconds` (hard wait), `Utils.reloadPageIfRowNotVisible`, and `Utils.reloadPageIfDatatableEmpty` (reload workarounds, §6).

## 21. Mocking

🎯 Target state — not yet available. ACA has no mock base class and no spec uses `page.route`. If mocking is needed, add a reusable class to `projects/aca-playwright-shared/src/` rather than inline `page.route` in specs.

## 22. Global setup & auth

`base-config/global.setup.ts`:
1. Recreates output folders.
2. Waits for a stable environment.
3. Logs in each user listed in `use.users` and stores state at `paths.userStates/<user>UserState.json`.

Reuse the state with `test.use({ storageState: getUserState('hruser') })`.
Example: `e2e/playwright/viewer/src/tests/viewer-protected.e2e.ts:28`.

## 23. `CustomConfig`

```ts
export interface CustomConfig {
  users: Array<keyof typeof users>;
}
```

`users` is defined in `base-config/global-variables.ts` and populated from `.env`.

## 24. Suite config & exclusions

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

`getGlobalConfig` provides:
- `timeout: timeouts.globalTest`
- `expect.timeout: timeouts.medium`
- `fullyParallel`
- `retries` (2 on CI)
- `testMatch: ['**/*.e2e.ts']`
- `globalSetup`

To exclude a failing test, add it to `exclude.tests.json` with its ticket. Never `.skip`, `.only` or delete it.
ESLint: `playwright/no-skipped-test` and `playwright/no-focused-test` (error).

```json
{ "all": { "XAT-4370": "https://hyland.atlassian.net/browse/ACS-5479" } }
```

Each suite's `.eslintrc.json` must extend `../../../.eslintrc.e2e.json` (see `e2e/playwright/share-action/.eslintrc.json`).

## 25. Good practices

- Tests are independent and parallel-safe (`fullyParallel: true`), with unique data per test.
- Use separate `describe` blocks for separate setups.
- Keep code simple. No premature abstraction.
- Prefer API verification for back-end state and UI assertions for UI state.
- `page.pause()` is never committed. ESLint: `playwright/no-page-pause` (error).
- No `force: true` clicks. ESLint: `playwright/no-force-option` (warn).
- No `networkidle` in new code. ESLint: `playwright/no-networkidle` (warn).

## 26. Authoring page objects

See `playwright-pom.instructions.md`. Summary:
- Extend `BaseComponent` / `BasePage`.
- Use `getChild` for scoped locators.
- Declare `public` fields, with arrow functions for parameterised locators.
- No assertions.

## 27. Anti-pattern catalogue

| # | Anti-pattern | Sev. | Fix | Ref |
|---|---|---|---|---|
| 1 | `page.locator` in spec | 🔴 | Page-object member | §3 |
| 2 | `waitForTimeout` / `delayInSeconds` | 🔴 | Web-first assertion | §6 |
| 3 | `slowMo` in spec | 🔴 | Proper waits | §6 |
| 4 | `page.reload()` as a workaround | 🔴 | Assertion / API wait | §6 |
| 5 | Raw timeout numbers | 🔴 | `timeouts.*` | §7 |
| 6 | Swallowed setup error | 🔴 | Let it throw | §14 |
| 7 | UI-based data setup | 🟡 | API wrappers | §18 |
| 8 | `test` from `@playwright/test` in spec | 🔴 | Shared `test` | §10 |
| 9 | `.skip` / `.only` / deleted test | 🔴 | `exclude.tests.json` | §24 |
| 10 | `await` on sync matcher | 🟡 | Remove `await` | §11 |
| 11 | Comments in spec | 🟡 | Better names | §8 |
| 12 | Generic data names | 🟡 | Include test ID | §12 |
| 13 | `expect` in page object/helper | 🔴 | Move to spec | §11 |
| 14 | Redeclared `snackBar` in page | 🟢 | Use inherited | §1 |
| 15 | Angular Material selectors | 🔴 | Role/label/ADF tag | §16 |
| 16 | Deep relative cross-suite imports | 🟡 | Package import | §2 |

---

## Framework gaps

1. `expect` is not re-exported from `@alfresco/aca-playwright-shared`.
2. No feature-flag helpers or test tags (§13).
3. `test.step` is not adopted (§9).
4. No `waitForRootElement()`, `getElementByAutomationId()`, `setCheckboxState()` or `closeOverlays()` on `BaseComponent`. `waitForPageLoad()` exists only on `PersonalFilesPage` and `FavoritesPage`.
5. ESLint has `no-wait-for-timeout`, `prefer-web-first-assertions` and `no-conditional-in-test` `off`, and `no-raw-locators` at `warn`.
6. The `visual-regression` and `a11y-personal-files` suites do not extend `.eslintrc.e2e.json`.
7. Raw timeouts in the framework: `getGlobalConfig` `actionTimeout: 40 * 1000`, `BasePage.navigate` `timeout: 60000`, and `slowMo: 300` in browser launch options.
8. No mocking base class (§21).
9. No lint rules for literal timeouts, comments or naming.
10. `LoginPage` uses `this.page.locator(...)` instead of component scoping.
