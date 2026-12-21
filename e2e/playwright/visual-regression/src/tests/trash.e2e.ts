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

import { DATE_CELL_SELECTOR, expectVisualMatch, NodesApi, test, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { expectEmptyList, expectRowsSortedByName } from '../helpers/data-table';

const TRASH_FOLDER_NAME = 'vr-trash-folder';
const TRASH_FILE_NAME = 'vr-trash-file.txt';

test.describe('Visual Regression - Trash', () => {
  test.describe('with items', () => {
    const username = `user-xat-vr-trash-items-${Utils.random()}`;

    let trashcanApi: TrashcanApi;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      const nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);

      const folderId = (await nodesApi.createFolder(TRASH_FOLDER_NAME)).entry.id;
      const fileId = (await nodesApi.createFile(TRASH_FILE_NAME)).entry.id;
      await nodesApi.deleteNodes([folderId, fileId], false);
      await trashcanApi.waitForDeletedNode(folderId);
      await trashcanApi.waitForDeletedNode(fileId);
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(undefined, trashcanApi, 'afterAll failed');
    });

    test('[XAT-21101] Trash list - with items', async ({ trashPage }) => {
      await trashPage.navigate();
      await trashPage.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(trashPage, TRASH_FILE_NAME);
      await expectRowsSortedByName(trashPage.dataTable, [TRASH_FOLDER_NAME, TRASH_FILE_NAME]);

      const dataTable = trashPage.dataTable.getRoot();
      await expectVisualMatch(dataTable, 'XAT-21101-trash-list-with-items.png', { mask: [dataTable.locator(DATE_CELL_SELECTOR)] });
    });
  });

  test.describe('empty', () => {
    const username = `user-xat-vr-trash-empty-${Utils.random()}`;

    registerVisualRegressionUser(username);

    test('[XAT-21100] Trash list - empty', async ({ trashPage }) => {
      await trashPage.navigate();
      await trashPage.dataTable.spinnerWaitForReload();
      await expectEmptyList(trashPage.dataTable);

      await expectVisualMatch(trashPage.dataTable.getRoot(), 'XAT-21100-trash-list-empty.png');
    });
  });
});
