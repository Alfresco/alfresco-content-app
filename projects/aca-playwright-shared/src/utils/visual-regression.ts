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

import { expect, Locator, PageScreenshotOptions } from '@playwright/test';

export const DATE_CELL_SELECTOR = 'adf-date-cell';

const HIDE_TRANSIENT_OVERLAYS_STYLE = '.cdk-overlay-pane:has(adf-snackbar-content) { visibility: hidden !important; }';

export type VisualSnapshotOptions = Pick<PageScreenshotOptions, 'mask' | 'maskColor'>;

async function waitForImagesLoaded(target: Locator): Promise<void> {
  await expect
    .poll(
      () => target.locator('img').evaluateAll((images: HTMLImageElement[]) => images.every((image) => image.complete && image.naturalWidth > 0)),
      { message: 'images inside the snapshot target should be loaded' }
    )
    .toBe(true);
}

export async function expectVisualMatch(target: Locator, snapshotName: string, options: VisualSnapshotOptions = {}): Promise<void> {
  await expect(target, `"${snapshotName}" target should be visible`).toBeVisible();
  await target.page().mouse.move(0, 0);
  await target.page().evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await target.page().addStyleTag({ content: HIDE_TRANSIENT_OVERLAYS_STYLE });
  await waitForImagesLoaded(target);
  await expect.soft(target).toHaveScreenshot(snapshotName, options);
}
