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
import { expectVisualMatch, test, timeouts, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';
import { createSavedSearch, openSaveSearchDialog, VISUAL_REGRESSION_SAVED_SEARCH_NAME } from '../helpers/saved-search';

test.describe('Visual Regression - Search', () => {
  const username = `user-xat-vr-search-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test('[XAT-21086] Save search dialog - opened', async ({ searchPage }) => {
    await openSaveSearchDialog(searchPage);

    await expectVisualMatch(searchPage.saveSearchDialog.getRoot(), 'XAT-21086-save-search-dialog-opened.png');
  });

  test('[XAT-21089] Saved searches list - one saved search', async ({ searchPage, savedSearchesPage }) => {
    await createSavedSearch(searchPage, VISUAL_REGRESSION_SAVED_SEARCH_NAME);
    await savedSearchesPage.navigate();

    const list = savedSearchesPage.savedSearchesList;
    await expect(list.getRowByName(VISUAL_REGRESSION_SAVED_SEARCH_NAME), 'saved search should be listed').toBeVisible({ timeout: timeouts.large });
    await expect(list.getRowLocator, 'only the saved search of this test should be listed').toHaveCount(1);

    await expectVisualMatch(list.getRoot(), 'XAT-21089-saved-searches-list-one-item.png');
  });
});
