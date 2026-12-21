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

export const VISUAL_REGRESSION_WS_ENDPOINT = process.env.VR_WS_ENDPOINT || 'ws://127.0.0.1:3000/';

export const VISUAL_REGRESSION_BROWSER_ARGS = ['--no-sandbox', '--disable-site-isolation-trials', '--font-render-hinting=none', '--disable-lcd-text'];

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
        connectOptions: {
          wsEndpoint: VISUAL_REGRESSION_WS_ENDPOINT,
          exposeNetwork: '<loopback>'
        },
        // Playwright forwards launchOptions to the remote browser server.
        launchOptions: {
          args: VISUAL_REGRESSION_BROWSER_ARGS
        }
      }
    }
  ];
}

export const VISUAL_REGRESSION_BROWSER = 'chromium';

/**
 * @param stylePath Absolute path to a CSS file applied to every screenshot. It must live in the consuming suite,
 * because non-TS files are not packaged into the built library.
 */
export function getVisualRegressionConfig(suiteName: string, testDir: string, stylePath: string): PlaywrightTestConfig {
  const reportPortal = {
    browser: VISUAL_REGRESSION_BROWSER,
    launch: `ACA - ${process.env.GITHUB_WORKFLOW || 'local'} - visual-regression`
  };

  return {
    ...getGlobalConfig,
    // Each spec creates its own users and data in beforeAll; run its tests in one worker so setup runs once.
    fullyParallel: false,
    retries: 0,
    expect: {
      ...getGlobalConfig.expect,
      toHaveScreenshot: {
        maxDiffPixelRatio: 0.001,
        animations: 'disabled',
        caret: 'hide',
        scale: 'css',
        stylePath
      }
    },
    reporter: [['list'], ['html'], ...(process.env.CI ? getReporter(reportPortal) : [])],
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
