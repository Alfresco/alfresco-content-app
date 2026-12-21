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

import { DATE_CELL_SELECTOR, expectVisualMatch, NodesApi, SearchApi, test, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { expectEmptyList, expectRowsSortedByName } from '../helpers/data-table';

const RECENT_FILE_PREFIX = 'vr-recent-file';
const RECENT_FILE_NAMES = [`${RECENT_FILE_PREFIX}-a.txt`, `${RECENT_FILE_PREFIX}-b.txt`];

test.describe('Visual Regression - Recent Files', () => {
  test.describe('with items', () => {
    const username = `user-xat-vr-recent-items-${Utils.random()}`;

    let nodesApi: NodesApi;
    let trashcanApi: TrashcanApi;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      const searchApi = await SearchApi.initialize(username, username);

      await nodesApi.createContent({ files: RECENT_FILE_NAMES });
      // Recent Files is backed by search, so wait until the files are indexed.
      await searchApi.waitForNodes(RECENT_FILE_PREFIX, { expect: RECENT_FILE_NAMES.length });
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    });

    test('[XAT-21093] Recent files list - with items', async ({ recentFilesPage }) => {
      await recentFilesPage.navigate();
      await recentFilesPage.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(recentFilesPage, RECENT_FILE_NAMES[0]);
      await expectRowsSortedByName(recentFilesPage.dataTable, RECENT_FILE_NAMES);

      const dataTable = recentFilesPage.dataTable.getRoot();
      await expectVisualMatch(dataTable, 'XAT-21093-recent-files-list-with-items.png', { mask: [dataTable.locator(DATE_CELL_SELECTOR)] });
    });
  });

  test.describe('empty', () => {
    const username = `user-xat-vr-recent-empty-${Utils.random()}`;

    registerVisualRegressionUser(username);

    test('[XAT-21094] Recent files list - empty', async ({ recentFilesPage }) => {
      await recentFilesPage.navigate();
      await recentFilesPage.dataTable.spinnerWaitForReload();
      await expectEmptyList(recentFilesPage.dataTable);

      await expectVisualMatch(recentFilesPage.dataTable.getRoot(), 'XAT-21094-recent-files-list-empty.png');
    });
  });
});
