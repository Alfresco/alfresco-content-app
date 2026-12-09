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
import { BasePage } from './base.page';
import {
  AcaHeader,
  AdfConfirmDialogComponent,
  AdfFolderDialogComponent,
  DataTableComponent,
  DetailsPageComponent,
  FolderInformationDialogComponent,
  InfoDrawerComponent,
  ManageVersionsDialog,
  MatMenuComponent,
  PageLayoutHeaderComponent,
  SaveSearchDialogComponent,
  SearchFilters,
  SearchFiltersCategories,
  SearchFiltersDate,
  SearchFiltersLocation,
  SearchFiltersLogic,
  SearchFiltersProperties,
  SearchFiltersTags,
  SearchInputComponent,
  SearchMenuCard,
  SearchSortingPicker,
  SidenavComponent,
  SnackBarComponent,
  UploadNewVersionDialog,
  ViewerComponent
} from '../components';
import { SearchInDialogComponent } from '../components/search/search-in-dialog.components';

export type SearchType = 'files' | 'folders' | 'filesAndFolders' | 'libraries';
export type SearchMode = 'regular' | 'formula';

export class SearchPage extends BasePage {
  private static readonly pageUrl = 'search';

  public acaHeader = new AcaHeader(this.page);
  public pageLayoutHeader = new PageLayoutHeaderComponent(this.page);
  public saveSearchDialog = new SaveSearchDialogComponent(this.page);
  public matMenu = new MatMenuComponent(this.page);
  public folderDialog = new AdfFolderDialogComponent(this.page);
  public dataTable = new DataTableComponent(this.page);
  public viewer = new ViewerComponent(this.page);
  public infoDrawer = new InfoDrawerComponent(this.page);
  public detailsPage = new DetailsPageComponent(this.page);
  public searchInputComponent = new SearchInputComponent(this.page);
  public searchInDialog = new SearchInDialogComponent(this.page);
  public searchSortingPicker = new SearchSortingPicker(this.page);
  public searchFilters = new SearchFilters(this.page);
  public searchFiltersTags = new SearchFiltersTags(this.page);
  public searchFiltersCategories = new SearchFiltersCategories(this.page);
  public searchFiltersDate = new SearchFiltersDate(this.page);
  public searchFiltersLocation = new SearchFiltersLocation(this.page);
  public searchFiltersProperties = new SearchFiltersProperties(this.page);
  public searchFiltersLogic = new SearchFiltersLogic(this.page);
  public sidenav = new SidenavComponent(this.page);
  public confirmDialogComponent = new AdfConfirmDialogComponent(this.page);
  public uploadNewVersionDialog = new UploadNewVersionDialog(this.page);
  public manageVersionsDialog = new ManageVersionsDialog(this.page);
  public folderInformationDialog = new FolderInformationDialogComponent(this.page);
  public searchMenuCard = new SearchMenuCard(this.page);
  public snackBar = new SnackBarComponent(this.page);

  constructor(page: Page) {
    super(page, SearchPage.pageUrl);
  }

  async searchWithin(searchText: string, searchType?: SearchType, searchMode?: SearchMode): Promise<void> {
    if (!(await this.searchInputComponent.searchInput.isVisible())) {
      await this.acaHeader.searchButton.click();
    }
    await this.searchInputComponent.searchFor(searchText);
    await this.dataTable.spinnerWaitForReload();
    if (searchMode === 'formula') {
      await this.searchInputComponent.formulaSearchButton.click();
    } else {
      await this.searchInputComponent.regularSearchButton.click();
    }
    await this.searchInputComponent.searchInButton.click();
    switch (searchType) {
      case 'files':
        await this.searchInDialog.checkOnlyFiles();
        break;
      case 'folders':
        await this.searchInDialog.checkOnlyFolders();
        break;
      case 'filesAndFolders':
        await this.searchInDialog.checkFilesAndFolders();
        break;
      case 'libraries':
        await this.searchInDialog.checkLibraries();
        break;
      default:
        break;
    }
    await this.searchInDialog.applyButton.click();
    await this.dataTable.spinnerWaitForReload();
  }
}
