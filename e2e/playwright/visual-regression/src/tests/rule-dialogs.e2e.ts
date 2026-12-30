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
import {
  ActionType,
  ActionTypes,
  ConditionsTypes,
  expectVisualMatch,
  Field,
  NodesApi,
  NodesPage,
  RulesApi,
  test,
  timeouts,
  TrashcanApi,
  Utils
} from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { dialogSurface } from '../helpers/dialog';

const RULES_FOLDER = 'vr-rule-dialog-folder';
const LINKED_FOLDER = 'vr-linked-rules-folder';
const EXISTING_RULE_NAME = 'vr-existing-rule';
const EXISTING_RULE_DESCRIPTION = 'Visual regression existing rule';
const NEW_RULE_NAME = 'vr-new-rule';
const CONDITION_VALUE = 'visual';
const RULE_DIALOG_VIEWPORT = { width: 1920, height: 1080 };

async function openCreateRuleDialog(nodesPage: NodesPage, folderId: string): Promise<void> {
  await nodesPage.navigate({ remoteUrl: `#/nodes/${folderId}/rules` });
  await nodesPage.rulesToolbar.clickCreateRuleButton();
  await expect(nodesPage.manageRulesDialog.ruleNameInputLocator, 'create rule dialog should be open').toBeVisible({ timeout: timeouts.large });
}

test.describe('Visual Regression - Rule dialogs', () => {
  const username = `user-xat-vr-rule-dialogs-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let emptyFolderId: string;
  let ruleFolderId: string;

  registerVisualRegressionUser(username);

  test.beforeAll(async () => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    const rulesApi = await RulesApi.initialize(username, username);

    emptyFolderId = (await nodesApi.createFolder(RULES_FOLDER)).entry.id;
    ruleFolderId = (await nodesApi.createFolder(LINKED_FOLDER)).entry.id;
    await rulesApi.createRule(ruleFolderId, {
      name: EXISTING_RULE_NAME,
      description: EXISTING_RULE_DESCRIPTION,
      isEnabled: true,
      conditions: ConditionsTypes.CMNAME.value,
      actions: [ActionTypes.ADDFEATURES.value]
    });
  });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(RULE_DIALOG_VIEWPORT);
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[TBD-R1] Create rule dialog - empty', async ({ nodesPage }) => {
    await openCreateRuleDialog(nodesPage, emptyFolderId);

    const dialog = nodesPage.manageRulesDialog;
    await expect(dialog.ruleNameInputLocator, 'rule name should be empty').toHaveValue('');
    await expect(dialog.createRuleButton, 'create button should be disabled').toBeDisabled();

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'TBD-R1-create-rule-dialog-empty.png');
  });

  test('[TBD-R2] Create rule dialog - with conditions and actions', async ({ nodesPage }) => {
    await openCreateRuleDialog(nodesPage, emptyFolderId);

    const dialog = nodesPage.manageRulesDialog;
    await dialog.ruleNameInputLocator.fill(NEW_RULE_NAME);
    await nodesPage.conditionsDropdown.addCondition(Field.Name, CONDITION_VALUE, 0);
    await nodesPage.actionsDropdown.selectActions([ActionType.IncrementCounter, ActionType.CheckOut]);
    await expect(dialog.getRoot().locator('aca-rule-action'), 'both actions should be added').toHaveCount(2);
    await expect(dialog.createRuleButton, 'create button should be enabled').toBeEnabled();

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'TBD-R2-create-rule-dialog-conditions-and-actions.png');
  });

  test('[TBD-R3] Create rule dialog - destination folder picker', async ({ nodesPage }) => {
    await openCreateRuleDialog(nodesPage, emptyFolderId);
    await nodesPage.actionsDropdown.selectActions([ActionType.Copy]);
    await nodesPage.manageRulesDialog.destinationFolderButton.click();

    const picker = nodesPage.contentNodeSelectorDialog;
    await expect(picker.getRoot(), 'folder picker should be open').toBeVisible({ timeout: timeouts.large });
    await picker.spinnerWaitForReload();
    await expect(picker.getRoot().locator('adf-datatable-row', { hasText: LINKED_FOLDER }), 'user folders should be listed').toBeVisible({
      timeout: timeouts.large
    });

    await expectVisualMatch(dialogSurface(picker.getRoot()), 'TBD-R3-create-rule-destination-folder-picker.png');
  });

  test('[TBD-R4] Edit rule dialog - prefilled', async ({ nodesPage }) => {
    await nodesPage.navigate({ remoteUrl: `#/nodes/${ruleFolderId}/rules` });
    await nodesPage.manageRules.getGroupsList(EXISTING_RULE_NAME).click();
    await nodesPage.manageRules.ruleDetailsEditButton.click();

    const dialog = nodesPage.manageRulesDialog;
    await expect(dialog.ruleNameInputLocator, 'rule name should be prefilled').toHaveValue(EXISTING_RULE_NAME, { timeout: timeouts.large });
    await expect(dialog.ruleDescriptionInputLocator, 'rule description should be prefilled').toHaveValue(EXISTING_RULE_DESCRIPTION);

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'TBD-R4-edit-rule-dialog-prefilled.png');
  });

  test('[TBD-R5] Link rules dialog', async ({ nodesPage }) => {
    await nodesPage.navigate({ remoteUrl: `#/nodes/${emptyFolderId}/rules` });
    await nodesPage.rulesToolbar.clickLinkRulesButton();

    const dialog = nodesPage.linkRulesDialog;
    await dialog.waitForLinkRules();
    await expect(dialog.selectFolderButton, 'select folder should be disabled until a folder is chosen').toBeDisabled();

    await expectVisualMatch(dialogSurface(dialog.getRoot()), 'TBD-R5-link-rules-dialog.png');
  });
});
