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
import { expectVisualMatch, SearchPage, test, timeouts, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';

const SEARCH_TERM = 'visual';

async function openSaveSearchDialog(searchPage: SearchPage): Promise<void> {
  await searchPage.searchWithin(SEARCH_TERM, 'filesAndFolders');
  await searchPage.dataTable.spinnerWaitForReload();

  const { saveSearchButton } = searchPage.searchFilters;
  await expect(saveSearchButton, 'save search should be enabled').toBeEnabled({ timeout: timeouts.large });
  await saveSearchButton.click();
  await expect(searchPage.saveSearchDialog.getRoot(), 'save search dialog should open').toBeVisible();
}

async function createSavedSearch(searchPage: SearchPage, name: string): Promise<void> {
  await openSaveSearchDialog(searchPage);
  await searchPage.saveSearchDialog.saveSearch(name);
  await expect(searchPage.saveSearchDialog.getRoot(), 'save search dialog should close after saving').toBeHidden();
  await expect(searchPage.snackBar.message, 'save confirmation should be shown').toBeVisible();
}

test.describe('Visual regression - search', () => {
  const username = `user-xat-vr-search-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test('[XAT-21086] Save search dialog matches the baseline', async ({ searchPage }) => {
    await openSaveSearchDialog(searchPage);

    await expectVisualMatch(searchPage.saveSearchDialog.getRoot(), 'XAT-21086-save-search-dialog.png');
  });

  test('[XAT-21089] Manage saved searches list matches the baseline', async ({ searchPage, savedSearchesPage }) => {
    const savedSearchName = 'VR saved search';
    await createSavedSearch(searchPage, savedSearchName);
    await savedSearchesPage.navigate();

    const list = savedSearchesPage.savedSearchesList;
    await expect(list.getRowByName(savedSearchName), 'saved search should be listed').toBeVisible({ timeout: timeouts.large });
    await expect(list.getRowLocator, 'only the saved search of this test should be listed').toHaveCount(1);

    await expectVisualMatch(list.getRoot(), 'XAT-21089-manage-saved-searches.png');
  });
});
