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
  ActionTypes,
  ConditionsTypes,
  expectVisualMatch,
  NodesApi,
  RulesApi,
  test,
  timeouts,
  TrashcanApi,
  Utils
} from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';

const FOLDER_NAME = 'vr-rules-folder';
const RULE_NAME = 'vr-rule';
const RULE_DESCRIPTION = 'Visual regression rule';
const RULE_DETAILS_VIEWPORT = { width: 1920, height: 1080 };

test.describe('Visual Regression - Folder rules', () => {
  test.describe('with items', () => {
    const username = `user-xat-vr-rules-items-${Utils.random()}`;

    let nodesApi: NodesApi;
    let trashcanApi: TrashcanApi;
    let folderId: string;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      const rulesApi = await RulesApi.initialize(username, username);
      folderId = (await nodesApi.createFolder(FOLDER_NAME)).entry.id;
      await rulesApi.createRule(folderId, {
        name: RULE_NAME,
        description: RULE_DESCRIPTION,
        isEnabled: true,
        conditions: ConditionsTypes.CMNAME.value,
        actions: [ActionTypes.ADDFEATURES.value]
      });
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    });

    test('[XAT-21109] Folder rules list - with items', async ({ nodesPage }) => {
      await nodesPage.navigate({ remoteUrl: `#/nodes/${folderId}/rules` });
      await nodesPage.manageRules.checkIfRuleIsOnTheList(RULE_NAME);

      await expectVisualMatch(nodesPage.manageRules.getChild('aca-rule-list'), 'XAT-21109-folder-rules-list-with-items.png');
    });

    test('[XAT-21110] Folder rules - rule details', async ({ nodesPage, page }) => {
      await page.setViewportSize(RULE_DETAILS_VIEWPORT);
      await nodesPage.navigate({ remoteUrl: `#/nodes/${folderId}/rules` });
      await nodesPage.manageRules.getGroupsList(RULE_NAME).click();
      await expect(nodesPage.manageRules.ruleDescription, 'rule description should be loaded').toHaveText(RULE_DESCRIPTION, {
        timeout: timeouts.large
      });
      await expect(nodesPage.manageRules.ruleActions, 'rule action should be loaded').toHaveCount(1);

      const ruleDetails = nodesPage.manageRules.getChild('.aca-manage-rules__container__rule-details');
      await expect
        .poll(() => ruleDetails.evaluate((element) => element.scrollWidth <= element.clientWidth), {
          message: 'rule details should not scroll horizontally'
        })
        .toBe(true);

      await expectVisualMatch(ruleDetails, 'XAT-21110-folder-rules-rule-details.png');
    });
  });

  test.describe('empty', () => {
    const username = `user-xat-vr-rules-empty-${Utils.random()}`;

    let nodesApi: NodesApi;
    let trashcanApi: TrashcanApi;
    let folderId: string;

    registerVisualRegressionUser(username);

    test.beforeAll(async () => {
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      folderId = (await nodesApi.createFolder(FOLDER_NAME)).entry.id;
    });

    test.afterAll(async () => {
      await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
    });

    test('[XAT-21111] Folder rules - empty', async ({ nodesPage }) => {
      await nodesPage.navigate({ remoteUrl: `#/nodes/${folderId}/rules` });
      await expect(nodesPage.manageRules.rulesEmptyList, 'empty rules state should be visible').toBeVisible({ timeout: timeouts.large });

      await expectVisualMatch(nodesPage.manageRules.getRoot(), 'XAT-21111-folder-rules-empty.png');
    });
  });
});
