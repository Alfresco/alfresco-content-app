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
import { ApiClientFactory, NodesApi, Utils, test, SitesApi, TrashcanApi, APP_ROUTES, TrashPage } from '@alfresco/aca-playwright-shared';

test.describe('Restore from Trash', () => {
  const apiClientFactory = new ApiClientFactory();
  let nodesApi: NodesApi;
  let sitesApi: SitesApi;
  let trashcanApi: TrashcanApi;
  const username = `user-${Utils.random()}`;

  test.beforeAll(async () => {
    try {
      await apiClientFactory.setUpAcaBackend('admin');
      await apiClientFactory.createUser({ username });
      sitesApi = await SitesApi.initialize(username, username);

      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
    } catch (error) {
      console.error(`beforeAll failed : ${Utils.extractErrorMessage(error)}`);
      throw error;
    }
  });

  test.beforeEach(async ({ trashPage, loginPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
    await trashPage.navigate();
  });

  test.describe('successful restore', () => {
    async function restoreNode(trashPage: TrashPage, nodeName: string) {
      await trashPage.dataTable.selectItems(nodeName);
      await trashPage.acaHeader.restoreButton.click();
      await trashPage.snackBar.verifySnackBarActionText(`${nodeName} restored`);
      const action = await trashPage.snackBar.getSnackBarActionText();
      expect(action).toContain('View');
      await expect(trashPage.dataTable.getRowByName(nodeName)).toBeHidden();
    }

    test.describe('[XAT-5109] Restore file', () => {
      const file5109 = `xat-5109-${Utils.random()}.txt`;
      let file5109Id: string;

      test.beforeAll(async () => {
        try {
          file5109Id = (await nodesApi.createFile(file5109)).entry.id;
          await nodesApi.deleteNodes([file5109Id], false);
          await trashcanApi.waitForDeletedNode(file5109Id);
        } catch (error) {
          console.error(`[XAT-5109] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteNodes([file5109Id]);
      });

      test('[XAT-5109] Restore file', async ({ trashPage, personalFiles }) => {
        await restoreNode(trashPage, file5109);
        await personalFiles.navigate();
        expect(await personalFiles.dataTable.isItemPresent(file5109)).toBe(true);
      });
    });

    test.describe('[XAT-5110] Restore folder', () => {
      const folder5110 = `xat-5110-${Utils.random()}`;
      let folder5110Id: string;

      test.beforeAll(async () => {
        try {
          folder5110Id = (await nodesApi.createFolder(folder5110)).entry.id;
          await nodesApi.deleteNodes([folder5110Id], false);
          await trashcanApi.waitForDeletedNode(folder5110Id);
        } catch (error) {
          console.error(`[XAT-5110] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteNodes([folder5110Id]);
      });

      test('[XAT-5110] Restore folder', async ({ trashPage, personalFiles }) => {
        await restoreNode(trashPage, folder5110);
        await personalFiles.navigate();
        expect(await personalFiles.dataTable.isItemPresent(folder5110)).toBe(true);
      });
    });

    test.describe('[XAT-5117] Restore library', () => {
      const site5117 = `xat-5117-${Utils.random()}`;
      let site5117Guid: string;

      test.beforeAll(async () => {
        try {
          site5117Guid = (await sitesApi.createSite(site5117)).entry.guid;
          await sitesApi.deleteSites([site5117], false);
          await trashcanApi.waitForDeletedNode(site5117Guid);
        } catch (error) {
          console.error(`[XAT-5117] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await sitesApi.deleteSites([site5117]);
      });

      test('[XAT-5117] Restore library', async ({ trashPage, myLibrariesPage }) => {
        await restoreNode(trashPage, site5117);
        await myLibrariesPage.navigate();
        expect(await myLibrariesPage.dataTable.isItemPresent(site5117)).toBe(true);
      });
    });

    test.describe('[XAT-5111] Restore multiple items', () => {
      const file5111 = `xat-5111-${Utils.random()}.txt`;
      const folder5111 = `xat-5111-${Utils.random()}`;
      let file5111Id: string;
      let folder5111Id: string;

      test.beforeAll(async () => {
        try {
          file5111Id = (await nodesApi.createFile(file5111)).entry.id;
          folder5111Id = (await nodesApi.createFolder(folder5111)).entry.id;
          await nodesApi.deleteNodes([file5111Id, folder5111Id], false);
          await trashcanApi.waitForDeletedNode(file5111Id);
          await trashcanApi.waitForDeletedNode(folder5111Id);
        } catch (error) {
          console.error(`[XAT-5111] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteNodes([file5111Id, folder5111Id]);
      });

      test('[XAT-5111] Restore multiple items', async ({ trashPage, personalFiles }) => {
        await trashPage.dataTable.selectItems(file5111, folder5111);
        await trashPage.acaHeader.restoreButton.click();
        await trashPage.snackBar.verifySnackBarActionText(`Restore successful`);
        await trashPage.navigate();
        await expect(trashPage.dataTable.getRowByName(file5111)).toBeHidden();
        await expect(trashPage.dataTable.getRowByName(folder5111)).toBeHidden();
        await personalFiles.navigate();
        expect(await personalFiles.dataTable.isItemPresent(file5111)).toBe(true);
        expect(await personalFiles.dataTable.isItemPresent(folder5111)).toBe(true);
      });
    });

    test.describe('[XAT-5112] Restore file - View from notification', () => {
      const file5112 = `xat-5112-${Utils.random()}.txt`;
      let file5112Id: string;

      test.beforeAll(async () => {
        try {
          file5112Id = (await nodesApi.createFile(file5112)).entry.id;
          await nodesApi.deleteNodes([file5112Id], false);
          await trashcanApi.waitForDeletedNode(file5112Id);
        } catch (error) {
          console.error(`[XAT-5112] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteNodes([file5112Id]);
      });

      test('[XAT-5112] Restore file - View from notification', async ({ trashPage, personalFiles }) => {
        await trashPage.dataTable.selectItems(file5112);
        await trashPage.acaHeader.restoreButton.click();
        await trashPage.snackBar.clickSnackBarAction();
        await trashPage.dataTable.spinnerWaitForReload();
        expect(await trashPage.sidenav.isActive('Personal Files')).toBe(true);
        expect(personalFiles.page.url()).toContain(APP_ROUTES.PERSONAL_FILES);
      });
    });
  });

  test.describe('failure to restore', () => {
    test.describe('[XAT-5113] Restore an item when another one with same name already exists on the restore location', () => {
      const parentFolder5113 = `xat-5113-${Utils.random()}`;
      const file5113 = `xat-5113-${Utils.random()}.txt`;
      let parentFolder5113Id: string;
      let deletedFile5113Id: string;

      test.beforeAll(async () => {
        try {
          parentFolder5113Id = (await nodesApi.createFolder(parentFolder5113)).entry.id;
          deletedFile5113Id = (await nodesApi.createFile(file5113, parentFolder5113Id)).entry.id;
          await nodesApi.deleteNodes([deletedFile5113Id], false);
          await trashcanApi.waitForDeletedNode(deletedFile5113Id);
          await nodesApi.createFile(file5113, parentFolder5113Id);
        } catch (error) {
          console.error(`[XAT-5113] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteDeletedNode(deletedFile5113Id);
        await nodesApi.deleteNodes([parentFolder5113Id]);
      });

      test('[XAT-5113] Restore an item when another one with same name already exists on the restore location', async ({ trashPage }) => {
        await trashPage.dataTable.selectItems(file5113);
        await trashPage.acaHeader.restoreButton.click();
        await trashPage.snackBar.verifySnackBarActionText(`Can't restore, ${file5113} already exists`);
      });
    });

    test.describe('[XAT-5114] Restore a file when original location no longer exists', () => {
      const deletedFolder5114 = `xat-5114-${Utils.random()}`;
      const file5114 = `xat-5114-${Utils.random()}.txt`;
      let deletedFolder5114Id: string;
      let file5114Id: string;

      test.beforeAll(async () => {
        try {
          deletedFolder5114Id = (await nodesApi.createFolder(deletedFolder5114)).entry.id;
          file5114Id = (await nodesApi.createFile(file5114, deletedFolder5114Id)).entry.id;
          await nodesApi.deleteNodes([file5114Id, deletedFolder5114Id], false);
          await trashcanApi.waitForDeletedNode(file5114Id);
        } catch (error) {
          console.error(`[XAT-5114] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteDeletedNode(file5114Id);
        await nodesApi.deleteDeletedNode(deletedFolder5114Id);
      });

      test('[XAT-5114] Restore a file when original location no longer exists', async ({ trashPage }) => {
        await trashPage.dataTable.selectItems(file5114);
        await trashPage.acaHeader.restoreButton.click();
        await trashPage.snackBar.verifySnackBarActionText(`Can't restore ${file5114}, the original location no longer exists`);
      });
    });
  });

  test.describe('Notification on partial success', () => {
    test.describe('[XAT-5115] Notification on partial success - one failure', () => {
      const deletedFolder5115 = `xat-5115-${Utils.random()}`;
      const existingFolder5115 = `xat-5115-${Utils.random()}`;
      const fileInDeletedFolder5115 = `xat-5115-${Utils.random()}.txt`;
      const fileInExistingFolder5115 = `xat-5115-${Utils.random()}.txt`;
      let deletedFolder5115Id: string;
      let fileInDeletedFolder5115Id: string;
      let existingFolder5115Id: string;

      test.beforeAll(async () => {
        try {
          deletedFolder5115Id = (await nodesApi.createFolder(deletedFolder5115)).entry.id;
          fileInDeletedFolder5115Id = (await nodesApi.createFile(fileInDeletedFolder5115, deletedFolder5115Id)).entry.id;
          existingFolder5115Id = (await nodesApi.createFolder(existingFolder5115)).entry.id;
          const fileInExistingFolder5115Id = (await nodesApi.createFile(fileInExistingFolder5115, existingFolder5115Id)).entry.id;
          await nodesApi.deleteNodes([fileInDeletedFolder5115Id, deletedFolder5115Id, fileInExistingFolder5115Id], false);
          await trashcanApi.waitForDeletedNode(fileInDeletedFolder5115Id);
          await trashcanApi.waitForDeletedNode(fileInExistingFolder5115Id);
        } catch (error) {
          console.error(`[XAT-5115] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteDeletedNode(fileInDeletedFolder5115Id);
        await nodesApi.deleteDeletedNode(deletedFolder5115Id);
        await nodesApi.deleteNodes([existingFolder5115Id]);
      });

      test('[XAT-5115] Notification on partial success - one failure', async ({ trashPage }) => {
        await trashPage.dataTable.selectItems(fileInDeletedFolder5115, fileInExistingFolder5115);
        await trashPage.acaHeader.restoreButton.click();
        await trashPage.snackBar.verifySnackBarActionText(`Can't restore ${fileInDeletedFolder5115}, the original location no longer exists`);
      });
    });

    test.describe('[XAT-5116] Notification on partial success - multiple failures', () => {
      const deletedFolder5116 = `xat-5116-${Utils.random()}`;
      const existingFolder5116 = `xat-5116-${Utils.random()}`;
      const firstFileInDeletedFolder5116 = `xat-5116-${Utils.random()}.txt`;
      const secondFileInDeletedFolder5116 = `xat-5116-${Utils.random()}.txt`;
      const fileInExistingFolder5116 = `xat-5116-${Utils.random()}.txt`;
      let deletedFolder5116Id: string;
      let firstFileInDeletedFolder5116Id: string;
      let secondFileInDeletedFolder5116Id: string;
      let existingFolder5116Id: string;

      test.beforeAll(async () => {
        try {
          deletedFolder5116Id = (await nodesApi.createFolder(deletedFolder5116)).entry.id;
          firstFileInDeletedFolder5116Id = (await nodesApi.createFile(firstFileInDeletedFolder5116, deletedFolder5116Id)).entry.id;
          secondFileInDeletedFolder5116Id = (await nodesApi.createFile(secondFileInDeletedFolder5116, deletedFolder5116Id)).entry.id;
          existingFolder5116Id = (await nodesApi.createFolder(existingFolder5116)).entry.id;
          const fileInExistingFolder5116Id = (await nodesApi.createFile(fileInExistingFolder5116, existingFolder5116Id)).entry.id;
          await nodesApi.deleteNodes(
            [firstFileInDeletedFolder5116Id, secondFileInDeletedFolder5116Id, deletedFolder5116Id, fileInExistingFolder5116Id],
            false
          );
          await trashcanApi.waitForDeletedNode(firstFileInDeletedFolder5116Id);
          await trashcanApi.waitForDeletedNode(secondFileInDeletedFolder5116Id);
          await trashcanApi.waitForDeletedNode(fileInExistingFolder5116Id);
        } catch (error) {
          console.error(`[XAT-5116] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
          throw error;
        }
      });

      test.afterAll(async () => {
        await nodesApi.deleteDeletedNode(firstFileInDeletedFolder5116Id);
        await nodesApi.deleteDeletedNode(secondFileInDeletedFolder5116Id);
        await nodesApi.deleteDeletedNode(deletedFolder5116Id);
        await nodesApi.deleteNodes([existingFolder5116Id]);
      });

      test('[XAT-5116] Notification on partial success - multiple failures', async ({ trashPage }) => {
        await trashPage.dataTable.selectItems(firstFileInDeletedFolder5116, secondFileInDeletedFolder5116, fileInExistingFolder5116);
        await trashPage.acaHeader.restoreButton.click();
        await trashPage.snackBar.verifySnackBarActionText('2 items not restored because of issues with the restore location');
      });
    });
  });
});
