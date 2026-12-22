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
import { expectVisualMatch, MyLibrariesPage, NodesApi, SitesApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { ensureLibraryIsFavorite } from '../helpers/library';

const FILE_NAME = 'vr-actions-file.txt';
const REMOVE_FAVORITE_LABEL = 'Remove Favorite';
const FAVORITE_LABEL = 'Favorite';

test.describe('Visual Regression - Actions', () => {
  const random = Utils.random();
  const username = `user-xat-vr-actions-${random}`;
  const folderName = `folder-vr-actions-${random}`;
  const libraryName = `library-vr-actions-${random}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let sitesApi: SitesApi;
  let folderId: string;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    sitesApi = await SitesApi.initialize(username, username);

    folderId = (await nodesApi.createFolder(folderName)).entry.id;
    await nodesApi.createFile(FILE_NAME, folderId);
    const siteId = (await sitesApi.createSite(libraryName)).entry.id;
    await ensureLibraryIsFavorite(username, siteId);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed', sitesApi, [libraryName]);
  });

  test.describe('file', () => {
    test.beforeEach(async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${folderId}` });
      await personalFiles.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(personalFiles, FILE_NAME);
      await expect(personalFiles.dataTable.getRowByName(FILE_NAME), 'file should be listed').toBeVisible({ timeout: timeouts.large });
    });

    test('[XAT-21090] Context menu - opened on a file row', async ({ personalFiles }) => {
      await personalFiles.dataTable.rightClickOnItem(FILE_NAME);

      await expectVisualMatch(personalFiles.matMenu.getRoot(), 'XAT-21090-context-menu-file-row.png');
    });

    test('[XAT-21091] Page header - file selected', async ({ personalFiles }) => {
      await personalFiles.dataTable.selectItems(FILE_NAME);

      await expectVisualMatch(personalFiles.pageLayoutHeader.getRoot(), 'XAT-21091-page-header-file-selected.png');
    });

    test('[XAT-21087] More actions menu - file selected', async ({ personalFiles }) => {
      await personalFiles.dataTable.selectItems(FILE_NAME);
      await personalFiles.acaHeader.clickMoreActions();

      await expectVisualMatch(personalFiles.matMenu.getRoot(), 'XAT-21087-more-actions-menu-file-selected.png');
    });
  });

  test.describe('library', () => {
    test.beforeEach(async ({ myLibrariesPage }) => {
      await myLibrariesPage.navigate();
      await myLibrariesPage.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(myLibrariesPage, libraryName);
      await expect(myLibrariesPage.dataTable.getRowByName(libraryName), 'library should be listed').toBeVisible({ timeout: timeouts.large });
    });

    async function openMenuWithFavoriteState(myLibrariesPage: MyLibrariesPage, openMenu: () => Promise<void>): Promise<void> {
      const removeFavoriteButton = myLibrariesPage.page.getByRole('menuitem', { name: REMOVE_FAVORITE_LABEL, exact: true });
      const favoriteButton = myLibrariesPage.page.getByRole('menuitem', { name: FAVORITE_LABEL, exact: true });

      await openMenu();
      await expect(removeFavoriteButton.or(favoriteButton), 'favorite toggle should be rendered').toBeVisible();
      if (await favoriteButton.isVisible()) {
        const favoriteSaved = myLibrariesPage.page.waitForResponse(
          (response) => response.url().includes('/favorites') && response.request().method() === 'POST' && response.ok()
        );
        await favoriteButton.click();
        await favoriteSaved;
        await expect(myLibrariesPage.matMenu.getRoot()).toBeHidden();
        await openMenu();
      }
      await expect(removeFavoriteButton, 'library should be a favorite').toBeVisible();
    }

    test('[XAT-21088] Context menu - opened on a library row', async ({ myLibrariesPage }) => {
      await openMenuWithFavoriteState(myLibrariesPage, () => myLibrariesPage.dataTable.rightClickOnItem(libraryName));

      await expectVisualMatch(myLibrariesPage.matMenu.getRoot(), 'XAT-21088-context-menu-library-row.png');
    });

    test('[XAT-21092] Page header - library selected', async ({ myLibrariesPage }) => {
      await myLibrariesPage.dataTable.selectItems(libraryName);

      await expectVisualMatch(myLibrariesPage.pageLayoutHeader.getRoot(), 'XAT-21092-page-header-library-selected.png');
    });

    test('[XAT-21081] More actions menu - library selected', async ({ myLibrariesPage }) => {
      await myLibrariesPage.dataTable.selectItems(libraryName);
      await openMenuWithFavoriteState(myLibrariesPage, () => myLibrariesPage.acaHeader.clickMoreActions());

      await expectVisualMatch(myLibrariesPage.matMenu.getRoot(), 'XAT-21081-more-actions-menu-library-selected.png');
    });
  });
});
