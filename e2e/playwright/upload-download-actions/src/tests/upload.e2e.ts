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
import { readFileSync } from 'fs';
import { ApiClientFactory, Utils, test, NodesApi, TEST_FILES, PersonalFilesPage } from '@alfresco/aca-playwright-shared';

test.describe('Upload files', () => {
  let nodesApi: NodesApi;

  const random = Utils.random();
  const username = `user-${Date.now()}-${random}`;

  test.beforeAll(async () => {
    try {
      const apiClientFactory = new ApiClientFactory();
      await apiClientFactory.setUpAcaBackend('admin');
      await apiClientFactory.createUser({ username });
      await apiClientFactory.waitForUser(username);
      nodesApi = await NodesApi.initialize(username, username);
    } catch (error) {
      console.error(`beforeAll failed : ${Utils.extractErrorMessage(error)}`);
      throw error;
    }
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
  });

  async function uploadFile(personalFiles: PersonalFilesPage, fileName: string): Promise<void> {
    const fileChooserPromise = personalFiles.page.waitForEvent('filechooser');
    await personalFiles.acaHeader.uploadButton.click();
    await personalFiles.acaHeader.uploadFileButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({ name: fileName, mimeType: 'image/jpeg', buffer: readFileSync(TEST_FILES.JPG_FILE.path) });
  }

  test.describe('[XAT-5279] Upload a file / multiple files', () => {
    const folder5279 = `xat-5279-${Utils.random()}`;
    const file5279 = `xat-5279-${Utils.random()}.jpg`;
    let folder5279Id: string;

    test.beforeAll(async () => {
      try {
        folder5279Id = (await nodesApi.createFolder(folder5279)).entry.id;
      } catch (error) {
        console.error(`[XAT-5279] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
        throw error;
      }
    });

    test.afterAll(async () => {
      await nodesApi.deleteNodes([folder5279Id]);
    });

    test('[XAT-5279] Upload a file / multiple files', async ({ personalFiles }) => {
      await personalFiles.dataTable.performClickFolderOrFileToOpen(folder5279);
      await uploadFile(personalFiles, file5279);
      await expect(personalFiles.dataTable.getRowByName(file5279), 'Uploaded file was not visible in data table').toBeVisible();
    });
  });

  test.describe('[XAT-17778] The upload dialog can be closed', () => {
    const folder17778 = `xat-17778-${Utils.random()}`;
    const file17778 = `xat-17778-${Utils.random()}.jpg`;
    let folder17778Id: string;

    test.beforeAll(async () => {
      try {
        folder17778Id = (await nodesApi.createFolder(folder17778)).entry.id;
      } catch (error) {
        console.error(`[XAT-17778] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
        throw error;
      }
    });

    test.beforeEach(async ({ personalFiles }) => {
      await personalFiles.dataTable.performClickFolderOrFileToOpen(folder17778);
      await uploadFile(personalFiles, file17778);
      await expect(personalFiles.dataTable.getRowByName(file17778), 'Uploaded file was not visible in data table').toBeVisible();
    });

    test.afterAll(async () => {
      await nodesApi.deleteNodes([folder17778Id]);
    });

    test('[XAT-17778] The upload dialog can be closed', async ({ personalFiles }) => {
      await expect(personalFiles.uploadDialog.closeButton, 'Close button was not visible').toBeVisible();
      await personalFiles.uploadDialog.closeButton.click();
      await expect(personalFiles.uploadDialog.uploadDialogContent, 'Upload Dialog was visible').toBeHidden();
    });
  });

  test.describe('[XAT-17779] The upload dialog can be minimized and maximized', () => {
    const folder17779 = `xat-17779-${Utils.random()}`;
    const file17779 = `xat-17779-${Utils.random()}.jpg`;
    let folder17779Id: string;

    test.beforeAll(async () => {
      try {
        folder17779Id = (await nodesApi.createFolder(folder17779)).entry.id;
      } catch (error) {
        console.error(`[XAT-17779] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
        throw error;
      }
    });

    test.beforeEach(async ({ personalFiles }) => {
      await personalFiles.dataTable.performClickFolderOrFileToOpen(folder17779);
      await uploadFile(personalFiles, file17779);
      await expect(personalFiles.dataTable.getRowByName(file17779), 'Uploaded file was not visible in data table').toBeVisible();
    });

    test.afterAll(async () => {
      await nodesApi.deleteNodes([folder17779Id]);
    });

    test('[XAT-17779] The upload dialog can be minimized and maximized', async ({ personalFiles }) => {
      await personalFiles.uploadDialog.minimizeButton.click();
      await expect(personalFiles.uploadDialog.uploadDialogMinimized, 'Upload Dialog was not minimized').toBeVisible();
      await personalFiles.uploadDialog.minimizeButton.click();
      await expect(personalFiles.uploadDialog.uploadDialogContent, 'Upload Dialog was not maximized').toBeVisible();
    });
  });

  test.describe('[XAT-5278] Upload history is expunged on browser refresh / close tab / close browser / log out', () => {
    const folder5278 = `xat-5278-${Utils.random()}`;
    const file5278 = `xat-5278-${Utils.random()}.jpg`;
    let folder5278Id: string;

    test.beforeAll(async () => {
      try {
        folder5278Id = (await nodesApi.createFolder(folder5278)).entry.id;
      } catch (error) {
        console.error(`[XAT-5278] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
        throw error;
      }
    });

    test.beforeEach(async ({ personalFiles }) => {
      await personalFiles.dataTable.performClickFolderOrFileToOpen(folder5278);
      await uploadFile(personalFiles, file5278);
      await expect(personalFiles.dataTable.getRowByName(file5278), 'Uploaded file was not visible in data table').toBeVisible();
    });

    test.afterAll(async () => {
      await nodesApi.deleteNodes([folder5278Id]);
    });

    test('[XAT-5278] Upload history is expunged on browser refresh / close tab / close browser / log out', async ({ personalFiles, loginPage }) => {
      await loginPage.logoutUser();
      await expect(loginPage.username, 'User name was not visible').toBeVisible();
      await loginPage.loginUser({ username, password: username });
      await expect(personalFiles.acaHeader.uploadButton, 'Upload button in Personal Files was not visible').toBeVisible();
    });
  });

  test.describe('[XAT-17777] Upload dialog remains fixed in the browser when user performs other actions in parallel', () => {
    const folder17777 = `xat-17777-${Utils.random()}`;
    const file17777 = `xat-17777-${Utils.random()}.jpg`;
    let folder17777Id: string;

    test.beforeAll(async () => {
      try {
        folder17777Id = (await nodesApi.createFolder(folder17777)).entry.id;
      } catch (error) {
        console.error(`[XAT-17777] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
        throw error;
      }
    });

    test.beforeEach(async ({ personalFiles }) => {
      await personalFiles.dataTable.performClickFolderOrFileToOpen(folder17777);
      await uploadFile(personalFiles, file17777);
      await expect(personalFiles.dataTable.getRowByName(file17777), 'Uploaded file was not visible in data table').toBeVisible();
    });

    test.afterAll(async () => {
      await nodesApi.deleteNodes([folder17777Id]);
    });

    test('[XAT-17777] Upload dialog remains fixed in the browser when user performs other actions in parallel', async ({
      personalFiles,
      myLibrariesPage
    }) => {
      await myLibrariesPage.navigate();
      await expect(personalFiles.uploadDialog.uploadDialogContent, 'Upload Dialog was not visible').toBeVisible();
    });
  });
});
