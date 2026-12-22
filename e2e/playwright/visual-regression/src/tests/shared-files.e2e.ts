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
import { DATE_CELL_SELECTOR, expectVisualMatch, NodesApi, SharedLinksApi, test, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { expectEmptyList, sortRowsByName } from '../helpers/data-table';

const SHARED_FILE_NAMES = ['vr-shared-file-a.txt', 'vr-shared-file-b.txt'];

test.describe('Visual Regression - Shared Files', () => {
  test.describe('with items', () => {
    const username = `user-xat-vr-shared-items-${Utils.random()}`;

    let nodesApi: NodesApi;
    let trashcanApi: TrashcanApi;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      const sharedLinksApi = await SharedLinksApi.initialize(username, username);

      const fileIds = (await nodesApi.createFiles(SHARED_FILE_NAMES)).list.entries.map(({ entry }) => entry.id);
      const sharedLinks = await sharedLinksApi.shareFilesByIds(fileIds);
      expect(sharedLinks, 'all files should be shared').toHaveLength(fileIds.length);
      await sharedLinksApi.waitForFilesToBeShared(fileIds);
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    });

    test('[XAT-21099] Shared files list - with items', async ({ sharedPage }) => {
      await sharedPage.navigate();
      await sharedPage.dataTable.spinnerWaitForReload();
      await sortRowsByName(sharedPage.dataTable, SHARED_FILE_NAMES);

      const dataTable = sharedPage.dataTable.getRoot();
      await expectVisualMatch(dataTable, 'XAT-21099-shared-files-list-with-items.png', { mask: [dataTable.locator(DATE_CELL_SELECTOR)] });
    });
  });

  test.describe('empty', () => {
    const username = `user-xat-vr-shared-empty-${Utils.random()}`;

    registerVisualRegressionUser(username);

    test('[XAT-21102] Shared files list - empty', async ({ sharedPage }) => {
      await sharedPage.navigate();
      await sharedPage.dataTable.spinnerWaitForReload();
      await expectEmptyList(sharedPage.dataTable);

      await expectVisualMatch(sharedPage.dataTable.getRoot(), 'XAT-21102-shared-files-list-empty.png');
    });
  });
});
