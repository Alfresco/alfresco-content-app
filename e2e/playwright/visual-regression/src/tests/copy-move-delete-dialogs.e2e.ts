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
import { expectVisualMatch, NodesApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { dialogSurface } from '../helpers/dialog';

const SOURCE_FILE = 'vr-copy-move-file.txt';
const DESTINATION_FOLDERS = ['vr-destination-a', 'vr-destination-b'];
const DELETED_FILE = 'vr-deleted-file.txt';

test.describe('Visual Regression - Copy and Move dialogs', () => {
  const username = `user-xat-vr-copy-move-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    await nodesApi.createContent({ folders: DESTINATION_FOLDERS, files: [SOURCE_FILE] });
  });

  test.beforeEach(async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
    await Utils.reloadPageIfRowNotVisible(personalFiles, SOURCE_FILE);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  for (const { id, action } of [
    { id: 'TBD-D13', action: 'Copy' },
    { id: 'TBD-D14', action: 'Move' }
  ]) {
    test(`[${id}] ${action} dialog - destination folder picker`, async ({ personalFiles }) => {
      await personalFiles.dataTable.rightClickOnItem(SOURCE_FILE);
      await personalFiles.matMenu.clickMenuItem(action);

      const dialog = personalFiles.contentNodeSelector;
      await expect(dialog.getDialogTitle(`${action} '${SOURCE_FILE}' to...`), `${action} dialog title should be shown`).toBeVisible({
        timeout: timeouts.large
      });
      await dialog.spinnerWaitForReload();
      for (const folder of DESTINATION_FOLDERS) {
        await expect(dialog.getRoot().locator('adf-datatable-row', { hasText: folder }), `${folder} should be listed`).toBeVisible();
      }
      await dialog.selectDestination(DESTINATION_FOLDERS[0]);

      await expectVisualMatch(dialogSurface(dialog.getRoot()), `${id}-${action.toLowerCase()}-dialog-destination-picker.png`);
    });
  }
});

test.describe('Visual Regression - Delete confirmation', () => {
  const username = `user-xat-vr-delete-confirm-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    const fileId = (await nodesApi.createFile(DELETED_FILE)).entry.id;
    await nodesApi.deleteNodeById(fileId, false);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[TBD-D15] Permanently delete confirmation dialog', async ({ trashPage }) => {
    await trashPage.navigate();
    await trashPage.dataTable.spinnerWaitForReload();
    await Utils.reloadPageIfRowNotVisible(trashPage, DELETED_FILE);
    await trashPage.dataTable.selectItems(DELETED_FILE);
    await trashPage.acaHeader.permanentlyDeleteButton.click();

    const dialog = trashPage.deleteDialog;
    await expect(dialog.getRoot(), 'permanently delete dialog should be open').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'TBD-D15-permanently-delete-confirmation-dialog.png');
  });
});
