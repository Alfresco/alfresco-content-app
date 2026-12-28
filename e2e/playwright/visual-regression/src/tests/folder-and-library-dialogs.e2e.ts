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
import { expectVisualMatch, NodesApi, SitesApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { dialogSurface } from '../helpers/dialog';

const FOLDER_NAME = 'vr-dialog-folder';
const FOLDER_TITLE = 'Visual regression title';
const FOLDER_DESCRIPTION = 'Visual regression description';
const LIBRARY_NAME = 'vr-dialog-library';
const LIBRARY_DESCRIPTION = 'Visual regression library';
const ONLY_SPACES_ERROR = "Library name can't contain only spaces";

test.describe('Visual Regression - Folder and library dialogs', () => {
  const username = `user-xat-vr-folder-library-dialogs-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    await nodesApi.createFolder(FOLDER_NAME, '-my-', FOLDER_TITLE, FOLDER_DESCRIPTION);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-21117] Create folder dialog - empty', async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.acaHeader.createButton.click();
    await personalFiles.matMenu.createFolder.click();

    const dialog = personalFiles.folderDialog;
    await expect(dialog.folderNameInputLocator, 'name field should be empty').toHaveValue('');

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21117-create-folder-dialog-empty.png');
  });

  test('[XAT-21118] Edit folder dialog - prefilled', async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
    await Utils.reloadPageIfRowNotVisible(personalFiles, FOLDER_NAME);
    await personalFiles.dataTable.rightClickOnItem(FOLDER_NAME);
    await personalFiles.matMenu.clickMenuItemFromHeaderMenu('Edit');

    const dialog = personalFiles.editDialog;
    await expect(dialog.nameInput, 'folder name should be prefilled').toHaveValue(FOLDER_NAME);
    await expect(dialog.descriptionInput, 'folder description should be prefilled').toHaveValue(FOLDER_DESCRIPTION);

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21118-edit-folder-dialog-prefilled.png');
  });

  test.describe('create library', () => {
    test.beforeEach(async ({ myLibrariesPage }) => {
      await myLibrariesPage.navigate();
      await myLibrariesPage.selectCreateLibrary();
      await expect(myLibrariesPage.libraryDialog.getRoot(), 'create library dialog should be open').toBeVisible({ timeout: timeouts.large });
    });

    test('[XAT-21119] Create library dialog - empty', async ({ myLibrariesPage }) => {
      const dialog = myLibrariesPage.libraryDialog;
      await expect(dialog.getLabelText('Name'), 'name field should be empty').toHaveValue('');

      await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21119-create-library-dialog-empty.png');
    });

    test('[XAT-21120] Create library dialog - filled', async ({ myLibrariesPage }) => {
      const dialog = myLibrariesPage.libraryDialog;
      await dialog.getLabelText('Name').fill(LIBRARY_NAME);
      await dialog.getLabelText('Description').fill(LIBRARY_DESCRIPTION);
      await expect(dialog.getLabelText('Library ID'), 'library id should be generated from name').toHaveValue(LIBRARY_NAME);
      await expect(dialog.createButton, 'create button should be enabled').toBeEnabled();

      await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21120-create-library-dialog-filled.png');
    });

    test('[XAT-21121] Create library dialog - validation errors', async ({ myLibrariesPage }) => {
      const dialog = myLibrariesPage.libraryDialog;
      await dialog.getLabelText('Name').fill('   ');
      await dialog.getLabelText('Description').click();
      await expect(dialog.getErrorByText(ONLY_SPACES_ERROR), 'only spaces error should be shown').toBeVisible({ timeout: timeouts.large });
      await expect(dialog.createButton, 'create button should be disabled').toBeDisabled();

      await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21121-create-library-dialog-validation-errors.png');
    });
  });
});

test.describe('Visual Regression - Leave library confirmation', () => {
  const username = `user-xat-vr-leave-library-${Utils.random()}`;
  const siteId = `vr-leave-library-${Utils.random()}`;

  let sitesApi: SitesApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    sitesApi = await SitesApi.initialize(username, username);
    await sitesApi.createSite(LIBRARY_NAME, undefined, undefined, siteId);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(undefined, undefined, 'afterAll failed', sitesApi, [siteId]);
  });

  test('[XAT-21122] Leave library confirmation dialog', async ({ myLibrariesPage }) => {
    await myLibrariesPage.navigate();
    await myLibrariesPage.dataTable.spinnerWaitForReload();
    await Utils.reloadPageIfRowNotVisible(myLibrariesPage, LIBRARY_NAME);
    await myLibrariesPage.dataTable.rightClickOnItem(LIBRARY_NAME);
    await myLibrariesPage.matMenu.clickMenuItem('Leave Library');

    const dialog = myLibrariesPage.confirmDialogComponent;
    await expect(dialog.getDialogTitle('Leave this library?'), 'leave library title should be shown').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21122-leave-library-confirmation-dialog.png');
  });
});
