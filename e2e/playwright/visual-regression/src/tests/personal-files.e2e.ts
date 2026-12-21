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
import { DATE_CELL_SELECTOR, expectVisualMatch, NodesApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';

const LIST_FOLDER_NAMES = ['vr-folder-a', 'vr-folder-b'];
const LIST_FILE_NAMES = ['vr-file-a.txt', 'vr-file-b.txt'];

test.describe('Visual Regression - Personal Files', () => {
  const random = Utils.random();
  const username = `user-xat-vr-personal-files-${random}`;
  const listFolderName = `list-folder-vr-${random}`;
  const emptyFolderName = `empty-folder-vr-${random}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let listFolderId: string;
  let emptyFolderId: string;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);

    listFolderId = (await nodesApi.createFolder(listFolderName)).entry.id;
    await nodesApi.createContent({ folders: LIST_FOLDER_NAMES, files: LIST_FILE_NAMES }, listFolderName);
    emptyFolderId = (await nodesApi.createFolder(emptyFolderName)).entry.id;
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-21085] Document list - folder with items', async ({ personalFiles }) => {
    const expectedItemCount = LIST_FOLDER_NAMES.length + LIST_FILE_NAMES.length;
    await personalFiles.navigate({ remoteUrl: `#/personal-files/${listFolderId}` });
    await personalFiles.dataTable.spinnerWaitForReload();
    await Utils.reloadPageIfRowNotVisible(personalFiles, LIST_FILE_NAMES[0]);
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(personalFiles.dataTable.getRowLocator, 'all items should be listed').toHaveCount(expectedItemCount, { timeout: timeouts.large });

    const dataTable = personalFiles.dataTable.getRoot();
    await expectVisualMatch(dataTable, 'XAT-21085-document-list-with-items.png', { mask: [dataTable.locator(DATE_CELL_SELECTOR)] });
  });

  test('[XAT-21082] Document list - empty folder', async ({ personalFiles }) => {
    await personalFiles.navigate({ remoteUrl: `#/personal-files/${emptyFolderId}` });
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(personalFiles.dataTable.getEmptyFolderLocator, 'empty folder state should be shown').toBeVisible();
    await expect(personalFiles.dataTable.getRowLocator, 'empty folder should have no rows').toHaveCount(0);

    await expectVisualMatch(personalFiles.dataTable.getRoot(), 'XAT-21082-document-list-empty-folder.png');
  });
});
