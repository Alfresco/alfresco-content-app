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

import { Locator, Page } from '@playwright/test';
import { logger, LoggerLike, timeouts } from '../utils';

export abstract class PlaywrightBase {
  public page: Page;
  public logger: LoggerLike;

  protected constructor(page: Page) {
    this.page = page;
    this.logger = logger;
  }

  protected automationIdSelector = (id: string): string => `[data-automation-id="${id.replace(/["\\]/g, '\\$&')}"]`;

  protected getElementByAutomationId = (id: string): Locator => this.page.locator(this.automationIdSelector(id));

  async spinnerWaitForReload(): Promise<void> {
    const spinner = this.page.locator('[role="progressbar"]');
    await spinner.waitFor({ state: 'attached', timeout: timeouts.medium }).catch(() => {});
    await spinner.waitFor({ state: 'detached', timeout: timeouts.normal }).catch(() => {});
    if (await spinner.first().isVisible()) {
      await spinner
        .first()
        .waitFor({ state: 'detached', timeout: timeouts.normal })
        .catch(() => {});
    }
  }
}
