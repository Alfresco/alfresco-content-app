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

const ABOUT_PANEL_TITLES = ['Server settings', 'Repository', 'Packages', 'Plugins'];
const MISSING_LIBRARY_ID = 'vr-missing-library';
const MISSING_CONTENT_MESSAGE = "This item no longer exists or you don't have permission to view it.";
const LIBRARY_NOT_FOUND_MESSAGE = 'This library no longer exists.';
const ERROR_TITLE_SELECTOR = '.generic-error__title';

test.describe('Visual Regression - About and error pages', () => {
  const username = `user-xat-vr-about-errors-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test('[XAT-21112] About page - collapsed panels', async ({ page }) => {
    await page.goto('#/about');

    const aboutPage = page.locator('app-about-page');
    await expect(aboutPage.locator('mat-panel-title'), 'all about panels should be loaded').toHaveText(ABOUT_PANEL_TITLES, {
      timeout: timeouts.large
    });
    await expect(aboutPage.locator('mat-expansion-panel-header[aria-expanded="true"]'), 'all about panels should be collapsed').toHaveCount(0);

    await expectVisualMatch(aboutPage, 'XAT-21112-about-page-collapsed-panels.png');
  });

  test('[XAT-21113] Error page - unknown route', async ({ page }) => {
    await page.goto('#/vr-unknown-route');

    const genericError = page.locator('aca-generic-error');
    await expect(genericError.locator(ERROR_TITLE_SELECTOR), 'missing content error should be shown').toHaveText(MISSING_CONTENT_MESSAGE, {
      timeout: timeouts.large
    });

    await expectVisualMatch(genericError, 'XAT-21113-error-page-unknown-route.png');
  });

  test('[XAT-21114] Error page - missing library', async ({ page }) => {
    await page.goto(`#/libraries/${MISSING_LIBRARY_ID}`);

    const genericError = page.locator('aca-generic-error');
    await expect(genericError.locator(ERROR_TITLE_SELECTOR), 'library not found error should be shown').toHaveText(LIBRARY_NOT_FOUND_MESSAGE, {
      timeout: timeouts.large
    });

    await expectVisualMatch(genericError, 'XAT-21114-error-page-missing-library.png');
  });
});
