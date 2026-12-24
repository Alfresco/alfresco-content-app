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
import { DATE_CELL_SELECTOR, expectVisualMatch, NodesApi, SearchApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { expectRowOrder } from '../helpers/data-table';

const SEARCH_TERM = 'vrsearchresult';
const SEARCH_FILE_NAMES = [`${SEARCH_TERM}-a.txt`, `${SEARCH_TERM}-b.txt`];
const NO_RESULTS_TERM = 'vrnoresultsterm';
const LOCATION_SELECTOR = '.aca-result-location';

test.describe('Visual Regression - Search results', () => {
  test.describe('with items', () => {
    const username = `user-xat-vr-search-results-${Utils.random()}`;

    let nodesApi: NodesApi;
    let trashcanApi: TrashcanApi;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      const searchApi = await SearchApi.initialize(username, username);

      await nodesApi.createFiles(SEARCH_FILE_NAMES);
      await searchApi.waitForNodes(SEARCH_TERM, { expect: SEARCH_FILE_NAMES.length });
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    });

    test.beforeEach(async ({ searchPage }) => {
      await searchPage.searchWithin(SEARCH_TERM, 'files');
      await expect(searchPage.dataTable.getRowLocator, 'all files should be found').toHaveCount(SEARCH_FILE_NAMES.length, {
        timeout: timeouts.large
      });
    });

    test('[XAT-21106] Search results list - with items', async ({ searchPage }) => {
      await searchPage.searchSortingPicker.sortBy('Filename', 'asc');
      await expectRowOrder(searchPage.dataTable, SEARCH_FILE_NAMES);

      const dataTable = searchPage.dataTable.getRoot();
      await expectVisualMatch(dataTable, 'XAT-21106-search-results-list-with-items.png', {
        mask: [dataTable.locator(DATE_CELL_SELECTOR), dataTable.locator(LOCATION_SELECTOR)]
      });
    });

    test('[XAT-21107] Search filter chips - default', async ({ searchPage }) => {
      await expect(searchPage.searchFilters.categoriesFilter, 'filter chips should be loaded').toBeVisible();

      await expectVisualMatch(searchPage.searchFilters.getRoot(), 'XAT-21107-search-filter-chips-default.png');
    });
  });

  test.describe('no results', () => {
    const username = `user-xat-vr-search-no-results-${Utils.random()}`;

    registerVisualRegressionUser(username);

    test('[XAT-21108] Search results list - no results', async ({ searchPage }) => {
      await searchPage.searchWithin(NO_RESULTS_TERM, 'files');
      await expect(searchPage.dataTable.emptySearchText, 'no results message should be shown').toBeVisible({ timeout: timeouts.large });
      await expect(searchPage.dataTable.getRowLocator, 'list should have no rows').toHaveCount(0);

      await expectVisualMatch(searchPage.dataTable.getRoot(), 'XAT-21108-search-results-list-no-results.png');
    });
  });
});
