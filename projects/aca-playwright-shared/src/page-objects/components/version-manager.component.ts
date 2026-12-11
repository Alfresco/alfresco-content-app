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

import { Page } from '@playwright/test';
import { BaseComponent } from './base.component';
import { AcaHeader } from './aca-header.component';
import { ViewerComponent } from './viewer.component';
import { DataTableComponent, MatMenuComponent } from './dataTable';
import { ManageVersionsDialog, UploadNewVersionDialog } from './dialogs';
import { timeouts } from '../../utils/timeouts';

const MANAGE_VERSIONS_MENU_ITEM = 'Manage Versions';
const UPLOAD_NEW_VERSION_MENU_ITEM = 'Upload New Version';

export interface UploadNewVersionOptions {
  major?: boolean;
  comment?: string;
  cancel?: boolean;
}

export class VersionManagerComponent extends BaseComponent {
  private static readonly rootElement = '.adf-new-version-uploader-dialog';

  private readonly dataTable = new DataTableComponent(this.page);
  private readonly acaHeader = new AcaHeader(this.page);
  private readonly viewer = new ViewerComponent(this.page);
  private readonly matMenu = new MatMenuComponent(this.page);
  private readonly manageVersionsDialog = new ManageVersionsDialog(this.page);
  private readonly uploadNewVersionDialog = new UploadNewVersionDialog(this.page);

  constructor(page: Page) {
    super(page, VersionManagerComponent.rootElement);
  }

  async openManageVersionsFromList(fileName: string): Promise<void> {
    await this.dataTable.getRowByName(fileName).waitFor({ state: 'visible', timeout: timeouts.large });
    await this.dataTable.selectItems(fileName);
    await this.acaHeader.clickMoreActions();
    await this.acaHeader.matMenu.clickMenuItem(MANAGE_VERSIONS_MENU_ITEM);
    await this.waitForManageVersionsDialog();
  }

  async openManageVersionsFromViewer(): Promise<void> {
    await this.viewer.toolbar.clickMoreActions();
    await this.matMenu.clickMenuItem(MANAGE_VERSIONS_MENU_ITEM);
    await this.waitForManageVersionsDialog();
  }

  async selectFileForNewVersion(fileName: string, filePath: string): Promise<void> {
    await this.dataTable.selectItems(fileName);
    await this.acaHeader.clickMoreActions();
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent('filechooser', { timeout: timeouts.extraLarge }),
      this.acaHeader.matMenu.clickMenuItem(UPLOAD_NEW_VERSION_MENU_ITEM)
    ]);
    await fileChooser.setFiles(filePath);
    await this.uploadNewVersionDialog.title.waitFor();
  }

  async uploadNewVersion(fileName: string, filePath: string, options: UploadNewVersionOptions = {}): Promise<void> {
    const { major = false, comment, cancel = false } = options;

    await this.selectFileForNewVersion(fileName, filePath);

    if (major) {
      await this.uploadNewVersionDialog.majorOption.click();
    }
    if (comment) {
      await this.uploadNewVersionDialog.description.fill(comment);
    }

    if (cancel) {
      await this.uploadNewVersionDialog.cancelButton.click();
    } else {
      await this.uploadNewVersionDialog.uploadButton.click();
    }
    await this.uploadNewVersionDialog.cancelButton.waitFor({ state: 'detached' });
  }

  private async waitForManageVersionsDialog(): Promise<void> {
    await this.manageVersionsDialog.waitForDialog();
    await this.manageVersionsDialog.waitForVersionListToLoad();
  }
}
