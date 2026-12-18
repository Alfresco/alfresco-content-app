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
import { ApiClientFactory, NodesApi, RulesApi, test, TEST_FILES, timeouts, TrashcanApi, UploadApi, Utils } from '@alfresco/aca-playwright-shared';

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

  test.describe('[XAT-21039] - Folder Rules Actions - Folder rule with Add aspect action adds the aspect to an uploaded file', () => {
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

    test('[XAT-21039] Folder rule with Add aspect action adds the aspect to an uploaded file', async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${addAspectFolderId}` });
      await personalFiles.dataTable.selectItems(addAspectFileName);
      await personalFiles.acaHeader.viewDetails.click();
      await expect(personalFiles.infoDrawer.infoDrawerPanel).toBeVisible();
      await personalFiles.infoDrawer.getMetadataGroup(addAspectTranslatableAspect.title).scrollIntoViewIfNeeded();

      await expect(personalFiles.infoDrawer.getMetadataGroup(addAspectTranslatableAspect.title)).toBeVisible();
    });
  });

  test.describe('[XAT-21040] - Folder Rules Actions - Folder rule with Add simple workflow action moves an approved file to the approve folder', () => {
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

    test('[XAT-21040] Folder rule with Add simple workflow action moves an approved file to the approve folder', async ({ personalFiles }) => {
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

  test.describe('[XAT-21043] - Folder Rules Actions - Folder rule with Check in action creates a new file version with the rule comment', () => {
    const random21043 = Utils.random();
    const checkInFolderName21043 = `folder-check-in-xat-21043-${random21043}`;
    const checkInFileBaseName21043 = `file-check-in-xat-21043-${random21043}`;
    const checkInFileName21043 = `${checkInFileBaseName21043}.docx`;
    const checkInWorkingCopyName21043 = `${checkInFileBaseName21043} (Working Copy).docx`;
    const checkInRuleName21043 = `rule-check-in-xat-21043-${random21043}`;
    const checkInVersionComment21043 = `check-in-comment-xat-21043-${random21043}`;
    const checkInVersionLabel21043 = '2.0';
    let checkInFolderId21043: string;
    let checkInFileId21043: string;

    test.beforeAll(async () => {
      checkInFolderId21043 = (await nodesApi.createFolder(checkInFolderName21043)).entry.id;
      checkInFileId21043 = (await uploadApi.uploadFile(TEST_FILES.DOCX.path, checkInFileName21043, checkInFolderId21043)).entry.id;
      const checkInRule21043 = await rulesApi.createRule(checkInFolderId21043, {
        name: checkInRuleName21043,
        isEnabled: true,
        triggers: ['inbound'],
        actions: [{ actionDefinitionId: 'check-in', params: { description: checkInVersionComment21043, minorChange: false } }]
      });
      expect(checkInRule21043.id, `Rule ${checkInRuleName21043} was not created`).toBeTruthy();

      await nodesApi.checkoutNodes([checkInFileId21043]);
      await expect
        .poll(async () => nodesApi.getNodeProperty(checkInFileId21043, 'cm:versionLabel'), {
          message: `Rule ${checkInRuleName21043} was not applied`
        })
        .toBe(checkInVersionLabel21043);
    });

    test.afterAll(async () => {
      if (await nodesApi.isFileCheckedOutWithRetry(checkInFileId21043, false)) {
        await nodesApi.cancelCheckout([checkInFileId21043]);
      }
    });

    test('[XAT-21043] Folder rule with Check in action creates a new file version with the rule comment', async ({
      personalFiles,
      versionManager
    }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${checkInFolderId21043}`, waitUntil: 'networkidle' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(checkInFolderName21043);
      await expect(personalFiles.dataTable.getRowByName(checkInFileName21043)).toBeVisible();
      await expect(personalFiles.dataTable.getRowByName(checkInWorkingCopyName21043)).toBeHidden();

      await versionManager.openManageVersionsFromList(checkInFileName21043);
      await expect(personalFiles.manageVersionsDialog.versionLabel(checkInVersionLabel21043)).toBeVisible();
      await expect(personalFiles.manageVersionsDialog.versionComment(checkInVersionLabel21043)).toHaveText(checkInVersionComment21043);
    });
  });

  test.describe('[XAT-21044] - Folder Rules Actions - Folder rule with Check out action creates a locked working copy of an uploaded file', () => {
    const random21044 = Utils.random();
    const checkOutFolderName21044 = `folder-check-out-xat-21044-${random21044}`;
    const checkOutFileBaseName21044 = `file-check-out-xat-21044-${random21044}`;
    const checkOutFileName21044 = `${checkOutFileBaseName21044}.docx`;
    const checkOutWorkingCopyName21044 = `${checkOutFileBaseName21044} (Working Copy).docx`;
    const checkOutRuleName21044 = `rule-check-out-xat-21044-${random21044}`;
    let checkOutFolderId21044: string;
    let checkOutFileId21044: string;

    test.beforeAll(async () => {
      checkOutFolderId21044 = (await nodesApi.createFolder(checkOutFolderName21044)).entry.id;
      const checkOutRule21044 = await rulesApi.createRule(checkOutFolderId21044, {
        name: checkOutRuleName21044,
        isEnabled: true,
        triggers: ['inbound'],
        actions: [{ actionDefinitionId: 'check-out' }]
      });
      expect(checkOutRule21044.id, `Rule ${checkOutRuleName21044} was not created`).toBeTruthy();

      checkOutFileId21044 = (await uploadApi.uploadFile(TEST_FILES.DOCX.path, checkOutFileName21044, checkOutFolderId21044)).entry.id;
      expect(await nodesApi.isFileCheckedOutWithRetry(checkOutFileId21044, true), `Rule ${checkOutRuleName21044} was not applied`).toBe(true);
    });

    test.afterAll(async () => {
      await nodesApi.cancelCheckout([checkOutFileId21044]);
    });

    test('[XAT-21044] Folder rule with Check out action creates a locked working copy of an uploaded file', async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${checkOutFolderId21044}`, waitUntil: 'networkidle' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(checkOutFolderName21044);
      await expect(personalFiles.dataTable.getRowByName(checkOutWorkingCopyName21044)).toBeVisible();
      await expect(personalFiles.dataTable.getRowByName(checkOutFileName21044)).toBeHidden();

      await expect(personalFiles.dataTable.getRowByName(checkOutWorkingCopyName21044).locator(personalFiles.dataTable.lockOwner)).toContainText(
        username
      );
    });
  });

  test.describe('[XAT-21045] - Folder Rules Actions - Folder rule with Copy action copies an uploaded file to the destination folder', () => {
    const random21045 = Utils.random();
    const copyFolderName21045 = `folder-copy-xat-21045-${random21045}`;
    const copyDestinationFolderName21045 = `folder-copy-destination-xat-21045-${random21045}`;
    const copyFileName21045 = `file-copy-xat-21045-${random21045}.docx`;
    const copyRuleName21045 = `rule-copy-xat-21045-${random21045}`;
    let copyFolderId21045: string;
    let copyDestinationFolderId21045: string;

    test.beforeAll(async () => {
      copyFolderId21045 = (await nodesApi.createFolder(copyFolderName21045)).entry.id;
      copyDestinationFolderId21045 = (await nodesApi.createFolder(copyDestinationFolderName21045)).entry.id;
      const copyRule21045 = await rulesApi.createRule(copyFolderId21045, {
        name: copyRuleName21045,
        isEnabled: true,
        triggers: ['inbound'],
        actions: [{ actionDefinitionId: 'copy', params: { 'destination-folder': copyDestinationFolderId21045 } }]
      });
      expect(copyRule21045.id, `Rule ${copyRuleName21045} was not created`).toBeTruthy();

      await uploadApi.uploadFile(TEST_FILES.DOCX.path, copyFileName21045, copyFolderId21045);
      await expect
        .poll(async () => nodesApi.getNodeIdFromParent(copyFileName21045, copyDestinationFolderId21045), {
          message: `Rule ${copyRuleName21045} was not applied`
        })
        .toBeTruthy();
    });

    test('[XAT-21045] Folder rule with Copy action copies an uploaded file to the destination folder', async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${copyFolderId21045}`, waitUntil: 'networkidle' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(copyFolderName21045);
      await expect(personalFiles.dataTable.getRowByName(copyFileName21045)).toBeVisible();

      await personalFiles.navigate({ remoteUrl: `#/personal-files/${copyDestinationFolderId21045}`, waitUntil: 'networkidle' });
      await personalFiles.page.reload({ waitUntil: 'load' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(copyDestinationFolderName21045);
      await expect(personalFiles.dataTable.getRowByName(copyFileName21045)).toBeVisible();
    });
  });

  test.describe('[XAT-21046] - Folder Rules Actions - Folder rule with Execute script action renames an existing file when rules are executed via API', () => {
    const random21046 = Utils.random();
    const executeScriptFolderName21046 = `folder-execute-script-xat-21046-${random21046}`;
    const executeScriptFileName21046 = `file-execute-script-xat-21046-${random21046}.docx`;
    const executeScriptRenamedFileName21046 = `file-execute-script-renamed-xat-21046-${random21046}.docx`;
    const executeScriptName21046 = `script-execute-script-xat-21046-${random21046}.js`;
    const executeScriptRuleName21046 = `rule-execute-script-xat-21046-${random21046}`;
    let adminNodesApi21046: NodesApi;
    let executeScriptFolderId21046: string;
    let executeScriptFileId21046: string;
    let executeScriptId21046: string;

    test.beforeAll(async () => {
      adminNodesApi21046 = await NodesApi.initialize('admin');
      const scriptsFolderId21046 = await adminNodesApi21046.getScriptsFolderId();
      expect(scriptsFolderId21046, 'Data Dictionary Scripts folder was not found').toBeTruthy();
      executeScriptId21046 = (await adminNodesApi21046.createFile(executeScriptName21046, scriptsFolderId21046)).entry.id;
      await adminNodesApi21046.updateNodeContent(executeScriptId21046, `document.name = '${executeScriptRenamedFileName21046}';`);

      executeScriptFolderId21046 = (await nodesApi.createFolder(executeScriptFolderName21046)).entry.id;
      executeScriptFileId21046 = (await uploadApi.uploadFile(TEST_FILES.DOCX.path, executeScriptFileName21046, executeScriptFolderId21046)).entry.id;

      const executeScriptRule21046 = await rulesApi.createRule(executeScriptFolderId21046, {
        name: executeScriptRuleName21046,
        isEnabled: true,
        triggers: ['inbound'],
        actions: [{ actionDefinitionId: 'script', params: { 'script-ref': executeScriptId21046 } }]
      });
      expect(executeScriptRule21046.id, `Rule ${executeScriptRuleName21046} was not created`).toBeTruthy();
    });

    test.afterAll(async () => {
      if (executeScriptId21046) {
        await adminNodesApi21046.deleteNodeById(executeScriptId21046);
      }
    });

    test('[XAT-21046] Folder rule with Execute script action renames an existing file when rules are executed via API', async ({ personalFiles }) => {
      await personalFiles.navigate({ remoteUrl: `#/personal-files/${executeScriptFolderId21046}`, waitUntil: 'networkidle' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(executeScriptFolderName21046);
      await expect(personalFiles.dataTable.getRowByName(executeScriptFileName21046)).toBeVisible();
      await expect(personalFiles.dataTable.getRowByName(executeScriptRenamedFileName21046)).toBeHidden();

      await rulesApi.executeAction('execute-all-rules', executeScriptFolderId21046);
      await expect
        .poll(async () => (await nodesApi.getNodeById(executeScriptFileId21046)).entry.name, {
          message: `Rule ${executeScriptRuleName21046} was not applied`,
          timeout: timeouts.extraLarge
        })
        .toBe(executeScriptRenamedFileName21046);

      await personalFiles.page.reload({ waitUntil: 'load' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(executeScriptFolderName21046);
      await expect(personalFiles.dataTable.getRowByName(executeScriptRenamedFileName21046)).toBeVisible();
      await expect(personalFiles.dataTable.getRowByName(executeScriptFileName21046)).toBeHidden();
    });
  });

  test.describe('[XAT-21047] Folder rule with Extract common metadata fields action sets the author of an existing file', () => {
    const folder21047 = `xat-21047-${Utils.random()}`;
    const file21047 = `xat-21047-${Utils.random()}.html`;
    const rule21047 = `xat-21047-${Utils.random()}`;
    const author21047 = `xat-21047-${Utils.random()}`;
    const fileContent21047 = `<html><head><meta name="author" content="${author21047}"></head><body>${file21047}</body></html>`;
    let folder21047Id: string;
    let file21047Id: string;

    test.beforeAll(async () => {
      test.setTimeout(timeouts.extendedTest);
      try {
        folder21047Id = (await nodesApi.createFolder(folder21047)).entry.id;
        file21047Id = (await uploadApi.uploadFileContent(fileContent21047, file21047, folder21047Id)).entry.id;
        await expect
          .poll(async () => nodesApi.getNodeProperty(file21047Id, 'cm:author'), {
            message: `Author of ${file21047} was not extracted on upload`,
            timeout: timeouts.extraLarge
          })
          .toBe(author21047);

        await nodesApi.clearNodeProperty(file21047Id, 'cm:author');
        expect(await nodesApi.getNodeProperty(file21047Id, 'cm:author'), `Author of ${file21047} was not cleared`).toBe('');

        const createdRule21047 = await rulesApi.createRule(folder21047Id, {
          name: rule21047,
          isEnabled: true,
          triggers: ['inbound'],
          actions: [{ actionDefinitionId: 'extract-metadata' }]
        });
        expect(createdRule21047.id, `Rule ${rule21047} was not created`).toBeTruthy();
      } catch (error) {
        console.error(`[XAT-21047] beforeAll failed : ${Utils.extractErrorMessage(error)}`);
        throw error;
      }
    });

    test.afterAll(async () => {
      await nodesApi.deleteNodes([folder21047Id]);
    });

    test('[XAT-21047] Folder rule with Extract common metadata fields action sets the author of an existing file', async ({ personalFiles }) => {
      await rulesApi.executeAction('execute-all-rules', folder21047Id);
      await expect
        .poll(async () => nodesApi.getNodeProperty(file21047Id, 'cm:author'), {
          message: `Rule ${rule21047} was not applied`,
          timeout: timeouts.extraLarge
        })
        .toBe(author21047);

      await personalFiles.navigate({ remoteUrl: `#/personal-files/${folder21047Id}`, waitUntil: 'networkidle' });
      await expect(personalFiles.breadcrumb.currentItem).toHaveText(folder21047);
      await personalFiles.dataTable.selectItems(file21047);
      await personalFiles.acaHeader.viewDetails.click();
      await expect(personalFiles.infoDrawer.infoDrawerPanel).toBeVisible();

      await expect(personalFiles.infoDrawer.generalInfoAuthorField).toHaveValue(author21047);
    });
  });
});
