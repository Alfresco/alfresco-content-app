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
import { SearchPage, timeouts } from '@alfresco/aca-playwright-shared';

export const VISUAL_REGRESSION_SEARCH_TERM = 'visual';
export const VISUAL_REGRESSION_SAVED_SEARCH_NAME = 'VR saved search';

export async function openSaveSearchDialog(searchPage: SearchPage): Promise<void> {
  await searchPage.searchWithin(VISUAL_REGRESSION_SEARCH_TERM, 'filesAndFolders');
  await searchPage.dataTable.spinnerWaitForReload();

  const { saveSearchButton } = searchPage.searchFilters;
  await expect(saveSearchButton, 'save search should be enabled').toBeEnabled({ timeout: timeouts.large });
  await saveSearchButton.click();
  await expect(searchPage.saveSearchDialog.getRoot(), 'save search dialog should open').toBeVisible();
}

export async function createSavedSearch(searchPage: SearchPage, name: string): Promise<void> {
  await openSaveSearchDialog(searchPage);
  await searchPage.saveSearchDialog.saveSearch(name);
  await expect(searchPage.saveSearchDialog.getRoot(), 'save search dialog should close after saving').toBeHidden();
  await expect(searchPage.snackBar.message, 'save confirmation should be shown').toBeVisible();
}
