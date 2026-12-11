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

import { expectVisualMatch, test, Utils } from '@alfresco/aca-playwright-shared';
import { registerVisualRegressionUser } from '../helpers/visual-regression-user';

test.describe('Visual regression - layout', () => {
  const username = `user-xat-vr-layout-${Utils.random()}`;

  registerVisualRegressionUser(username);

  test.beforeEach(async ({ personalFiles }) => {
    await personalFiles.navigate();
    await personalFiles.dataTable.spinnerWaitForReload();
  });

  test('[XAT-21084] Left sidebar matches the baseline', async ({ personalFiles }) => {
    await expectVisualMatch(personalFiles.sidenav.getRoot(), 'XAT-21084-sidebar.png');
  });

  test('[XAT-21083] Page header matches the baseline', async ({ personalFiles }) => {
    await expectVisualMatch(personalFiles.pageLayoutHeader.getRoot(), 'XAT-21083-header.png');
  });
});
