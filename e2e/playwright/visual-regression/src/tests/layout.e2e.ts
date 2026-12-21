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
import { createSavedSearch, VISUAL_REGRESSION_SAVED_SEARCH_NAME } from '../helpers/saved-search';

test.describe('Visual Regression - Layout', () => {
  const username = `user-xat-vr-layout-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test.beforeEach(async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
  });

  test('[XAT-21084] Left sidebar - with saved search', async ({ personalFiles, searchPage }) => {
    await createSavedSearch(searchPage, VISUAL_REGRESSION_SAVED_SEARCH_NAME);
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
    await expect(
      personalFiles.sidenav.getRoot().getByText(VISUAL_REGRESSION_SAVED_SEARCH_NAME, { exact: true }),
      'saved search should be listed in the sidebar'
    ).toBeVisible({
      timeout: timeouts.large
    });

    await expectVisualMatch(personalFiles.sidenav.getRoot(), 'XAT-21084-sidebar-with-saved-search.png');
  });

  test('[XAT-21083] Page header - no selection', async ({ personalFiles }) => {
    await expectVisualMatch(personalFiles.pageLayoutHeader.getRoot(), 'XAT-21083-page-header-no-selection.png');
  });
});
