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

const ENV_CHECK_INTERVAL_MS = timeouts.medium;
const REQUEST_TIMEOUT_MS = timeouts.large;
const MAX_READY_PROBE_ATTEMPTS = 3;
const LOG_PREFIX = '[Environment Check]';

interface CheckResult {
  ok: boolean;
  description: string;
}

async function sendRequest(url: string, init: RequestInit = {}): Promise<CheckResult> {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    return { ok: response.ok, description: `HTTP ${response.status} ${response.statusText}` };
  } catch (error) {
    const err = error as Error & { cause?: { code?: string } };
    return { ok: false, description: err.cause?.code ? `${err.message} (${err.cause.code})` : err.message };
  }
}

async function waitForReadyProbe(baseUrl: string): Promise<void> {
  let lastResult: CheckResult = { ok: false, description: 'no response' };

  for (let attempt = 1; attempt <= MAX_READY_PROBE_ATTEMPTS; attempt++) {
    lastResult = await sendRequest(`${baseUrl}${ACS_READY_PROBE_PATH}`);
    if (lastResult.ok) {
      return;
    }
    logger.warn(`${LOG_PREFIX} ACS readiness check ${attempt}/${MAX_READY_PROBE_ATTEMPTS} returned ${lastResult.description}`);
    if (attempt < MAX_READY_PROBE_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, ENV_CHECK_INTERVAL_MS));
    }
  }

  throw new Error(
    `${LOG_PREFIX} ACS at ${baseUrl} is not ready after ${MAX_READY_PROBE_ATTEMPTS} attempts: ` +
      `last readiness check returned ${lastResult.description}`
  );
}

async function verifyAdminLogin(baseUrl: string): Promise<void> {
  const { username, password } = users.admin;
  if (!username || !password) {
    throw new Error(`${LOG_PREFIX} Add ADMIN_EMAIL and ADMIN_PASSWORD to your .env file!`);
  }
  const result = await sendRequest(`${baseUrl}${ACS_TICKETS_API_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: username, password })
  });
  if (!result.ok) {
    throw new Error(`${LOG_PREFIX} Admin login to ACS at ${baseUrl} failed: ${result.description}`);
  }
}

export async function waitForStableEnvironment(): Promise<void> {
  if (process.env.SKIP_ENV_CHECK === 'true') {
    logger.warn(`${LOG_PREFIX} Skipped because SKIP_ENV_CHECK is set to true`);
    return;
  }
  const baseUrl = process.env.BASE_URL;
  if (!baseUrl) {
    throw new Error(`${LOG_PREFIX} Add BASE_URL to your .env file!`);
  }

  await waitForReadyProbe(baseUrl);
  await verifyAdminLogin(baseUrl);
  logger.info(`${LOG_PREFIX} ACS at ${baseUrl} is ready`);
}
