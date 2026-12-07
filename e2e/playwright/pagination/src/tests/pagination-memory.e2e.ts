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

  const username = `pagination-memory-${Utils.random()}`;
  const parent = `parent-pagination-${Utils.random()}`;

  const otherUsername = `pagination-other-${Utils.random()}`;
  const otherParent = `parent-other-${Utils.random()}`;

  let parentId: string;
  let otherParentId: string;
  let folderOnPage2: string;
  let secondFolderOnPage2: string;
  let childFolderOnPage2: string;

  const viewerParent = `parent-viewer-${Utils.random()}`;
  let viewerParentId: string;
  let fileOnPage2: string;

  async function goToFolder(personalFiles: PersonalFilesPage, folderId: string): Promise<void> {
    await personalFiles.navigate({ remoteUrl: `#/personal-files/${folderId}` });
    await personalFiles.dataTable.spinnerWaitForReload();
  }

  async function goToSecondPage(personalFiles: PersonalFilesPage): Promise<void> {
    await goToFolder(personalFiles, parentId);

    await personalFiles.pagination.clickOnNextPage();
    await personalFiles.dataTable.spinnerWaitForReload();

    await expect(personalFiles.pagination.range, 'precondition: should be on page 2').toHaveText(secondPageRange);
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
    await apiClientFactory.createUser({ username });
    await apiClientFactory.createUser({ username: otherUsername });

    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);

    parentId = (await nodesApi.createFolder(parent)).entry.id;
    await nodesApi.createFolders(folderNames, parent);

    folderOnPage2 = folderNames[PAGE_2_FIRST_INDEX];
    secondFolderOnPage2 = folderNames[PAGE_2_FIRST_INDEX + 1];

    await nodesApi.createFolders(folderNames, `${parent}/${folderOnPage2}`);
    childFolderOnPage2 = folderNames[PAGE_2_FIRST_INDEX];

    viewerParentId = (await nodesApi.createFolder(viewerParent)).entry.id;
    const viewerFileNames = Array.from({ length: TOTAL_FOLDERS }, (_, index) => `file-${String(index).padStart(3, '0')}.txt`);
    await nodesApi.createFiles(viewerFileNames, viewerParent);
    fileOnPage2 = viewerFileNames[PAGE_2_FIRST_INDEX];

    otherUserNodesApi = await NodesApi.initialize(otherUsername, otherUsername);
    otherUserTrashcanApi = await TrashcanApi.initialize(otherUsername, otherUsername);
    otherParentId = (await otherUserNodesApi.createFolder(otherParent)).entry.id;
    await otherUserNodesApi.createFolders(folderNames, otherParent);
    const otherSample = await otherUserNodesApi.getNodeIdFromParent(folderNames[0], otherParentId);
    if (!otherSample) {
      throw new Error(`setup: folders were not created for the second user in "${otherParent}"`);
    }
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    await Utils.deleteNodesSitesEmptyTrashcan(otherUserNodesApi, otherUserTrashcanApi, 'afterAll failed for the second user');
  });

  test('[XAT-21064] Page is restored on every return to the parent, not only the first time', async ({ personalFiles }) => {
    await goToSecondPage(personalFiles);

    await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
    await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);
    await personalFiles.page.goBack();
    await personalFiles.dataTable.spinnerWaitForReload();
    await expectSecondPage(personalFiles, 'page 2 should be restored after the first back');

    await personalFiles.dataTable.performClickFolderOrFileToOpen(secondFolderOnPage2);
    await expect(personalFiles.breadcrumb.currentItem, 'should have opened the second folder').toHaveText(secondFolderOnPage2);
    await personalFiles.page.goBack();
    await personalFiles.dataTable.spinnerWaitForReload();

    await expectSecondPage(personalFiles, 'page 2 should still be restored after the second back');
  });

  test('[XAT-21065] Breadcrumb navigation up to the parent restores its stored page', async ({ personalFiles }) => {
    await goToSecondPage(personalFiles);

    await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
    await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);

    await personalFiles.breadcrumb.clickItem(parent);
    await personalFiles.dataTable.spinnerWaitForReload();

    await expect(personalFiles.breadcrumb.currentItem, 'should be back in the parent').toHaveText(parent);
    await expectSecondPage(personalFiles, 'breadcrumb navigation should restore the stored page');
  });

  test('[XAT-21066] Forward restores the page of each list, not only the most recent one', async ({ personalFiles }) => {
    await goToSecondPage(personalFiles);

    await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
    await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);

    await personalFiles.pagination.clickOnNextPage();
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(personalFiles.pagination.range, 'child folder should be on page 2').toHaveText(secondPageRange);

    await personalFiles.dataTable.performClickFolderOrFileToOpen(childFolderOnPage2);
    await expect(personalFiles.breadcrumb.currentItem, 'should have opened the nested folder').toHaveText(childFolderOnPage2);

    await personalFiles.page.goBack();
    await personalFiles.dataTable.spinnerWaitForReload();
    await personalFiles.page.goBack();
    await personalFiles.dataTable.spinnerWaitForReload();
    await expectSecondPage(personalFiles, 'precondition: back should land on the parent page 2');

    await personalFiles.page.goForward();
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(personalFiles.breadcrumb.currentItem, 'forward should re-enter the child folder').toHaveText(folderOnPage2);
    await expect(personalFiles.pagination.range, 'forward should restore the child folder own page 2').toHaveText(secondPageRange);
    await expect(personalFiles.dataTable.getRowByName(childFolderOnPage2), 'child page 2 content should be shown').toBeVisible();

    await personalFiles.page.goForward();
    await personalFiles.dataTable.spinnerWaitForReload();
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
    const shrinkingParent = `shrinking-${Utils.random()}`;
    const shrinkingParentId = (await nodesApi.createFolder(shrinkingParent)).entry.id;
    const shrinkingFolders = Array.from({ length: TOTAL_FOLDERS }, (_, index) => `shrink-${String(index).padStart(3, '0')}`);
    await nodesApi.createFolders(shrinkingFolders, shrinkingParent);

    await personalFiles.navigate({ remoteUrl: `#/personal-files/${shrinkingParentId}` });
    await personalFiles.dataTable.spinnerWaitForReload();
    await personalFiles.pagination.clickOnNextPage();
    await personalFiles.dataTable.spinnerWaitForReload();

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
    await expect(personalFiles.breadcrumb.currentItem, 'should be inside the shrinking folder').toHaveText(shrinkingParent);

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

    await personalFiles.page.goBack();
    await personalFiles.dataTable.spinnerWaitForReload();

    await expectSecondPage(personalFiles, 'page 2 should be restored after returning from the details page');
  });

  test.describe('page refresh', () => {
    test('[XAT-21070] Parent page is restored when going back after refreshing inside a folder', async ({ personalFiles }) => {
      await goToSecondPage(personalFiles);

      await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
      await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);

      await personalFiles.page.reload({ waitUntil: 'load' });
      await personalFiles.dataTable.spinnerWaitForReload();
      await expect(personalFiles.breadcrumb.currentItem, 'should still be inside the folder after reload').toHaveText(folderOnPage2);

      await personalFiles.page.goBack();
      await personalFiles.dataTable.spinnerWaitForReload();

      await expectSecondPage(personalFiles, 'page 2 should be restored from storage after a refresh');
    });

    test('[XAT-21071] Stored page is not shared with another user after re-login', async ({ personalFiles, loginPage }) => {
      await goToSecondPage(personalFiles);

      await loginPage.logoutUser();
      await loginPage.username.waitFor({ state: 'attached' });
      await loginPage.loginUser({ username: otherUsername, password: otherUsername }, { withNavigation: true, waitForLoading: true });
      await loginPage.verifyUserLogin();

      await goToFolder(personalFiles, otherParentId);
      await expect(personalFiles.breadcrumb.currentItem, 'should be inside the second user folder').toHaveText(otherParent);

      await expectFirstPage(personalFiles, 'a different user should start on page 1');
    });
  });

  test.describe('multi-step navigation', () => {
    test('[XAT-21072] Each level of a nested hierarchy keeps its own page across repeated back steps', async ({ personalFiles }) => {
      await goToSecondPage(personalFiles);

      await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
      await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);

      await personalFiles.pagination.clickOnNextPage();
      await personalFiles.dataTable.spinnerWaitForReload();
      await expect(personalFiles.pagination.range, 'child folder should be on page 2').toHaveText(secondPageRange);

      await personalFiles.dataTable.performClickFolderOrFileToOpen(childFolderOnPage2);
      await expect(personalFiles.breadcrumb.currentItem, 'should have opened the nested folder').toHaveText(childFolderOnPage2);

      await personalFiles.page.goBack();
      await personalFiles.dataTable.spinnerWaitForReload();
      await expect(personalFiles.breadcrumb.currentItem, 'should be back in the child folder').toHaveText(folderOnPage2);
      await expect(personalFiles.pagination.range, 'child folder should return to its own page 2').toHaveText(secondPageRange);

      await personalFiles.page.goBack();
      await personalFiles.dataTable.spinnerWaitForReload();
      await expectSecondPage(personalFiles, 'parent folder should return to its own page 2');
    });

    test('[XAT-21073] Page survives repeated back and forward cycles', async ({ personalFiles }) => {
      const cycles = 3;

      await goToSecondPage(personalFiles);

      await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
      await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);

      await personalFiles.pagination.clickOnNextPage();
      await personalFiles.dataTable.spinnerWaitForReload();
      await expect(personalFiles.pagination.range, 'precondition: child folder should be on page 2').toHaveText(secondPageRange);

      for (let cycle = 1; cycle <= cycles; cycle++) {
        await personalFiles.page.goBack();
        await personalFiles.dataTable.spinnerWaitForReload();
        await expectSecondPage(personalFiles, `page 2 should be restored on back cycle ${cycle}`);

        await personalFiles.page.goForward();
        await personalFiles.dataTable.spinnerWaitForReload();
        await expect(personalFiles.breadcrumb.currentItem, `forward cycle ${cycle} should re-enter the folder`).toHaveText(folderOnPage2);
        await expect(personalFiles.pagination.range, `forward cycle ${cycle} should restore the child folder page 2`).toHaveText(secondPageRange);
      }

      await personalFiles.page.goBack();
      await personalFiles.dataTable.spinnerWaitForReload();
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

        await personalFiles.pagination.clickOnNextPage();
        await personalFiles.dataTable.spinnerWaitForReload();
        await expect(personalFiles.pagination.range, 'precondition: should be on page 2').toHaveText(secondPageRange);
        await expect(
          personalFiles.dataTable.getRowByName(firstRowOnPage2Desc),
          'precondition: descending page 2 content should be shown'
        ).toBeVisible();

        await personalFiles.dataTable.performClickFolderOrFileToOpen(firstRowOnPage2Desc);
        await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(firstRowOnPage2Desc);

        await personalFiles.page.goBack();
        await personalFiles.dataTable.spinnerWaitForReload();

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

        await personalFiles.dataTable.performClickFolderOrFileToOpen(folderOnPage2);
        await expect(personalFiles.breadcrumb.currentItem, 'should have opened the folder').toHaveText(folderOnPage2);

        await personalFiles.page.goBack();
        await personalFiles.dataTable.spinnerWaitForReload();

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
      await personalFiles.pagination.clickOnNextPage();
      await personalFiles.dataTable.spinnerWaitForReload();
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
