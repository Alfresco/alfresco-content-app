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
import { DataTableComponent, test, timeouts } from '@alfresco/aca-playwright-shared';

const NAME_COLUMN = 'Name';

/**
 * Sorts the list by name and checks the exact row order, so the snapshot does not depend on
 * the default date sorting (items created in the same second can swap places).
 * ADF lists folders before files when sorting by name, so pass folders first, each group in A-Z order.
 *
 * @param dataTable data table to sort and verify
 * @param expectedNames names of all rows, in the order they are displayed
 */
export async function expectRowsSortedByName(dataTable: DataTableComponent, expectedNames: string[]): Promise<void> {
  await test.step(
    'Sort rows by name',
    async () => {
      await expect(dataTable.getRowLocator, 'all expected rows should be listed').toHaveCount(expectedNames.length, { timeout: timeouts.large });

      await dataTable.sortBy(NAME_COLUMN, 'asc');
      await dataTable.spinnerWaitForReload();

      await expect
        .poll(() => dataTable.getRowLocator.evaluateAll((rows) => rows.map((row) => row.getAttribute('aria-label'))), {
          message: 'rows should be sorted by name'
        })
        .toEqual(expectedNames);
    },
    { box: true }
  );
}

export async function expectEmptyList(dataTable: DataTableComponent): Promise<void> {
  await test.step(
    'Check empty list',
    async () => {
      await expect(dataTable.emptyList, 'empty state should be shown').toBeVisible({ timeout: timeouts.large });
      await expect(dataTable.getRowLocator, 'list should have no rows').toHaveCount(0);
    },
    { box: true }
  );
}
