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

const MISSING_LIBRARY_ID = 'vr-missing-library';

test.describe('Visual Regression - About and error pages', () => {
  const username = `user-xat-vr-about-errors-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test('[XAT-TBD10] About page - collapsed panels', async ({ personalFiles, page }) => {
    await personalFiles.navigate({ remoteUrl: '#/about' });

    const aboutPage = page.locator('app-about-page');
    const panelHeaders = aboutPage.locator('mat-expansion-panel-header');
    await expect(panelHeaders.first(), 'about panels should be loaded').toBeVisible({ timeout: timeouts.large });
    await expect(aboutPage.locator('mat-expansion-panel-header[aria-expanded="true"]'), 'all about panels should be collapsed').toHaveCount(0);

    await expectVisualMatch(aboutPage, 'XAT-TBD10-about-page-collapsed-panels.png');
  });

  test('[XAT-TBD11] Error page - unknown route', async ({ personalFiles, page }) => {
    await personalFiles.navigate({ remoteUrl: '#/vr-unknown-route' });

    const genericError = page.locator('aca-generic-error');
    await expect(genericError, 'generic error should be visible').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(genericError, 'XAT-TBD11-error-page-unknown-route.png');
  });

  test('[XAT-TBD12] Error page - missing library', async ({ personalFiles, page }) => {
    await personalFiles.navigate({ remoteUrl: `#/libraries/${MISSING_LIBRARY_ID}` });

    const genericError = page.locator('aca-generic-error');
    await expect(genericError, 'library not found error should be visible').toBeVisible({ timeout: timeouts.large });

    await expectVisualMatch(genericError, 'XAT-TBD12-error-page-missing-library.png');
  });
});
