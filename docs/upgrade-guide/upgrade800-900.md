---
Title: Upgrading from ACA v8.0.0 to v9.0.0
---

# Upgrading from ACA v8.0.0 to v9.0.0

This guide provides instructions on how to upgrade your Alfresco Content Application (ACA) v8.0.0 project to
v9.0.0.

**This is a major release.** It moves ACA from **Angular 20 to 21** (together with **NgRx 20 → 21** and **Angular
Material / CDK 20 → 21**), takes ADF / `@alfresco/js-api` to their new majors **10.0.0 / 11.0.0**, and replaces
**npm/yarn with pnpm** as the package manager for the repository. Functionally, the biggest additions are
**Check-out / Check-in support** (gated by an ACS 26.2 version check), a new **Associations** info-drawer tab,
**drag-and-drop moving of nodes**, a **pagination memory** feature and a new **"Search within folder"** search filter.
The corresponding ADF guide is:

- [ADF — Upgrading from v9.0.0 to v10.0.0](https://github.com/Alfresco/alfresco-ng2-components/blob/develop/docs/upgrade-guide/upgrade900-1000.md)

Budget time to migrate to Angular 21 and re-test. Read the [breaking changes](#breaking-changes) carefully.

## Before you begin

Always perform upgrades on a "clean" project state, back up your changes or make a project backup. Move your
application to **Angular 21 / NgRx 21** in lockstep with ADF 10. Node stays on `24.13.1` (`.nvmrc` is unchanged), but
`package.json` now declares it as a hard floor (`engines.node` `>=24.13.1`).

## Contents

- [Library updates](#library-updates)
- [Aligning with Angular 21 / ADF 10.0](#aligning-with-angular-21--adf-100)
  - [Angular 21 migration](#angular-21-migration)
- [Breaking changes](#breaking-changes)
  - [Platform lockstep](#platform-lockstep)
  - [Zone.js change detection is now opt-in](#zonejs-change-detection-is-now-opt-in)
  - [pnpm replaces npm](#pnpm-replaces-npm)
  - [Node engine floor and Docker base image](#node-engine-floor-and-docker-base-image)
  - [TypeScript module resolution](#typescript-module-resolution)
  - [Library public API](#library-public-api)
  - [Extension configuration changes](#extension-configuration-changes)
  - [DOM and selector changes](#dom-and-selector-changes)
- [New components and features](#new-components-and-features)
- [Behavioural changes](#behavioural-changes)
- [Notes on dev tooling](#notes-on-dev-tooling)

## Library updates

Update the `package.json` file with the latest library versions:

```json
{
    "dependencies": {
        "@alfresco/adf-core": "10.0.0",
        "@alfresco/adf-content-services": "10.0.0",
        "@alfresco/adf-extensions": "10.0.0",
        "@alfresco/js-api": "11.0.0",
        "@angular/core": "21.2.22",
        "@angular/material": "21.2.14",
        "@angular/cdk": "21.2.14",
        "@ngrx/store": "21.1.1",
        "zone.js": "0.16.3",
        "typescript": "5.9.3"
    },
    "engines": {
        "node": ">=24.13.1"
    }
}
```

Other notable moves: the `@angular/*` framework packages (`core`, `common`, `animations`, ...) `20.3 → 21.2`, while
`@angular/material` and `@angular/cdk` move from `20.2` to `21.2`, `@ngrx/*` `~20.1.0 → 21.1.1` (pinned, no longer a
`~` range), `@angular-eslint/*` `20.7 → 21.4`, `@typescript-eslint/parser` `8.55 → 8.71`, `@nx/*` `22 → 23` (`nx` `23.0.1 → 23.2.1`),
`ng-packagr` `20 → 21`, `@mat-datetimepicker/core` `16 → 17`, `eslint-plugin-jsdoc` `50 → 65`,
`jasmine-spec-reporter` `5 → 7`, `@alfresco/adf-cli` / `@alfresco/eslint-plugin-eslint-angular` to `10.0.0`.
New direct dependencies: `angular-oauth2-oidc` `^19`, `cropperjs` `1.6.2`, `buffer`, `eventemitter3`, `@babel/runtime`
`8.0.5`, `brace-expansion` `^5.0.12`, `balanced-match`, `minimatch` `11.0.8` (the last three are security-driven pins;
see PRODSEC-14047 / 16646 / 16650). The `node-fetch` override moved from `package.json` to `pnpm-workspace.yaml`
(`@module-federation/sdk>node-fetch`).

The published library packages (`@alfresco/aca-content`, `@alfresco/aca-shared`) now declare `^21.2.0` Angular peers and
`^21.1.0` NgRx peers. Their `zone.js` peer range changed from `^0.14.0 || ^0.15.0` to `^0.15.0 || ^0.16.0`, matching
what Angular 21 accepts (`~0.15.0 || ~0.16.0`) and including the `0.16.3` used by the app. `zone.js` `0.14.x` is no
longer supported.

Clean `node_modules` and the lockfile, then reinstall (see [pnpm replaces npm](#pnpm-replaces-npm)).

## Aligning with Angular 21 / ADF 10.0

See the ADF [9.0.0 → 10.0.0 guide](https://github.com/Alfresco/alfresco-ng2-components/blob/develop/docs/upgrade-guide/upgrade900-1000.md)
for the underlying platform detail.

### Angular 21 migration

Run the Angular 21 update against your fork:

```bash
ng update @angular/core@21 @angular/cli@21 @angular/material@21
```

ACA templates moved from `*ngIf` / `*ngFor` to built-in control flow and many components dropped `CommonModule`. If your
fork extends ACA templates, expect the new syntax. If your fork uses `@alfresco/js-api` types in its own code, also
follow the js-api / ADF migration notes in the ADF guide.

For unit tests: `AppTestingModule` now provides `provideZoneChangeDetection()`, and the test bootstrap in
`projects/aca-content/test.ts` / `projects/aca-shared/test.ts` moved from `platformBrowserDynamicTesting` to
`platformBrowserTesting`.

## Breaking changes

### Platform lockstep

You must move your application to **Angular 21, NgRx 21, ADF `10.0.0` and `@alfresco/js-api` `11.0.0`** together with
ACA. This is the dominant breaking change; see [Angular 21 migration](#angular-21-migration).

### Zone.js change detection is now opt-in

Angular 21 no longer enables Zone.js change detection by default. ACA keeps its zone-based behaviour by providing it
explicitly when bootstrapping (`app/src/main.ts`):

```ts
// Before
await bootstrapApplication(AppComponent, AppConfig);

// After
await bootstrapApplication(AppComponent, { ...AppConfig, providers: [provideZoneChangeDetection(), ...AppConfig.providers] });
```

If your fork has its own `main.ts` / bootstrap, add `provideZoneChangeDetection()` (from `@angular/core`) or your app
will stop updating the UI after async events.

### pnpm replaces npm

The repository now uses **pnpm** (`packageManager` is `pnpm@11.17.0`, `pnpm-lock.yaml` and `pnpm-workspace.yaml` were
added, `package-lock.json` was removed, and a `preinstall` hook runs `npx only-allow pnpm`, so `npm install` /
`yarn install` will now fail). Use:

```bash
corepack enable pnpm
pnpm install
```

Install-time policy also changed: `.npmrc` sets `audit-level=high` and `save-exact=true`, and `pnpm-workspace.yaml` sets
`minimumReleaseAge: 4320` (3 days, strict, `@alfresco/*` excluded) plus an `allowBuilds` allowlist. Freshly published
third-party versions are therefore refused by installs, which can affect fork CI.

`build.release` is now `nx build content-ce --configuration=production,release`. If your CI, Dockerfile or scripts call
`npm ci`, `yarn` or `npm run build.release`, update them. The project `Dockerfile` installs production dependencies with
`pnpm install --frozen-lockfile --prod --ignore-scripts` and generates licence files with `pnpm`; it copies
`package.json`, `pnpm-lock.yaml` and `pnpm-workspace.yaml`, so these must be in the build context.

### Node engine floor and Docker base image

`package.json` now declares `"engines": { "node": ">=24.13.1" }` (no floor was declared in v8.0.0; `.nvmrc` is
unchanged at `24.13.1`). The `Dockerfile` builder image moved from `node:22.14.0-alpine` to
`node:24.13.1-alpine` (multi-platform via `$BUILDPLATFORM`).

### TypeScript module resolution

`tsconfig.json` and `tsconfig.adf.json` switched `compilerOptions.moduleResolution` from `node` to `bundler`, and
`typeCheckHostBindings` was set to `false`; `projects/aca-content/tsconfig.lib.json` dropped its `moduleResolution`.
`tsconfig.adf.json` also gained path mappings for `@babel/runtime/*` and `brace-expansion`. Align your own tsconfig files
if you extend the ACA ones.

### Library public API

No symbol exported from a public-api barrel in v8.0.0 was removed. The following were **added**:

| Package                 | New exports                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@alfresco/aca-content` | `saved-searches-context.service`; `utils/aca-search-query-date-template.utils` (`withInLastDatePlaceholders`, `CreatedModifiedDateRangeFilterConfig`) |
| `@alfresco/aca-shared`  | `services/pagination-state-base.service`, `services/pagination-state.service`, `utils/api-error.utils` (`ApiError`, `getApiErrorMessage`)             |

Signature and type changes you may hit:

| Symbol                                                  | Change                                                                                                                                                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SaveSearchDirective`                                   | Inputs/outputs are now signal-based (`acaSaveSearchQuery = input.required<string>()`, `searchSaved = output<boolean>()`) and a new **required** input `acaSaveSearchCompiledQuery` must be bound.         |
| `SaveSearchDirectiveDialogData`                         | Gained a required `compiledQuery: string`.                                                                                                                                                                |
| `SavedSearchesContextService.saveSearch(...)`           | Parameter type widened to `Pick<SavedSearch, 'name' \| 'description' \| 'encodedUrl' \| 'compiledQuery'>` (adds `compiledQuery`).                                                                         |
| `AppExtensionService.loadContentMetadata(config)`       | Return type changed from `any` to `{ presets: ContentMetadataPresets } \| null`; presets are now cached per `config` instance.                                                                            |
| `AppExtensionService.filterDisabled`                    | Now generic (`filterDisabled<T>(object: T): T`); a `disabled` entry now yields `undefined` instead of being returned as-is.                                                                               |
| `app.reducer` (`SET_CURRENT_FOLDER`, `SET_CURRENT_URL`) | No longer mutates the previous state; returns a new `navigation` object. Code relying on the old mutation will no longer see it.                                                                          |
| `FolderRulesService.updateRule`                         | No longer catches errors or shows a notification; it rejects on failure. Callers must handle the error (`ManageRulesSmartComponent` now does, using `getApiErrorMessage`).                                |
| `ViewProfileComponent`                                  | `onSaveGeneralData()` / `onSaveCompanyData()` no longer take the form argument and `isSaveButtonDisabled()` was removed; the form is now nested in `general` / `company` form groups.                     |
| `PageComponent.imageResolver`                           | No longer returns `material-icons://lock` for locked files; the lock is rendered by the new badge (see [Extension configuration changes](#extension-configuration-changes)).                              |
| `PageComponent.infoDrawerOpened$`                       | Now emits `false` while a `viewer:view` URL is active unless rendered in the viewer outlet; it injects an optional `ActivatedRoute`. Subclasses overriding it should re-check.                            |
| `LibrariesBaseComponent`                                | `@Input() list` widened to `SitePaging \| FavoritePaging \| SiteMemberPaging`; gained protected `loadLibraries`, `getInitialPagination`, `persistPagination`, `getFirstPageFallback`. Subclasses re-test. |
| `InfoDrawerComponent`                                   | `displayNode` widened to `Node \| NodeEntry \| SiteEntry`; library nodes use a hard-coded `./assets/images/ft_ic_library.svg` icon.                                                                       |
| `LockedByComponent` (`aca-locked-by`)                   | Also renders for working copies (label `CHECKOUT.CHECKED_OUT_BY`, owner from `cm:workingCopyOwner`).                                                                                                      |
| `ToggleEditOfflineComponent`                            | Now dispatches `CheckoutNodeAction` / `CancelCheckoutNodeAction` when check-out is available (ACS 26.2+); the legacy lock/unlock flow remains for older repositories.                                     |
| `DeletedNodeInfo` (`aca-shared/store`)                  | Gained optional `isFolder` and `statusCode`.                                                                                                                                                              |
| `@alfresco/aca-shared` `types`                          | Added `ContentMetadataGroup` and `ContentMetadataPresets` interfaces.                                                                                                                                     |
| `@alfresco/aca-shared/rules`                            | Added `isCheckoutAvailable`, `isVersionableFile`, `isWorkingCopy`, `canCheckout`, `canCancelCheckout`, `isLockedOrWorkingCopy`. `isUserWriteLockOwner` now also handles working copies.                   |
| `ContentApiService`                                     | Added `getNodeTargetAssociations`, `createNodeAssociation`, `deleteNodeAssociation`.                                                                                                                      |
| `ContentManagementService`                              | Added `checkout(nodeId)` and `cancelCheckout(nodeId)` (errors are shown as notifications and the observable completes empty).                                                                             |
| `node.utils`                                            | Added `isWorkingCopy(nodeEntry)`.                                                                                                                                                                         |
| `NodeActionTypes` (`aca-shared/store`)                  | Added `CheckoutNode` / `CancelCheckoutNode` with `CheckoutNodeAction` / `CancelCheckoutNodeAction` (payload `NodeEntry`).                                                                                 |
| `AppHookService`                                        | Added `documentListReady$` (`Subject<string>`); `DocumentListDirective` emits the folder id on every document-list `ready`.                                                                               |

> **Gotcha:** `SHELL_NAVBAR_SMALL_SCREEN_BREAKPOINT` (from `@alfresco/adf-core/shell`) is now provided by ACA with the value
> `793`. If you provide your own shell layout, set this token too, otherwise the small-screen navbar breakpoint falls back
> to the ADF default.

> **Gotcha:** `NodeTemplateService` no longer queries `app-toolbar-menu button[id="app.toolbar.create"]` to restore focus; it
> relies on `restoreFocus: true`. Re-test focus return if you depend on it.

### Extension configuration changes

If you override or extend `app.extensions.json` / `app.config.json`, check the following:

| Area                   | Change                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lock / check-out rules | `!app.selection.isCheckedOut` was removed from the lock/unlock entries. `!app.selection.isLockedOrWorkingCopy` was added to: `app.toolbar.link`, `app.context.menu.link`, `app.toolbar.delete`, `app.context.menu.delete`, `app.viewer.delete`, `app.toolbar.versions`, `app.context.menu.versions`, `app.viewer.versions`, `app.context.menu.preview`, `app.context.menu.locate`. |
| New rule ids           | `app.selection.isWorkingCopy`, `app.selection.canCheckout`, `app.selection.canCancelCheckout`, `app.selection.isLockedOrWorkingCopy`, `app.selection.file.isVersionable`, `isCheckoutAvailable` (true for ACS >= 26.2).                                                                                                                                                            |
| Changed rule behaviour | `canShareFile`, `canDownloadSelection` and `canPrintFile` now return `false` for locked / working-copy files; `canOpenWithOffice` returns `false` for working copies; `canEditAspects` requires `!isWorkingCopy`. `canToggleFileLock` uses check-out on ACS >= 26.2, otherwise the legacy lock rule. `app.toolbar.locate` gets `!app.selection.isWorkingCopy`.                     |
| Versions entries       | The three "Manage versions" entries (toolbar, context menu, viewer) now also require `app.selection.file.isVersionable`.                                                                                                                                                                                                                                                           |
| Info drawer tabs       | New tab `app.sidebar.associations` (component `app.components.tabs.associations`, hidden in Libraries); `app.sidebar.versions` now has `order: 400`.                                                                                                                                                                                                                               |
| Context menu           | `app.context.menu.node-info` moved from `order: 1200` to `1350` (its `app.create.separator.3` stays at `1300` and is now listed before it). In the toolbar "more" menu node-info moved from `800` to `950` (separator stays at `900`).                                                                                                                                             |
| Search `include`       | The `include` lists of the search / files / favorites requests now contain `aspectNames` (needed by the new rules). Add it if you override those lists.                                                                                                                                                                                                                            |
| Search filters         | New `parentFolder` ("Search within folder") `autocomplete-chips` filter (`field: ANCESTOR`) placed before `location`. Every filter `name` is now an i18n key and Location / Tags / Categories got `settings.label` keys (`SEARCH.CATEGORIES.*_LABEL`).                                                                                                                             |
| Search i18n keys       | `SEARCH.FACET_FIELDS.LOCATION` → `SEARCH.CATEGORIES.LOCATION`, `SEARCH.FACET_FIELDS.CATEGORIES` → `SEARCH.CATEGORIES.CATEGORIES`, literal `"Tags"` → `SEARCH.CATEGORIES.TAGS`; `SEARCH.FACET_FIELDS` now only has `CREATOR` and `MODIFIER`.                                                                                                                                        |
| Content metadata       | `cm:author` was removed from the default `aspects` list in both `app/src/app.config.json` and `projects/aca-content/assets/app.extensions.json`.                                                                                                                                                                                                                                   |
| Document list columns  | Draggable columns (name / select in `app.files`) gained `visibleInDragPreview: true` (used by the drag-and-drop preview).                                                                                                                                                                                                                                                          |
| Badges                 | New `badges` section with `app.badge.lock` (shown when `app.selection.isLockedOrWorkingCopy`), rendered by the new `LockIconComponent` (`aca-lock-icon`, not exported from the public API).                                                                                                                                                                                        |

### DOM and selector changes

These break custom CSS and tests that target the old markup:

| Component                | Change                                                                                                                                                                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search results thumbnail | `ThumbnailColumnComponent` (`aca-custom-thumbnail-column`) was deleted along with its template in `search-results.component.html` (ACS-9106); the default ADF thumbnail column is used. The selected-icon swap and "Locked by" tooltip on that column are gone. Forks overriding the template or deep-importing it must update. |
| Search results toolbar   | The `button.adf-search-results--visibility_button` (preview icon) was removed (ACS-12610).                                                                                                                                                                                                                                      |
| Search results loading   | `mat-progress-bar` no longer carries `aria-live` and is wrapped in `@if (isLoading)`; a hidden `<output class="cdk-visually-hidden" aria-live="polite">` announces loading / result counts (ACS-10262).                                                                                                                         |
| Sidenav header           | `.aca-sidenav-header-title-text` (`data-automation-id="app-sidenav-header-title-text"`) changed from `<div>` to `<a>` (ACS-10229).                                                                                                                                                                                              |
| Folder-rules dialogs     | In the edit-rule and rule-set-picker dialogs `mat-dialog-title` moved from the `…__header` `<div>` to an `<h2 class="…__header__title">` (ACS-10231). `data-automation-id="edit-rule-dialog-title"` is kept.                                                                                                                    |
| View profile             | Form controls now live under `formGroupName="general"` / `"company"`; new `mat-hint` elements (`app-telephone-number-hint`, `app-phone-number-hint`, `app-company-telephone-number-hint`).                                                                                                                                      |
| Files breadcrumb         | Uses `compactMode` on all screen sizes (replacing `[maxItems]="isSmallScreen ? 1 : 0"`).                                                                                                                                                                                                                                        |
| Search input styles      | `.app-input-form-field` widths changed at `<=840px` / `<=521px`, the `<=959px` max-width rule and `overflow-x:auto` on `.aca-content-header` were removed (ACS-12390). Re-check overrides of `.aca-search-input`, `.app-search-container`, `.aca-content-header`.                                                               |

## New components and features

- **Check-out / Check-in** (ACS-12332/12333/12334/12335) — new toolbar / context-menu actions, `CHECKOUT_NODE` and
  `CANCEL_CHECKOUT_NODE` store actions and a working-copy aware lock badge. The feature is **gated behind ACS 26.2**
  (ACS-13593, `isCheckoutAvailable`); on older repositories the legacy lock/unlock actions are used (see the note on
  locked files in [Behavioural changes](#behavioural-changes)).
- **Associations info-drawer tab** (ACS-12273) — `AssociationsTabComponent` with a create-association dialog, backed by
  the new `ContentApiService` association methods; hidden in Libraries.
- **Drag and drop of nodes in the Files list** (MNT-25871) — rows can be dragged onto breadcrumb items to move them
  (`[enableDragRows]`, `onRowDrop` / `onBreadcrumbDrop`). A progress bar shows during the move and a snackbar offers
  **Undo**. New i18n keys `APP.MESSAGES.INFO.NODE_MOVE.*`, `APP.MESSAGES.ERRORS.FILE_FOLDER_MOVE`, `MOVE_UNDO`; new theme
  variables `--theme-list-item-hover-border-color`, `--theme-list-item-hover-background`,
  `--theme-list-item-hover-text-color`.
- **Breadcrumb in the viewer** (MNT-25946) — the viewer shows a breadcrumb (`ViewerComponent.breadcrumbsRoot`,
  `onBreadcrumbNavigate`) rooted at Personal Files / Repository / My Libraries / Favorite Libraries.
- **Pagination memory** (MNT-25712) — `PaginationMemoryDirective` (`[acaPaginationMemory]`, internal, applied in Files
  and Libraries) and `PaginationStateService` remember the page position and size (`{ skipCount, maxItems }`, only when
  `skipCount > 0`) per folder / library list in `sessionStorage`; the state is cleared on logout (`AppService`) and when
  the top-level route context changes. My Libraries now loads through `CustomResourcesService.loadMemberSites` and writes
  `preferences.paginationSize` on page-size change.
- **Search within folder** filter (MNT-25235); saved searches use the new save-search model with `compiledQuery`
  (ACS-13170, date ranges are converted to "within last" placeholders).
- **Copy to clipboard in content metadata** (ACS-8468) — opt-in app settings `content-metadata.copy-to-clipboard-action`
  and `display-copy-to-clipboard-icon`; the demo `app/src/app.config.json` enables the action
  (`"copy-to-clipboard-action": true`, `"display-copy-to-clipboard-icon": false`), the library ships no defaults.
- **Metadata presets merge** (ACS-12784, MNT-25612) — app-config presets are merged once with extension presets;
  groups without `id` whose `title` matches an extension group contribute only their settings. This fixes duplicated
  EXIF properties. `readOnlyAspects` / `readOnlyProperties` presets are honoured.
- **Accessibility** — `role="dialog"` on the save-search edit/delete, Create Library and node-template dialogs and
  `mat-dialog-title` on saved-search dialogs (ACS-10314), dialog title announced as a header (ACS-10231), focus-visible
  styles on the search filter tab (ACS-13445) and the breadcrumb dropdown trigger (ACS-12582), a screen-reader status
  for the search process (ACS-10262).
- **View profile** (ACS-13076, ACS-10292) — fields are disabled (greyed out) unless editing, `firstName` / `lastName`
  stay disabled, the phone validator now accepts spaces as separators (`^[0-9]+(?:[-\s][0-9]+)*$`) and format hints
  (`APP.EDIT_PROFILE.VALID_PHONE_FORMAT_HINT`) show in edit mode.

## Behavioural changes

| Area              | Change                                                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Locked files      | `isLockedOrWorkingCopy` is **not** gated by the ACS 26.2 check and also matches legacy locks (`cm:lockType`, `isLocked`). On every ACS version locked files and working copies lose Delete, Create link, Manage versions, View/Locate, Share, Download and Print.              |
| Checked-out files | Folder document lists hide the original of a checked-out file (`cm:checkedOut`; not on `/favorites` and `/shared`) and the working copy is shown; viewer sibling navigation filters the same way. The viewer is read-only for checked-out nodes.                               |
| Manage versions   | The action is hidden for non-versionable files (ACS-12311); after uploading a new version the list reloads and the viewer navigates to the new node or refreshes the preview.                                                                                                  |
| Deleting nodes    | A failed single-node deletion with HTTP 409 shows `APP.MESSAGES.ERRORS.NODE_DELETION_CONFLICT_FILE` / `_FOLDER` (ACS-13234, for example for checked-out files). ACA does not block the deletion itself; the server does.                                                       |
| Sorting           | In server sorting mode the sorting key is persisted only after the list's `ready` event and dropped on `error` (MNT-25883).                                                                                                                                                    |
| Favourites        | Favourite folders navigate through `NavigateToFolder`, so the target area (`/personal-files`, `/libraries` or `/repository`) is derived from the node path (MNT-25876).                                                                                                        |
| Recent Files      | The document list now requests only `aspectNames` and `isLink` for `-recent-`; `isFavorite` and `definition` are no longer included (ACS-12617).                                                                                                                               |
| Navigation        | The toolbar no longer races with URL changes (ACS-13444); `SearchNavigationService.navigateBack()` uses `navigateByUrl` so query params and matrix segments are kept (ACS-8427).                                                                                               |
| Viewer            | The viewer URL builder drops the `details` segment and everything after it (ACS-9583); opening the viewer no longer opens the info drawer in the background (ACS-12750); EXIF property is no longer duplicated (ACS-12784).                                                    |
| Details page      | Returning from the full Details page honours the `location` query param, re-opens the info drawer and restores the selection (ACS-12391).                                                                                                                                      |
| Search            | The loading bar no longer sticks when navigating back from the viewer; the query is only marked as loading when it executes.                                                                                                                                                   |
| Folder rules      | Create / update errors show the backend message (`getApiErrorMessage`) and the enable toggle reverts on failure (ACS-11966).                                                                                                                                                   |
| Kerberos          | `AppService.init()` signals `ready` immediately when `withCredentials` is true, fixing missing context-menu items (MNT-25889).                                                                                                                                                 |
| UI text           | The `en` source strings were switched from British to American spelling (for example `Licence` → `License`, `Favourite(s)` → `Favorite(s)`, ACS-12385); keys are unchanged. Update text-based tests and overrides.                                                             |
| Styling           | The notification history item no longer shows a pointer cursor (ACS-13077); Security Marks / Tags headers got rounded hover corners (ACS-13078); the PDF popup annotation tooltip got a background colour (ACS-12175); a search-results spinner overlap was fixed (ACS-12611). |

## Notes on dev tooling

Playwright a11y helpers (`a11y-validators`), the `aca-playwright-shared` API refactor (`file-actions` → `upload-api`,
removed `adf-info-drawer.component` and `test-data-permissions`) and the E2E dashboards are test infrastructure only.
