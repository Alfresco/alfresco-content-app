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

import { ACS_READY_PROBE_PATH, ACS_TICKETS_API_PATH } from '../utils/api';
import { logger } from '../utils/logger';
import { timeouts } from '../utils/timeouts';
import { users } from './global-variables';

const READY_CHECK_ATTEMPTS = 3;

async function checkAcsIsReady(baseUrl: string): Promise<void> {
  let lastError = '';

  for (let attempt = 1; attempt <= READY_CHECK_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(`${baseUrl}${ACS_READY_PROBE_PATH}`, { signal: AbortSignal.timeout(timeouts.large) });
      if (response.ok) {
        return;
      }
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error.cause?.code ?? error.message;
    }

    logger.warn(`ACS readiness check ${attempt}/${READY_CHECK_ATTEMPTS} failed: ${lastError}`);
    if (attempt < READY_CHECK_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, timeouts.medium));
    }
  }

  throw new Error(`ACS at ${baseUrl} is not ready: ${lastError}`);
}

async function checkAdminLogin(baseUrl: string): Promise<void> {
  const response = await fetch(`${baseUrl}${ACS_TICKETS_API_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: users.admin.username, password: users.admin.password }),
    signal: AbortSignal.timeout(timeouts.large)
  });

  if (!response.ok) {
    throw new Error(`Admin login to ACS at ${baseUrl} failed: HTTP ${response.status}`);
  }
}

export async function waitForStableEnvironment(): Promise<void> {
  if (process.env.SKIP_ENV_CHECK === 'true') {
    logger.warn('ACS environment check skipped');
    return;
  }

  const baseUrl = process.env.BASE_URL;
  if (!baseUrl) {
    throw new Error('Add BASE_URL to your .env file!');
  }

  await checkAcsIsReady(baseUrl);
  await checkAdminLogin(baseUrl);
  logger.info(`ACS at ${baseUrl} is ready`);
}
