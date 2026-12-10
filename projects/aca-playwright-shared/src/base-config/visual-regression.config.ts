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

import { devices, PlaywrightTestConfig } from '@playwright/test';
import { getGlobalConfig } from './playwright.config';
import { getReporter } from './report-portal.config';

export const VISUAL_REGRESSION_VIEWPORT = { width: 1280, height: 720 };

export const VISUAL_REGRESSION_SNAPSHOT_PATH = '{testDir}/../../snapshots/{testFilePath}/{arg}{ext}';

export function createVisualRegressionProjects(suiteName: string, testDir: string) {
  return [
    {
      name: suiteName,
      testDir,
      use: {
        ...devices['Desktop Chrome'],
        viewport: VISUAL_REGRESSION_VIEWPORT,
        deviceScaleFactor: 1,
        locale: 'en-US',
        timezoneId: 'UTC',
        colorScheme: 'light' as const,
        launchOptions: {
          args: ['--no-sandbox', '--disable-site-isolation-trials', '--font-render-hinting=none', '--disable-lcd-text']
        }
      }
    }
  ];
}

export function getVisualRegressionConfig(suiteName: string, testDir: string): PlaywrightTestConfig {
  return {
    ...getGlobalConfig,
    retries: 0,
    expect: {
      ...getGlobalConfig.expect,
      toHaveScreenshot: {
        maxDiffPixelRatio: 0.001,
        animations: 'disabled',
        caret: 'hide',
        scale: 'css'
      }
    },
    reporter: [['list'], ['html', { open: 'never' }], ...(process.env.CI ? getReporter() : [])],
    snapshotPathTemplate: VISUAL_REGRESSION_SNAPSHOT_PATH,
    use: {
      ...getGlobalConfig.use,
      screenshot: 'off',
      video: 'off',
      trace: 'retain-on-failure'
    },
    projects: createVisualRegressionProjects(suiteName, testDir)
  };
}
