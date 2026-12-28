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
import { createSavedSearch, VISUAL_REGRESSION_SAVED_SEARCH_NAME } from '../helpers/saved-search';

const FILE_TEMPLATE = `vr-file-template-${Utils.random()}.txt`;
const FOLDER_TEMPLATE = `vr-folder-template-${Utils.random()}`;
const FILE_TEMPLATE_DIALOG_TITLE = 'Create new document from';
const FOLDER_TEMPLATE_DIALOG_TITLE = 'Create new folder from';
const EDIT_SEARCH_OPTION = 'Edit Search';
const DELETE_SEARCH_OPTION = 'Delete Search';
const EDIT_SEARCH_DIALOG_SELECTOR = 'aca-saved-search-edit-dialog';
const DELETE_SEARCH_DIALOG_SELECTOR = 'aca-saved-search-delete-dialog';

test.describe('Visual Regression - Create from template dialogs', () => {
  const username = `user-xat-vr-template-dialogs-${Utils.random()}`;

  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;

  registerVisualRegressionUser(username);

  test.beforeAll(async ({ nodesApiAction }) => {
    nodesApi = await NodesApi.initialize(username, username);
    trashcanApi = await TrashcanApi.initialize(username, username);
    await nodesApiAction.createContent({ files: [FILE_TEMPLATE] }, 'Data Dictionary/Node Templates');
    await nodesApiAction.createContent({ folders: [FOLDER_TEMPLATE] }, 'Data Dictionary/Space Templates');
  });

  test.beforeEach(async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
  });

  test.afterAll(async ({ nodesApiAction }) => {
    await nodesApiAction.cleanupNodeTemplatesItems([FILE_TEMPLATE]);
    await nodesApiAction.cleanupSpaceTemplatesItems([FOLDER_TEMPLATE]);
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  for (const { id, kind, template, title, openMenu } of [
    { id: 'TBD-T1', kind: 'file', template: FILE_TEMPLATE, title: FILE_TEMPLATE_DIALOG_TITLE, openMenu: 'clickCreateFileFromTemplate' as const },
    {
      id: 'TBD-T2',
      kind: 'folder',
      template: FOLDER_TEMPLATE,
      title: FOLDER_TEMPLATE_DIALOG_TITLE,
      openMenu: 'clickCreateFolderFromTemplate' as const
    }
  ]) {
    test(`[${id}] Create ${kind} from template dialog`, async ({ personalFiles }) => {
      await personalFiles.acaHeader[openMenu]();
      const picker = personalFiles.contentNodeSelector;
      await picker.loadMoreNodes();
      await picker.selectDestination(template);
      await picker.actionButton.click();

      const dialog = personalFiles.createFromTemplateDialogComponent;
      await expect(dialog.getDialogTitle(title), `create ${kind} from template dialog should be open`).toBeVisible({ timeout: timeouts.large });
      await expect(dialog.getDialogLabel('Name'), 'name should be prefilled from template').toHaveValue(template);

      await expectVisualMatch(dialogSurface(dialog.getRoot()), `${id}-create-${kind}-from-template-dialog.png`, {
        mask: [dialog.getDialogLabel('Name'), dialog.getRoot().locator('[data-automation-id="create-from-template-title"]')]
      });
    });
  }
});

test.describe('Visual Regression - Saved search dialogs', () => {
  const username = `user-xat-vr-saved-search-dialogs-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test.beforeEach(async ({ searchPage, savedSearchesPage }) => {
    const list = savedSearchesPage.savedSearchesList;
    await savedSearchesPage.navigate();
    await list.spinnerWaitForReload();
    if ((await list.getRowLocator.count()) === 0) {
      await createSavedSearch(searchPage, VISUAL_REGRESSION_SAVED_SEARCH_NAME);
      await savedSearchesPage.navigate();
    }
    await expect(list.getRowByName(VISUAL_REGRESSION_SAVED_SEARCH_NAME), 'saved search should be listed').toBeVisible({
      timeout: timeouts.large
    });
    await expect(list.getRowLocator, 'only one saved search should be listed').toHaveCount(1);
  });

  for (const { id, option, selector, name } of [
    { id: 'TBD-S1', option: EDIT_SEARCH_OPTION, selector: EDIT_SEARCH_DIALOG_SELECTOR, name: 'edit-saved-search-dialog' },
    { id: 'TBD-S2', option: DELETE_SEARCH_OPTION, selector: DELETE_SEARCH_DIALOG_SELECTOR, name: 'delete-saved-search-dialog' }
  ]) {
    test(`[${id}] ${option} dialog`, async ({ savedSearchesPage }) => {
      await savedSearchesPage.savedSearchesList.rightClickOnItem(VISUAL_REGRESSION_SAVED_SEARCH_NAME);
      await savedSearchesPage.page.getByRole('menuitem', { name: option }).click();

      const dialog = savedSearchesPage.page.locator(selector);
      await expect(dialog, `${option} dialog should be open`).toBeVisible({ timeout: timeouts.large });

      await expectVisualMatch(dialogSurface(dialog), `${id}-${name}.png`);
    });
  }
});
