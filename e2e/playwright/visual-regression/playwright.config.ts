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

import { PlaywrightTestConfig } from '@playwright/test';
import * as path from 'node:path';
import { CustomConfig, getExcludedTestsRegExpArray, getVisualRegressionConfig } from '@alfresco/aca-playwright-shared';
import EXCLUDED_JSON from './exclude.tests.json';

const SUITE_NAME = 'Visual Regression';
const STYLE_PATH = path.join(__dirname, 'visual-regression.css');

const config: PlaywrightTestConfig<CustomConfig> = {
  ...getVisualRegressionConfig(SUITE_NAME, './src/tests', STYLE_PATH),
  grepInvert: getExcludedTestsRegExpArray(EXCLUDED_JSON, SUITE_NAME)
};

export default config;
