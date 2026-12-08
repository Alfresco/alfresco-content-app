/*!
 * Copyright © 2005-2026 Hyland Software, Inc. and its affiliates. All rights reserved.
 *
 * Alfresco Example Content Application
 *
 * This file is part of the Alfresco Example Content Application.
 * If the software was purchased under a paid Alfresco license, the terms of
 * the paid license agreement will prevail. Otherwise, the software is
 * provided under the following open source license terms:
 *
 * The Alfresco Example Content Application is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Lesser General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * The Alfresco Example Content Application is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * from Hyland Software. If not, see <http://www.gnu.org/licenses/>.
 */

import { expect } from '@playwright/test';
import { ApiClientFactory, NodesApi, PersonalFilesPage, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';

const PAGE_SIZE = 25;
const TOTAL_FOLDERS = 28;
const PAGE_2_FIRST_INDEX = PAGE_SIZE;
const CUSTOM_PAGE_SIZE = '50';
const FOLDERS_TO_DELETE = 5;
const NAME_COLUMN = 'Name';

const firstPageRange = `Showing 1-${PAGE_SIZE} of ${TOTAL_FOLDERS}`;
const secondPageRange = `Showing ${PAGE_2_FIRST_INDEX + 1}-${TOTAL_FOLDERS} of ${TOTAL_FOLDERS}`;

const folderNames = Array.from({ length: TOTAL_FOLDERS }, (_, index) => `folder-${String(index).padStart(3, '0')}`);

test.describe('Pagination memory - browser history navigation', () => {
  test.describe.configure({ mode: 'serial' });

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let otherUserNodesApi: NodesApi;
  let otherUserTrashcanApi: TrashcanApi;

  const username21064 = `user-xat-21064-${Utils.random()}`;
  const parentFolderName21064 = `parent-folder-xat-21064-${Utils.random()}`;

  const otherUsername21071 = `user-xat-21071-${Utils.random()}`;
  const otherParentFolderName21071 = `parent-folder-xat-21071-${Utils.random()}`;

  let parentId: string;
  let otherParentId: string;
  let folderOnPage2: string;
  let secondFolderOnPage2: string;
  let childFolderOnPage2: string;

  const viewerParentFolderName21076 = `parent-folder-xat-21076-${Utils.random()}`;
  let viewerParentId: string;
  let fileOnPage2: string;

  async function goToFolder(personalFiles: PersonalFilesPage, folderId: string): Promise<void> {
    await personalFiles.navigate({ remoteUrl: `#/personal-files/${folderId}` });
    await personalFiles.dataTable.spinnerWaitForReload();
  }

  async function goToNextPage(personalFiles: PersonalFilesPage): Promise<void> {
    await personalFiles.pagination.clickOnNextPage();
    await personalFiles.dataTable.spinnerWaitForReload();
  }

  async function goBack(personalFiles: PersonalFilesPage): Promise<void> {
    await personalFiles.page.goBack();
    await personalFiles.dataTable.spinnerWaitForReload();
  }

  async function goForward(personalFiles: PersonalFilesPage): Promise<void> {
    await personalFiles.page.goForward();
    await personalFiles.dataTable.spinnerWaitForReload();
  }

  async function openFolder(personalFiles: PersonalFilesPage, name: string): Promise<void> {
    await personalFiles.dataTable.performClickFolderOrFileToOpen(name);
    await expect(personalFiles.breadcrumb.currentItem, `should have opened "${name}"`).toHaveText(name);
  }

  async function goToSecondPage(personalFiles: PersonalFilesPage): Promise<void> {
    await goToFolder(personalFiles, parentId);
    await goToNextPage(personalFiles);

    await expect(personalFiles.pagination.range, 'precondition: should be on page 2').toHaveText(secondPageRange);
  }

  async function openNestedFolderFromPage2(personalFiles: PersonalFilesPage): Promise<void> {
    await goToSecondPage(personalFiles);
    await openFolder(personalFiles, folderOnPage2);
    await goToNextPage(personalFiles);
    await expectChildFolderOnPage2(personalFiles, 'precondition: child folder should be on page 2');
    await openFolder(personalFiles, childFolderOnPage2);
  }

  async function expectChildFolderOnPage2(personalFiles: PersonalFilesPage, because: string): Promise<void> {
    await expect(personalFiles.breadcrumb.currentItem, because).toHaveText(folderOnPage2);
    await expect(personalFiles.pagination.range, because).toHaveText(secondPageRange);
  }

  async function expectSecondPage(personalFiles: PersonalFilesPage, because: string): Promise<void> {
    await expect(personalFiles.pagination.range, because).toHaveText(secondPageRange);
    await expect(personalFiles.dataTable.getRowByName(folderOnPage2), because).toBeVisible();
  }

  async function expectFirstPage(personalFiles: PersonalFilesPage, because: string): Promise<void> {
    await expect(personalFiles.pagination.range, because).toHaveText(firstPageRange);
    await expect(personalFiles.dataTable.getRowByName(folderNames[0]), because).toBeVisible();
    await expect(personalFiles.dataTable.getRowByName(folderOnPage2), `${because} (page 2 content must not be shown)`).toBeHidden();
  }

  test.beforeAll(async () => {
    test.setTimeout(timeouts.extendedTest);

    const apiClientFactory = new ApiClientFactory();
    await apiClientFactory.setUpAcaBackend('admin');
    await apiClientFactory.createUser({ username: username21064 });
    await apiClientFactory.createUser({ username: otherUsername21071 });

    nodesApi = await NodesApi.initialize(username21064, username21064);
    trashcanApi = await TrashcanApi.initialize(username21064, username21064);

    parentId = (await nodesApi.createFolder(parentFolderName21064)).entry.id;
    await nodesApi.createFolders(folderNames, parentFolderName21064);

    folderOnPage2 = folderNames[PAGE_2_FIRST_INDEX];
    secondFolderOnPage2 = folderNames[PAGE_2_FIRST_INDEX + 1];

    await nodesApi.createFolders(folderNames, `${parentFolderName21064}/${folderOnPage2}`);
    childFolderOnPage2 = folderNames[PAGE_2_FIRST_INDEX];

    viewerParentId = (await nodesApi.createFolder(viewerParentFolderName21076)).entry.id;
    const viewerFileNames = Array.from({ length: TOTAL_FOLDERS }, (_, index) => `file-${String(index).padStart(3, '0')}.txt`);
    await nodesApi.createFiles(viewerFileNames, viewerParentFolderName21076);
    fileOnPage2 = viewerFileNames[PAGE_2_FIRST_INDEX];

    otherUserNodesApi = await NodesApi.initialize(otherUsername21071, otherUsername21071);
    otherUserTrashcanApi = await TrashcanApi.initialize(otherUsername21071, otherUsername21071);
    otherParentId = (await otherUserNodesApi.createFolder(otherParentFolderName21071)).entry.id;
    await otherUserNodesApi.createFolders(folderNames, otherParentFolderName21071);
    const otherSample = await otherUserNodesApi.getNodeIdFromParent(folderNames[0], otherParentId);
    if (!otherSample) {
      throw new Error(`setup: folders were not created for the second user in "${otherParentFolderName21071}"`);
    }
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, username21064, username21064, 'beforeEach failed');
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    await Utils.deleteNodesSitesEmptyTrashcan(otherUserNodesApi, otherUserTrashcanApi, 'afterAll failed for the second user');
  });

  test('[XAT-21064] Page is restored on every return to the parent, not only the first time', async ({ personalFiles }) => {
    await goToSecondPage(personalFiles);

    await openFolder(personalFiles, folderOnPage2);
    await goBack(personalFiles);
    await expectSecondPage(personalFiles, 'page 2 should be restored after the first back');

    await openFolder(personalFiles, secondFolderOnPage2);
    await goBack(personalFiles);

    await expectSecondPage(personalFiles, 'page 2 should still be restored after the second back');
  });

  test('[XAT-21065] Breadcrumb navigation up to the parent restores its stored page', async ({ personalFiles }) => {
    await goToSecondPage(personalFiles);
    await openFolder(personalFiles, folderOnPage2);

    await personalFiles.breadcrumb.clickItem(parentFolderName21064);
    await personalFiles.dataTable.spinnerWaitForReload();

    await expect(personalFiles.breadcrumb.currentItem, 'should be back in the parent').toHaveText(parentFolderName21064);
    await expectSecondPage(personalFiles, 'breadcrumb navigation should restore the stored page');
  });

  test('[XAT-21066] Forward restores the page of each list, not only the most recent one', async ({ personalFiles }) => {
    await openNestedFolderFromPage2(personalFiles);

    await goBack(personalFiles);
    await goBack(personalFiles);
    await expectSecondPage(personalFiles, 'precondition: back should land on the parent page 2');

    await goForward(personalFiles);
    await expectChildFolderOnPage2(personalFiles, 'forward should restore the child folder own page 2');
    await expect(personalFiles.dataTable.getRowByName(childFolderOnPage2), 'child page 2 content should be shown').toBeVisible();

    await goForward(personalFiles);
    await expect(personalFiles.breadcrumb.currentItem, 'forward should re-enter the nested folder').toHaveText(childFolderOnPage2);
  });

  test('[XAT-21067] Stored page is discarded when leaving and re-entering via a different context', async ({ personalFiles, myLibrariesPage }) => {
    await goToSecondPage(personalFiles);

    await myLibrariesPage.navigate();
    await myLibrariesPage.dataTable.spinnerWaitForReload();

    await goToFolder(personalFiles, parentId);

    await expectFirstPage(personalFiles, 'changing context should reset pagination to page 1');
  });

  test('[XAT-21068] Falls back to the first page when the stored page no longer exists', async ({ personalFiles }) => {
    const shrinkingFolderName21068 = `shrinking-folder-xat-21068-${Utils.random()}`;
    const shrinkingParentId = (await nodesApi.createFolder(shrinkingFolderName21068)).entry.id;
    const shrinkingFolders = Array.from({ length: TOTAL_FOLDERS }, (_, index) => `shrink-${String(index).padStart(3, '0')}`);
    await nodesApi.createFolders(shrinkingFolders, shrinkingFolderName21068);

    await goToFolder(personalFiles, shrinkingParentId);
    await goToNextPage(personalFiles);

    const removableFolders = shrinkingFolders.slice(-FOLDERS_TO_DELETE);
    const removableIds = await Promise.all(removableFolders.map((name) => nodesApi.getNodeIdFromParent(name, shrinkingParentId)));
    const resolvedIds = removableIds.filter((id) => !!id);
    expect(resolvedIds, 'setup: every folder scheduled for deletion should resolve to an id').toHaveLength(removableFolders.length);
    for (const id of resolvedIds) {
      await nodesApi.deleteNodeById(id);
    }

    const remainingItems = TOTAL_FOLDERS - removableFolders.length;
    const stillPresent = await nodesApi.getNodeIdFromParent(removableFolders[0], shrinkingParentId);
    expect(stillPresent, 'setup: folders should actually have been deleted').toBe('');

    await personalFiles.page.reload({ waitUntil: 'load' });
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(personalFiles.breadcrumb.currentItem, 'should be inside the shrinking folder').toHaveText(shrinkingFolderName21068);

    await expect(personalFiles.pagination.range, 'a stored page beyond the item count should fall back to page 1').toHaveText(
      `Showing 1-${remainingItems} of ${remainingItems}`
    );
    await expect(personalFiles.dataTable.getRowLocator, 'list should not be empty after the fallback').toHaveCount(remainingItems);
  });

  test('[XAT-21069] Page is restored after opening the full details page and going back', async ({ personalFiles }) => {
    await goToSecondPage(personalFiles);

    await personalFiles.dataTable.selectItems(folderOnPage2);
    await personalFiles.acaHeader.viewDetails.click();
    await expect(personalFiles.infoDrawer.infoDrawerPanel, 'the details side panel should open').toBeVisible();

    await personalFiles.infoDrawer.expandDetailsButton.click();
    await personalFiles.page.waitForURL('**/details/**');
    await personalFiles.detailsPage.detailsTabs.waitFor({ state: 'visible' });

    await goBack(personalFiles);

    await expectSecondPage(personalFiles, 'page 2 should be restored after returning from the details page');
  });

  test.describe('page refresh', () => {
    test('[XAT-21070] Parent page is restored when going back after refreshing inside a folder', async ({ personalFiles }) => {
      await goToSecondPage(personalFiles);
      await openFolder(personalFiles, folderOnPage2);

      await personalFiles.page.reload({ waitUntil: 'load' });
      await personalFiles.dataTable.spinnerWaitForReload();
      await expect(personalFiles.breadcrumb.currentItem, 'should still be inside the folder after reload').toHaveText(folderOnPage2);

      await goBack(personalFiles);

      await expectSecondPage(personalFiles, 'page 2 should be restored from storage after a refresh');
    });

    test('[XAT-21071] Stored page is not shared with another user after re-login', async ({ personalFiles, loginPage }) => {
      await goToSecondPage(personalFiles);

      await loginPage.logoutUser();
      await loginPage.username.waitFor({ state: 'attached' });
      await loginPage.loginUser({ username: otherUsername21071, password: otherUsername21071 }, { withNavigation: true, waitForLoading: true });
      await loginPage.verifyUserLogin();

      await goToFolder(personalFiles, otherParentId);
      await expect(personalFiles.breadcrumb.currentItem, 'should be inside the second user folder').toHaveText(otherParentFolderName21071);

      await expectFirstPage(personalFiles, 'a different user should start on page 1');
    });
  });

  test.describe('multi-step navigation', () => {
    test('[XAT-21072] Each level of a nested hierarchy keeps its own page across repeated back steps', async ({ personalFiles }) => {
      await openNestedFolderFromPage2(personalFiles);

      await goBack(personalFiles);
      await expectChildFolderOnPage2(personalFiles, 'child folder should return to its own page 2');

      await goBack(personalFiles);
      await expectSecondPage(personalFiles, 'parent folder should return to its own page 2');
    });

    test('[XAT-21073] Page survives repeated back and forward cycles', async ({ personalFiles }) => {
      const cycles = 3;

      await goToSecondPage(personalFiles);
      await openFolder(personalFiles, folderOnPage2);
      await goToNextPage(personalFiles);
      await expectChildFolderOnPage2(personalFiles, 'precondition: child folder should be on page 2');

      for (let cycle = 1; cycle <= cycles; cycle++) {
        await goBack(personalFiles);
        await expectSecondPage(personalFiles, `page 2 should be restored on back cycle ${cycle}`);

        await goForward(personalFiles);
        await expectChildFolderOnPage2(personalFiles, `forward cycle ${cycle} should restore the child folder page 2`);
      }

      await goBack(personalFiles);
      await expectSecondPage(personalFiles, 'page 2 should still be correct after the final back');
    });

    test('[XAT-21074] Sort order and page are both preserved when returning to the folder', async ({ personalFiles }) => {
      const descendingNames = [...folderNames].reverse();
      const firstRowOnPage2Desc = descendingNames[PAGE_2_FIRST_INDEX];
      const firstRowOnPage2Asc = folderNames[PAGE_2_FIRST_INDEX];

      await goToFolder(personalFiles, parentId);

      try {
        await personalFiles.dataTable.sortBy(NAME_COLUMN, 'desc');
        await expect(personalFiles.dataTable.sortedColumnHeader, 'precondition: list should be sorted by Name').toHaveText(NAME_COLUMN);

        await goToNextPage(personalFiles);
        await expect(personalFiles.pagination.range, 'precondition: should be on page 2').toHaveText(secondPageRange);
        await expect(
          personalFiles.dataTable.getRowByName(firstRowOnPage2Desc),
          'precondition: descending page 2 content should be shown'
        ).toBeVisible();

        await openFolder(personalFiles, firstRowOnPage2Desc);
        await goBack(personalFiles);

        await expect(personalFiles.pagination.range, 'page 2 should be restored').toHaveText(secondPageRange);
        await expect(personalFiles.dataTable.sortedColumnHeader, 'the sort column should be preserved').toHaveText(NAME_COLUMN);
        await expect(personalFiles.dataTable.getRowByName(firstRowOnPage2Desc), 'the same sorted page 2 content should be shown').toBeVisible();
        await expect(personalFiles.dataTable.getRowByName(firstRowOnPage2Asc), 'ascending page 2 content must not be shown').toBeHidden();
      } finally {
        await personalFiles.dataTable.sortBy(NAME_COLUMN, 'asc');
      }
    });

    test('[XAT-21075] A custom page size is restored along with the page number', async ({ personalFiles }) => {
      await goToFolder(personalFiles, parentId);

      try {
        await personalFiles.pagination.openMaxItemsMenu();
        await personalFiles.pagination.clickMenuItem(CUSTOM_PAGE_SIZE);
        await personalFiles.dataTable.spinnerWaitForReload();
        await expect(personalFiles.pagination.maxItems, 'page size should be applied').toContainText(CUSTOM_PAGE_SIZE);

        await openFolder(personalFiles, folderOnPage2);
        await goBack(personalFiles);

        await expect(personalFiles.pagination.maxItems, 'page size should be preserved after back').toContainText(CUSTOM_PAGE_SIZE);
        await expect(personalFiles.pagination.range, 'all items should fit on a single page of 50').toHaveText(
          `Showing 1-${TOTAL_FOLDERS} of ${TOTAL_FOLDERS}`
        );
      } finally {
        await personalFiles.pagination.resetToDefaultPageSize();
      }
    });

    test('[XAT-21076] Page is retained after opening and closing a file in the viewer', async ({ personalFiles }) => {
      await goToFolder(personalFiles, viewerParentId);
      await goToNextPage(personalFiles);
      await expect(personalFiles.pagination.range, 'precondition: should be on page 2').toHaveText(secondPageRange);

      await personalFiles.dataTable.performClickFolderOrFileToOpen(fileOnPage2);
      await personalFiles.viewer.waitForViewerToOpen();

      await personalFiles.viewer.closeButton.click();
      await personalFiles.dataTable.spinnerWaitForReload();

      await expect(personalFiles.pagination.range, 'page 2 should be retained after closing the viewer').toHaveText(secondPageRange);
      await expect(personalFiles.dataTable.getRowByName(fileOnPage2), 'page 2 content should be shown').toBeVisible();
    });
  });
});
