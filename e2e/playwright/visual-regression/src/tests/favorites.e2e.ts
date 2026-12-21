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
import {
  DATE_CELL_SELECTOR,
  expectVisualMatch,
  FavoritesApi,
  NodesApi,
  SitesApi,
  test,
  timeouts,
  TrashcanApi,
  Utils
} from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { expectEmptyList, expectRowsSortedByName } from '../helpers/data-table';
import { ensureLibraryIsFavorite } from '../helpers/library';

const FAVORITE_FOLDER_NAME = 'vr-favorite-folder';
const FAVORITE_FILE_NAME = 'vr-favorite-file.txt';
const FAVORITE_LIBRARY_TITLE = 'vr-favorite-library';

test.describe('Visual Regression - Favorites', () => {
  test.describe('favorites with items', () => {
    const username = `user-xat-vr-favorites-items-${Utils.random()}`;

    let nodesApi: NodesApi;
    let trashcanApi: TrashcanApi;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      const favoritesApi = await FavoritesApi.initialize(username, username);

      const folderId = (await nodesApi.createFolder(FAVORITE_FOLDER_NAME)).entry.id;
      const fileId = (await nodesApi.createFile(FAVORITE_FILE_NAME)).entry.id;
      await favoritesApi.addFavoriteById('folder', folderId);
      await favoritesApi.addFavoriteById('file', fileId);
      await favoritesApi.waitForApi(username, { expect: 2 });
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    });

    test('[XAT-21095] Favorites list - with items', async ({ favoritePage }) => {
      await favoritePage.navigate();
      await favoritePage.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(favoritePage, FAVORITE_FILE_NAME);
      await expectRowsSortedByName(favoritePage.dataTable, [FAVORITE_FOLDER_NAME, FAVORITE_FILE_NAME]);

      const dataTable = favoritePage.dataTable.getRoot();
      await expectVisualMatch(dataTable, 'XAT-21095-favorites-list-with-items.png', { mask: [dataTable.locator(DATE_CELL_SELECTOR)] });
    });
  });

  test.describe('favorites empty', () => {
    const username = `user-xat-vr-favorites-empty-${Utils.random()}`;

    registerVisualRegressionUser(username);

    test('[XAT-21096] Favorites list - empty', async ({ favoritePage }) => {
      await favoritePage.navigate();
      await favoritePage.dataTable.spinnerWaitForReload();
      await expectEmptyList(favoritePage.dataTable);

      await expectVisualMatch(favoritePage.dataTable.getRoot(), 'XAT-21096-favorites-list-empty.png');
    });
  });

  test.describe('favorite libraries with items', () => {
    const username = `user-xat-vr-fav-libs-items-${Utils.random()}`;
    const siteId = `vr-fav-lib-${Utils.random()}`;

    let sitesApi: SitesApi;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      sitesApi = await SitesApi.initialize(username, username);

      await sitesApi.createSite(FAVORITE_LIBRARY_TITLE, undefined, undefined, siteId);
      await ensureLibraryIsFavorite(username, siteId);
    });

    test.afterAll(async () => {
      await sitesApi?.deleteSites([siteId]);
    });

    test('[XAT-21097] Favorite libraries list - with items', async ({ favoritesLibrariesPage }) => {
      await favoritesLibrariesPage.navigate();
      await favoritesLibrariesPage.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(favoritesLibrariesPage, FAVORITE_LIBRARY_TITLE);
      await expect(favoritesLibrariesPage.dataTable.getRowLocator, 'only the favorite library should be listed').toHaveCount(1, {
        timeout: timeouts.large
      });

      await expectVisualMatch(favoritesLibrariesPage.dataTable.getRoot(), 'XAT-21097-favorite-libraries-list-with-items.png');
    });
  });

  test.describe('favorite libraries empty', () => {
    const username = `user-xat-vr-fav-libs-empty-${Utils.random()}`;

    registerVisualRegressionUser(username);

    test('[XAT-21098] Favorite libraries list - empty', async ({ favoritesLibrariesPage }) => {
      await favoritesLibrariesPage.navigate();
      await favoritesLibrariesPage.dataTable.spinnerWaitForReload();
      await expectEmptyList(favoritesLibrariesPage.dataTable);

      await expectVisualMatch(favoritesLibrariesPage.dataTable.getRoot(), 'XAT-21098-favorite-libraries-list-empty.png');
    });
  });
});
