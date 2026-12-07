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
import { ApiClientFactory, NodesApi, RulesApi, test, TEST_FILES, TrashcanApi, UploadApi, Utils } from '@alfresco/aca-playwright-shared';

test.use({ launchOptions: { slowMo: 500 } });

test.describe('Folder Rules Actions', () => {
  const apiClientFactory = new ApiClientFactory();
  const username = `user-e2e-${Utils.random()}`;
  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let rulesApi: RulesApi;
  let uploadApi: UploadApi;

  test.beforeAll(async () => {
    try {
      await apiClientFactory.setUpAcaBackend('admin');
      await apiClientFactory.createUser({ username });
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      rulesApi = await RulesApi.initialize(username, username);
      uploadApi = await UploadApi.initialize(username, username);
    } catch (error) {
      const errorMessage = `beforeAll failed : ${Utils.extractErrorMessage(error)}`;
      console.error(errorMessage);
      throw new Error(errorMessage);
    }
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test.describe('[XAT-21039] - Folder Rules Actions - Can create a folder rule with Add aspect action', () => {
    const addAspectFolderName = `folder-add-aspect-${Utils.random()}`;
    const addAspectFileName = `file-add-aspect-${Utils.random()}.docx`;
    const addAspectRuleName = `rule-add-aspect-${Utils.random()}`;
    const addAspectTranslatableAspect = { id: 'cm:translatable', title: 'Translatable' };
    let addAspectFolderId: string;

    test.beforeAll(async () => {
      addAspectFolderId = (await nodesApi.createFolder(addAspectFolderName)).entry.id;
      const addAspectRule = await rulesApi.createRule(addAspectFolderId, {
        name: addAspectRuleName,
        isEnabled: true,
        triggers: ['inbound'],
        actions: [{ actionDefinitionId: 'add-features', params: { 'aspect-name': addAspectTranslatableAspect.id } }]
      });
      expect(addAspectRule.id, `Rule ${addAspectRuleName} was not created`).toBeTruthy();

      await uploadApi.uploadFile(TEST_FILES.DOCX.path, addAspectFileName, addAspectFolderId);
    });

    test('[XAT-21039] Can create a folder rule with Add aspect action', async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${addAspectFolderId}` });
      await personalFiles.dataTable.selectItems(addAspectFileName);
      await personalFiles.acaHeader.viewDetails.click();
      await expect(personalFiles.infoDrawer.infoDrawerPanel).toBeVisible();
      await personalFiles.infoDrawer.getMetadataGroup(addAspectTranslatableAspect.title).scrollIntoViewIfNeeded();

      await expect(personalFiles.infoDrawer.getMetadataGroup(addAspectTranslatableAspect.title)).toBeVisible();
    });
  });

  test.describe('[XAT-21040] - Folder Rules Actions - Can create a folder rule with Add simple workflow action', () => {
    const simpleWorkflowFolderName = `folder-simple-workflow-${Utils.random()}`;
    const simpleWorkflowApproveFolderName = `folder-simple-workflow-approve-${Utils.random()}`;
    const simpleWorkflowFileName = `file-simple-workflow-${Utils.random()}.txt`;
    const simpleWorkflowRuleName = `rule-simple-workflow-${Utils.random()}`;
    const simpleWorkflowApproveStep = `approve-step-${Utils.random()}`;
    const simpleWorkflowAspect = { id: 'app:simpleworkflow', title: 'Workflow', approveStepProperty: 'app:approveStep' };
    let simpleWorkflowFolderId: string;
    let simpleWorkflowApproveFolderId: string;
    let simpleWorkflowFileId: string;

    test.beforeAll(async () => {
      simpleWorkflowFolderId = (await nodesApi.createFolder(simpleWorkflowFolderName)).entry.id;
      simpleWorkflowApproveFolderId = (await nodesApi.createFolder(simpleWorkflowApproveFolderName)).entry.id;
      const simpleWorkflowRule = await rulesApi.createRule(simpleWorkflowFolderId, {
        name: simpleWorkflowRuleName,
        isEnabled: true,
        triggers: ['inbound'],
        actions: [
          {
            actionDefinitionId: 'simple-workflow',
            params: {
              'approve-step': simpleWorkflowApproveStep,
              'approve-folder': simpleWorkflowApproveFolderId,
              'approve-move': true
            }
          }
        ]
      });
      expect(simpleWorkflowRule.id, `Rule ${simpleWorkflowRuleName} was not created`).toBeTruthy();

      simpleWorkflowFileId = (await uploadApi.uploadFile(TEST_FILES.TXT.path, simpleWorkflowFileName, simpleWorkflowFolderId)).entry.id;
      const simpleWorkflowFile = await nodesApi.getNodeById(simpleWorkflowFileId, { include: ['aspectNames'] });
      expect(simpleWorkflowFile.entry.aspectNames, `Rule ${simpleWorkflowRuleName} was not applied`).toContain(simpleWorkflowAspect.id);
    });

    test('[XAT-21040] Can create a folder rule with Add simple workflow action', async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${simpleWorkflowFolderId}`, waitUntil: 'networkidle' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(simpleWorkflowFolderName);
      await expect(personalFiles.dataTable.getRowByName(simpleWorkflowFileName)).toBeVisible();

      await personalFiles.dataTable.selectItems(simpleWorkflowFileName);
      await personalFiles.acaHeader.viewDetails.click();
      await expect(personalFiles.infoDrawer.infoDrawerPanel).toBeVisible();
      await personalFiles.infoDrawer.getMetadataGroup(simpleWorkflowAspect.title).scrollIntoViewIfNeeded();
      await expect(personalFiles.infoDrawer.getMetadataGroup(simpleWorkflowAspect.title)).toBeVisible();
      await personalFiles.infoDrawer.expandMetadataGroup(simpleWorkflowAspect.title);
      await expect(personalFiles.infoDrawer.getMetadataPropertyValue(simpleWorkflowAspect.approveStepProperty)).toHaveValue(
        simpleWorkflowApproveStep
      );

      await rulesApi.executeAction('accept-simpleworkflow', simpleWorkflowFileId);
      await expect.poll(async () => (await nodesApi.getNodeById(simpleWorkflowFileId)).entry.parentId).toBe(simpleWorkflowApproveFolderId);

      await personalFiles.navigate({ remoteUrl: `#/personal-files/${simpleWorkflowApproveFolderId}`, waitUntil: 'networkidle' });
      await personalFiles.page.reload({ waitUntil: 'load' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(simpleWorkflowApproveFolderName);
      await expect(personalFiles.dataTable.getRowByName(simpleWorkflowFileName)).toBeVisible();
    });
  });
});
