---
applyTo: "{projects/aca-playwright-shared/src/page-objects/**/*.ts,e2e/playwright/**/helpers/**/*.ts}"
---

# Playwright Page Objects & Components (ACA)

> Applies to `projects/aca-playwright-shared/src/page-objects/**` and suite helpers.
> Full reference: `playwright-e2e.instructions.md`.

---

## BaseComponent (§1)

Always extend `BaseComponent` and pass a semantic root selector.

```ts
import { Page } from '@playwright/test';
import { BaseComponent } from '../base.component';

export class AdfFolderDialogComponent extends BaseComponent {
  private static readonly rootElement = 'adf-folder-dialog';

  public folderNameInputLocator = this.getChild('[id="adf-folder-name-input"]');
  public createButton = this.getChild('[id="adf-folder-create-button"]');
  public getLabelText = (text: string) => this.getChild('label', { hasText: text });

  constructor(page: Page) {
    super(page, AdfFolderDialogComponent.rootElement);
  }
}
```

### Do not use `page.locator()` directly in components (§3)

```ts
// ❌ bypasses root scoping
public btn = this.page.locator('[data-automation-id="btn"]');

// ✅ scoped to the root
public btn = this.getChild('[data-automation-id="btn"]');
```

❌ `projects/aca-playwright-shared/src/page-objects/pages/login.page.ts:42-47` uses unscoped `this.page.locator(...)`.

### Locator priority

`getByRole()` → `getByLabel()` → `getByPlaceholder()` → `getByText()` → `getChild('<css / automation id>')`.
Chain role/label queries from `getRoot()` to keep them scoped:

```ts
public saveButton = this.getRoot().getByRole('button', { name: 'Save' });
```

### Field style: fields, not getters

```ts
// ❌
get createButton() { return this.getChild('#create'); }

// ✅
public createButton = this.getChild('#create');
public getRowByName = (name: string) => this.getChild('.adf-datatable-row', { hasText: name });
```

### `BaseComponent` / `PlaywrightBase` API

| Member | Usage |
|---|---|
| `getRoot()` | Root locator |
| `getChild(css, { hasText?, has? }?)` | Scoped child locator |
| `spinnerWaitForReload()` | Wait for `[role="progressbar"]` to appear and then vanish |
| `page`, `logger` | Inherited from `PlaywrightBase` |

🎯 Target state — not yet available: `waitForRootElement()`, `getElementByAutomationId()`.

---

## BasePage

```ts
import { Page } from '@playwright/test';
import { BasePage } from './base.page';
import { AcaHeader, Breadcrumb, DataTableComponent, MatMenuComponent } from '../components';

export class PersonalFilesPage extends BasePage {
  private static readonly pageUrl = 'personal-files';

  public acaHeader = new AcaHeader(this.page);
  public matMenu = new MatMenuComponent(this.page);
  public dataTable = new DataTableComponent(this.page);
  public breadcrumb = new Breadcrumb(this.page);

  constructor(page: Page) {
    super(page, PersonalFilesPage.pageUrl);
  }

  async selectCreateFolder(): Promise<void> {
    await this.acaHeader.createButton.click();
    await this.matMenu.createFolder.click();
  }
}
```

- `BasePage` provides `snackBar`, `navigate(options?)` and `reload(options?)`. Do not redeclare `snackBar`.
- Register new pages as fixtures in `fixtures/page-initialization.ts` (§17).

---

## Helpers (§5)

Pure utilities only: data builders, name generators, value transformers.
Anything that takes `page`, locates, clicks or asserts belongs in a component/page.

---

## Library scope (§2)

| Reused by | Location |
|---|---|
| One suite | `e2e/playwright/<suite>/src/` |
| Several suites | `projects/aca-playwright-shared/src/page-objects/` (components / pages / flows) |

Re-export new symbols from the nearest `index.ts`, e.g. `page-objects/components/dialogs/index.ts`:

```ts
export * from './my-feature-dialog.component';
```

---

## No assertions in page objects (§11)

`expect()` belongs only in `*.e2e.ts` specs. Page objects return locators or values; the spec asserts.

---

## No Angular Material selectors (§16)

ESLint: `@alfresco/eslint-angular/no-angular-material-selectors` (error).
