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
import { DATE_CELL_SELECTOR, expectVisualMatch, NodesApi, SITE_VISIBILITY, SitesApi, test, timeouts, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { expectEmptyList, sortRowsByName } from '../helpers/data-table';

const LIBRARY_TITLE = 'vr-library';
const LIBRARY_DESCRIPTION = 'Visual regression library';
const LIBRARY_FOLDER_NAME = 'vr-library-folder';
const LIBRARY_FILE_NAME = 'vr-library-file.txt';

test.describe('Visual Regression - Library details', () => {
  test.describe('with items', () => {
    const username = `user-xat-vr-library-items-${Utils.random()}`;
    const siteId = `vr-library-items-${Utils.random()}`;

    let sitesApi: SitesApi;
    let docLibId: string;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      sitesApi = await SitesApi.initialize(username, username);
      const nodesApi = await NodesApi.initialize(username, username);

      await sitesApi.createSite(LIBRARY_TITLE, SITE_VISIBILITY.PUBLIC, LIBRARY_DESCRIPTION, siteId);
      docLibId = await sitesApi.getDocLibId(siteId);
      await nodesApi.createContent({ folders: [LIBRARY_FOLDER_NAME], files: [LIBRARY_FILE_NAME] }, '/', docLibId);
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(undefined, undefined, 'afterAll failed', sitesApi, [siteId]);
    });

    test('[XAT-21103] Library file list - with items', async ({ myLibrariesPage }) => {
      await myLibrariesPage.navigate({ remoteUrl: `#/libraries/${docLibId}` });
      await myLibrariesPage.dataTable.spinnerWaitForReload();
      await sortRowsByName(myLibrariesPage.dataTable, [LIBRARY_FOLDER_NAME, LIBRARY_FILE_NAME]);

      const dataTable = myLibrariesPage.dataTable.getRoot();
      await expectVisualMatch(dataTable, 'XAT-21103-library-file-list-with-items.png', { mask: [dataTable.locator(DATE_CELL_SELECTOR)] });
    });

    test('[XAT-21104] Library details panel - properties', async ({ myLibrariesPage }) => {
      await myLibrariesPage.navigate();
      await myLibrariesPage.dataTable.spinnerWaitForReload();
      await Utils.reloadPageIfRowNotVisible(myLibrariesPage, LIBRARY_TITLE);
      await myLibrariesPage.dataTable.getRowByName(LIBRARY_TITLE).click();
      await myLibrariesPage.acaHeader.viewDetails.click();

      const details = myLibrariesPage.libraryDetails;
      await expect(details.infoDrawerPanel, 'library details panel should be open').toBeVisible({ timeout: timeouts.large });
      await expect(details.nameField, 'library name should be loaded').toHaveValue(LIBRARY_TITLE);
      await expect(details.descriptionField, 'library description should be loaded').toHaveValue(LIBRARY_DESCRIPTION);

      await expectVisualMatch(details.infoDrawerPanel, 'XAT-21104-library-details-panel-properties.png', { mask: [details.idField] });
    });
  });

  test.describe('empty', () => {
    const username = `user-xat-vr-library-empty-${Utils.random()}`;
    const siteId = `vr-library-empty-${Utils.random()}`;

    let sitesApi: SitesApi;
    let docLibId: string;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      sitesApi = await SitesApi.initialize(username, username);
      await sitesApi.createSite(LIBRARY_TITLE, SITE_VISIBILITY.PUBLIC, LIBRARY_DESCRIPTION, siteId);
      docLibId = await sitesApi.getDocLibId(siteId);
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(undefined, undefined, 'afterAll failed', sitesApi, [siteId]);
    });

    test('[XAT-21105] Library file list - empty', async ({ myLibrariesPage }) => {
      await myLibrariesPage.navigate({ remoteUrl: `#/libraries/${docLibId}` });
      await myLibrariesPage.dataTable.spinnerWaitForReload();
      await expectEmptyList(myLibrariesPage.dataTable);

      await expectVisualMatch(myLibrariesPage.dataTable.getRoot(), 'XAT-21105-library-file-list-empty.png');
    });
  });
});
