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
import { ApiClientFactory, Utils, test, TrashcanApi, NodesApi, SitesApi, SearchApi } from '@alfresco/aca-playwright-shared';

test.describe('Search Results - General', () => {
  let trashcanApi: TrashcanApi;
  let nodesApi: NodesApi;
  let sitesApi: SitesApi;
  let searchApi: SearchApi;

  const random = Utils.random();
  const usernameSearchGeneral = `${random}-user1`;
  const file = `${random}-file.txt`;
  const site = `${random}-site`;
  const folder = `${random}-folder`;

  test.beforeAll(async () => {
    try {
      const apiClientFactorySearchGeneral = new ApiClientFactory();
      await apiClientFactorySearchGeneral.setUpAcaBackend('admin');
      await apiClientFactorySearchGeneral.createUser({ username: usernameSearchGeneral });
      trashcanApi = await TrashcanApi.initialize(usernameSearchGeneral, usernameSearchGeneral);
      nodesApi = await NodesApi.initialize(usernameSearchGeneral, usernameSearchGeneral);
      sitesApi = await SitesApi.initialize(usernameSearchGeneral, usernameSearchGeneral);
      searchApi = await SearchApi.initialize(usernameSearchGeneral, usernameSearchGeneral);
      await nodesApi.createFolder(folder);
      await nodesApi.createFile(file, '-my-');
      await sitesApi.createSite(site);
    } catch (error) {
      console.error(`search results - general - beforeAll failed: ${Utils.extractErrorMessage(error)}`);
    }
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, usernameSearchGeneral, usernameSearchGeneral, 'beforeEach failed');
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed', sitesApi, [site]);
  });

  test('[XAT-5605] Files and folders are returned when both Files and Folders options are checked', async ({ searchPage }) => {
    await searchPage.searchWithin(`${random}`, 'filesAndFolders');

    expect(await searchPage.dataTable.isItemPresent(file)).toBe(true);
    expect(await searchPage.dataTable.isItemPresent(folder)).toBe(true);
    expect(await searchPage.dataTable.isItemPresent(site)).toBe(false);
  });

  test('[XAT-5593] Only libraries are returned when Libraries option is checked', async ({ searchPage }) => {
    await searchPage.searchWithin(`${random}`, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(file)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(folder)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site)).toBe(true);
  });

  test('[XAT-5589] Results are updated automatically when changing the search term', async ({ searchPage }) => {
    await searchPage.searchWithin(file, 'filesAndFolders');

    expect(await searchPage.dataTable.isItemPresent(file)).toBe(true);
    expect(await searchPage.dataTable.isItemPresent(folder)).toBe(false);

    await searchPage.searchWithin(folder, 'filesAndFolders');

    expect(await searchPage.dataTable.isItemPresent(file)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(folder)).toBe(true);
  });

  test('[XAT-5590] Results are returned when accessing an URL containing a search query', async ({ searchPage, personalFiles }) => {
    await searchPage.searchWithin(site, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(site)).toBe(true);

    const url = searchPage.page.url();

    await personalFiles.navigate();
    await personalFiles.page.goto(url);
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.isItemPresent(site)).toBe(true);
  });

  test.describe('Case insensitive search', () => {
    const searchedWord = `${Utils.random()}banana`;
    const upperCaseFileName = `${searchedWord.toUpperCase()} one`;
    const lowerCaseFileName = `${searchedWord} two`;
    const capitalizedFileName = `${searchedWord.charAt(0).toUpperCase()}${searchedWord.slice(1)} three`;

    test.beforeAll(async () => {
      const fileNames = [upperCaseFileName, lowerCaseFileName, capitalizedFileName];
      await nodesApi.createFiles(fileNames);
      await Promise.all(fileNames.map((name) => searchApi.waitForNodes(name, { expect: 1 })));
    });

    test('[XAT-21036] should find files regardless of letter case in the search term', async ({ searchPage }) => {
      const mixedCaseWord = Array.from(searchedWord, (character, index) =>
        index % 2 === 0 ? character.toUpperCase() : character.toLowerCase()
      ).join('');
      await searchPage.searchWithin(mixedCaseWord, 'filesAndFolders');

      await expect(searchPage.dataTable.getRowByName(upperCaseFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowByName(lowerCaseFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowByName(capitalizedFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowLocator).toHaveCount(3);
    });
  });
});
