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

import { expect, Page } from '@playwright/test';
import { expectVisualMatch, NodesApi, PersonalFilesPage, SharedLinksApi, test, timeouts, TrashcanApi, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { dialogSurface } from '../helpers/dialog';

const NOT_SHARED_FILE = 'vr-share-off.txt';
const SHARED_FILE = 'vr-share-on.txt';
const EXPIRY_FILE = 'vr-share-expiry.txt';
const UPLOAD_FILE = 'vr-upload.txt';
const EXPIRY_DAYS = 7;
const SHARE_MENU_ITEM = /^(Share|Shared Link Settings)$/;
const REMOVE_SHARED_LINK_TITLE = 'Remove this shared link';
const UPLOAD_ROUTE = '**/api/-default-/public/alfresco/versions/1/nodes/*/children*';

async function openShareDialog(personalFiles: PersonalFilesPage, fileName: string): Promise<void> {
  await personalFiles.navigate();
  await personalFiles.dataTable.spinnerWaitForReload();
  await Utils.reloadPageIfRowNotVisible(personalFiles, fileName);
  await personalFiles.dataTable.rightClickOnItem(fileName);
  await personalFiles.page.getByRole('menuitem', { name: SHARE_MENU_ITEM }).click();
  await expect(personalFiles.shareDialog.getRoot(), 'share dialog should be open').toBeVisible({ timeout: timeouts.large });
}

async function uploadFile(page: Page): Promise<void> {
  await page.locator('#app-upload-files').setInputFiles({ name: UPLOAD_FILE, mimeType: 'text/plain', buffer: Buffer.from('visual regression') });
}

test.describe('Visual Regression - Share dialog', () => {
  const username = `user-xat-vr-share-dialog-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    const sharedLinksApi = await SharedLinksApi.initialize(username, username);

    await nodesApi.createContent({ files: [NOT_SHARED_FILE] });
    const sharedId = (await nodesApi.createFile(SHARED_FILE)).entry.id;
    const expiryId = (await nodesApi.createFile(EXPIRY_FILE)).entry.id;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + EXPIRY_DAYS);
    const expiresAt = expiryDate.toISOString().replace('Z', '+0000') as unknown as Date;
    await sharedLinksApi.shareFileById(sharedId);
    await sharedLinksApi.shareFileById(expiryId, expiresAt);
    await sharedLinksApi.waitForFilesToBeShared([sharedId, expiryId]);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-21123] Share dialog - sharing off', async ({ personalFiles }) => {
    await openShareDialog(personalFiles, NOT_SHARED_FILE);
    const dialog = personalFiles.shareDialog;
    await expect
      .poll(() => dialog.isShareToggleChecked(), { message: 'file should be shared before toggling off', timeout: timeouts.large })
      .toBe(true);
    await dialog.shareToggle.click();
    const confirmDialog = personalFiles.confirmDialog;
    await expect(confirmDialog.getDialogTitle(REMOVE_SHARED_LINK_TITLE), 'remove shared link confirmation should be shown').toBeVisible({
      timeout: timeouts.large
    });
    await expectVisualMatch(dialogSurface(confirmDialog.getRoot()), 'XAT-21123-remove-shared-link-confirmation-dialog.png');

    await confirmDialog.okButton.click();
    await expect(confirmDialog.getRoot(), 'confirmation should be closed').toBeHidden();
    await expect.poll(() => dialog.isShareToggleChecked(), { message: 'share toggle should be off' }).toBe(false);

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21123-share-dialog-sharing-off.png');
  });

  test('[XAT-21124] Share dialog - sharing on', async ({ personalFiles }) => {
    await openShareDialog(personalFiles, SHARED_FILE);
    const dialog = personalFiles.shareDialog;
    await expect.poll(() => dialog.isShareToggleChecked(), { message: 'share toggle should be on' }).toBe(true);
    await expect(dialog.url.first(), 'share link should be generated').not.toHaveValue('');

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21124-share-dialog-sharing-on.png', { mask: [dialog.url] });
  });

  test('[XAT-21125] Share dialog - with expiry date', async ({ personalFiles }) => {
    await openShareDialog(personalFiles, EXPIRY_FILE);
    const dialog = personalFiles.shareDialog;
    await expect.poll(() => dialog.isExpireToggleEnabled(), { message: 'expiry toggle should be on' }).toBe(true);
    await expect(dialog.expireInput, 'expiry date should be set').not.toHaveValue('');

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'XAT-21125-share-dialog-with-expiry-date.png', {
      mask: [dialog.url, dialog.expireInput]
    });
  });
});

test.describe('Visual Regression - Upload progress panel', () => {
  const username = `user-xat-vr-upload-panel-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
  });

  test.beforeEach(async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
  });

  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-21126] Upload progress panel - in progress', async ({ personalFiles, page }) => {
    await page.route(UPLOAD_ROUTE, (route) => (route.request().method() === 'POST' ? new Promise<void>(() => undefined) : route.fallback()));
    await uploadFile(page);

    const panel = personalFiles.uploadDialog;
    await expect(panel.getRoot().locator('[data-automation-id="cancel-upload-progress"]'), 'upload should be in progress').toBeVisible({
      timeout: timeouts.large
    });

    await expectVisualMatch(panel.getRoot().locator('.adf-upload-dialog'), 'XAT-21126-upload-progress-panel-in-progress.png', {
      mask: [panel.getRoot().locator('.adf-file-uploading-row__status')]
    });
  });

  test('[XAT-21127] Upload progress panel - completed', async ({ personalFiles, page }) => {
    await uploadFile(page);

    const panel = personalFiles.uploadDialog;
    await expect(panel.getRoot().locator('.adf-file-uploading-row__status--done'), 'upload should be completed').toBeVisible({
      timeout: timeouts.large
    });

    await expectVisualMatch(panel.getRoot().locator('.adf-upload-dialog'), 'XAT-21127-upload-progress-panel-completed.png');
  });

  test('[XAT-21128] Upload progress panel - failed', async ({ personalFiles, page }) => {
    await page.route(UPLOAD_ROUTE, (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 500, body: '{}' }) : route.fallback()));
    await uploadFile(page);

    const panel = personalFiles.uploadDialog;
    await expect(panel.getRoot().locator('.adf-file-uploading-row__status--error'), 'upload should fail').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(panel.getRoot().locator('.adf-upload-dialog'), 'XAT-21128-upload-progress-panel-failed.png');
  });
});
