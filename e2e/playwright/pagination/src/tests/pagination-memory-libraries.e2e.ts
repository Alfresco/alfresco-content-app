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
import { ApiClientFactory, MyLibrariesPage, NodesApi, SitesApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';

const PAGE_SIZE = 25;
const TOTAL_LIBRARIES = 28;
const PAGE_2_FIRST_INDEX = PAGE_SIZE;
const FOLDERS_IN_LIBRARY = 28;

test.describe('Pagination memory - libraries', () => {
  test.describe.configure({ mode: 'serial' });

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let sitesApi: SitesApi;

  const random = Utils.random();
  const username21077 = `user-xat-21077-${random}`;

  const libraryPrefix21077 = `zzz-library-xat-21077-${random}`;
  const libraryNames = Array.from({ length: TOTAL_LIBRARIES }, (_, index) => `${libraryPrefix21077}-${String(index).padStart(3, '0')}`);

  let libraryOnPage2: string;
  let folderOnPage2InLibrary: string;

  let totalLibraries: number;

  function getSecondPageRange(): string {
    return `Showing ${PAGE_2_FIRST_INDEX + 1}-${totalLibraries} of ${totalLibraries}`;
  }

  function getFirstPageRange(): string {
    return `Showing 1-${PAGE_SIZE} of ${totalLibraries}`;
  }

  async function goToLibrariesSecondPage(myLibrariesPage: MyLibrariesPage): Promise<void> {
    await myLibrariesPage.navigate();
    await myLibrariesPage.dataTable.spinnerWaitForReload();

    await myLibrariesPage.pagination.clickOnNextPage();
    await myLibrariesPage.dataTable.spinnerWaitForReload();

    await expect(myLibrariesPage.dataTable.getRowByName(libraryOnPage2), 'precondition: the target library should be on page 2').toBeVisible();
  }

  test.beforeAll(async () => {
    test.setTimeout(timeouts.extendedTest);

    const apiClientFactory = new ApiClientFactory();
    await apiClientFactory.setUpAcaBackend('admin');
    await apiClientFactory.createUser({ username: username21077 });

    nodesApi = await NodesApi.initialize(username21077, username21077);
    trashcanApi = await TrashcanApi.initialize(username21077, username21077);
    sitesApi = await SitesApi.initialize(username21077, username21077);

    for (const name of libraryNames) {
      await sitesApi.createSite(name, 'PUBLIC', undefined, name);
    }

    libraryOnPage2 = libraryNames[PAGE_2_FIRST_INDEX];

    const docLibId = await sitesApi.getDocLibId(libraryNames[PAGE_2_FIRST_INDEX]);
    const folderNames = Array.from({ length: FOLDERS_IN_LIBRARY }, (_, index) => `lib-folder-xat-21077-${String(index).padStart(3, '0')}`);
    await nodesApi.createFolders(folderNames, '/', docLibId);
    folderOnPage2InLibrary = folderNames[PAGE_2_FIRST_INDEX];
  });

  test.beforeEach(async ({ loginPage, myLibrariesPage }) => {
    await Utils.tryLoginUser(loginPage, username21077, username21077, 'beforeEach failed');

    await myLibrariesPage.navigate();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    const range = await myLibrariesPage.pagination.getRange();
    const parsedTotal = Number(/of (\d+)/.exec(range)?.[1]);
    expect(parsedTotal, `could not read the library total from the range "${range}"`).toBeGreaterThanOrEqual(TOTAL_LIBRARIES);
    totalLibraries = parsedTotal;
  });

  test.afterAll(async () => {
    await sitesApi.deleteSites(libraryNames);
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-21077] The library list and the library contents each keep their own page', async ({ myLibrariesPage }) => {
    await goToLibrariesSecondPage(myLibrariesPage);

    await myLibrariesPage.dataTable.performClickFolderOrFileToOpen(libraryOnPage2);
    await expect(myLibrariesPage.breadcrumb.currentItem, 'should have opened the library').toHaveText(libraryOnPage2);

    await myLibrariesPage.pagination.clickOnNextPage();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await expect(
      myLibrariesPage.dataTable.getRowByName(folderOnPage2InLibrary),
      'precondition: the library contents should be on page 2'
    ).toBeVisible();

    await myLibrariesPage.dataTable.performClickFolderOrFileToOpen(folderOnPage2InLibrary);
    await expect(myLibrariesPage.breadcrumb.currentItem, 'should have opened the folder inside the library').toHaveText(folderOnPage2InLibrary);

    await myLibrariesPage.page.goBack();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await expect(myLibrariesPage.breadcrumb.currentItem, 'should be back in the library').toHaveText(libraryOnPage2);
    await expect(
      myLibrariesPage.dataTable.getRowByName(folderOnPage2InLibrary),
      'the library contents should return to their own page 2'
    ).toBeVisible();

    await myLibrariesPage.page.goBack();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await expect(myLibrariesPage.pagination.range, 'the library list should return to its own page 2').toHaveText(getSecondPageRange());
    await expect(myLibrariesPage.dataTable.getRowByName(libraryOnPage2), 'library list page 2 content should be shown').toBeVisible();
  });

  test('[XAT-21078] Library list page is restored when navigating forward again', async ({ myLibrariesPage }) => {
    await goToLibrariesSecondPage(myLibrariesPage);

    await myLibrariesPage.dataTable.performClickFolderOrFileToOpen(libraryOnPage2);
    await expect(myLibrariesPage.breadcrumb.currentItem, 'should have opened the library').toHaveText(libraryOnPage2);

    await myLibrariesPage.page.goBack();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await expect(myLibrariesPage.pagination.range, 'precondition: back should restore page 2').toHaveText(getSecondPageRange());

    await myLibrariesPage.page.goForward();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await expect(myLibrariesPage.breadcrumb.currentItem, 'forward should re-enter the library').toHaveText(libraryOnPage2);

    await myLibrariesPage.page.goBack();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await expect(myLibrariesPage.pagination.range, 'the library list should still be on page 2 after going back again').toHaveText(
      getSecondPageRange()
    );
  });

  test('[XAT-21079] Library list page is retained after a refresh', async ({ myLibrariesPage }) => {
    await goToLibrariesSecondPage(myLibrariesPage);

    await myLibrariesPage.page.reload({ waitUntil: 'load' });
    await myLibrariesPage.dataTable.spinnerWaitForReload();

    await expect(myLibrariesPage.pagination.range, 'the library list should be retained after a refresh').toHaveText(getSecondPageRange());
    await expect(myLibrariesPage.dataTable.getRowByName(libraryOnPage2), 'page 2 content should be shown').toBeVisible();
  });

  test('[XAT-21080] Library list page is discarded after switching to another context', async ({ myLibrariesPage, personalFiles }) => {
    await goToLibrariesSecondPage(myLibrariesPage);

    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();

    await myLibrariesPage.navigate();
    await myLibrariesPage.dataTable.spinnerWaitForReload();

    await expect(myLibrariesPage.pagination.range, 'changing context should reset the library list to page 1').toHaveText(getFirstPageRange());
    await expect(myLibrariesPage.dataTable.getRowByName(libraryOnPage2), 'page 2 content must not be shown after the reset').toBeHidden();
  });
});
