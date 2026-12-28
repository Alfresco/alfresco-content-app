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
import { expectVisualMatch, NodesApi, PersonalFilesPage, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { dialogSurface } from '../helpers/dialog';

const VERSIONED_FILE = 'vr-versioned-file.txt';
const VERSION_COMMENT = 'Visual regression version';
const PERMISSIONS_FOLDER = 'vr-permissions-folder';
const ASPECTS_FOLDER = 'vr-aspects-folder';
const VERSION_DATE_SELECTOR = '.adf-version-list-item-date';
const ASPECT_DIALOG_SELECTOR = 'adf-aspect-list-dialog';
const PERMISSION_LIST_SELECTOR = 'adf-permission-list';
const ADD_PERMISSION_LABEL = 'Add User or Group';
const INHERIT_TOGGLE_LABEL = 'Toggle Inherited Permission';

async function openContextMenuAction(personalFiles: PersonalFilesPage, itemName: string, action: string): Promise<void> {
  await personalFiles.navigate();
  await personalFiles.dataTable.spinnerWaitForReload();
  await Utils.reloadPageIfRowNotVisible(personalFiles, itemName);
  await personalFiles.dataTable.rightClickOnItem(itemName);
  await personalFiles.matMenu.clickMenuItemFromHeaderMenu(action);
}

test.describe('Visual Regression - Versions, permissions and aspects dialogs', () => {
  const username = `user-xat-vr-node-dialogs-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);

    await nodesApi.createContent({ folders: [PERMISSIONS_FOLDER, ASPECTS_FOLDER] });
    const fileId = (await nodesApi.createFile(VERSIONED_FILE)).entry.id;
    await nodesApi.updateNodeContent(fileId, 'first version', true);
    await nodesApi.updateNodeContent(fileId, 'second version', true, VERSION_COMMENT);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-21129] Manage versions dialog - version list', async ({ personalFiles }) => {
    await openContextMenuAction(personalFiles, VERSIONED_FILE, 'Manage Versions');

    const dialog = personalFiles.manageVersionsDialog;
    await dialog.waitForVersionListToLoad();
    await expect(dialog.versionComment('2.0'), 'new version comment should be listed').toHaveText(VERSION_COMMENT);
    await expect(dialog.versionLabel('1.0'), 'initial version should be listed').toBeVisible();

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21129-manage-versions-dialog-version-list.png', {
      mask: [dialog.getRoot().locator(VERSION_DATE_SELECTOR)]
    });
  });

  test('[XAT-21130] Upload new version dialog', async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
    await Utils.reloadPageIfRowNotVisible(personalFiles, VERSIONED_FILE);
    await personalFiles.dataTable.selectItems(VERSIONED_FILE);
    await personalFiles.acaHeader.clickMoreActions();
    const [fileChooser] = await Promise.all([
      personalFiles.page.waitForEvent('filechooser'),
      personalFiles.matMenu.clickMenuItem('Upload New Version')
    ]);
    await fileChooser.setFiles({ name: VERSIONED_FILE, mimeType: 'text/plain', buffer: Buffer.from('third version') });

    const dialog = personalFiles.uploadNewVersionDialog;
    await expect(dialog.uploadButton, 'upload button should be shown').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21130-upload-new-version-dialog.png');
  });

  test('[XAT-21131] Manage permissions page', async ({ personalFiles }) => {
    await openContextMenuAction(personalFiles, PERMISSIONS_FOLDER, 'Permissions');

    const permissionList = personalFiles.page.locator(PERMISSION_LIST_SELECTOR).locator('visible=true').first();
    await expect(personalFiles.infoDrawer.expandedDetailsPermissionsTab, 'permissions tab should be shown').toBeVisible({
      timeout: timeouts.large
    });
    await expect(permissionList.getByRole('button', { name: ADD_PERMISSION_LABEL }), 'add user or group button should be shown').toBeVisible({
      timeout: timeouts.large
    });
    await expect(permissionList.getByRole('switch', { name: INHERIT_TOGGLE_LABEL }), 'inherited permission should be on').toBeChecked();

    await expectVisualMatch(permissionList, 'XAT-21131-manage-permissions-page.png');
  });

  test('[XAT-21132] Edit aspects dialog', async ({ personalFiles }) => {
    await openContextMenuAction(personalFiles, ASPECTS_FOLDER, 'Edit Aspects');

    const dialog = personalFiles.page.locator(ASPECT_DIALOG_SELECTOR);
    await expect(dialog.locator('[data-automation-id="aspect-list-dialog-title"]'), 'aspects dialog title should be shown').toBeVisible({
      timeout: timeouts.large
    });
    await expect(dialog.locator('mat-expansion-panel').first(), 'aspects should be listed').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(dialogSurface(dialog), 'XAT-21132-edit-aspects-dialog.png');
  });
});
