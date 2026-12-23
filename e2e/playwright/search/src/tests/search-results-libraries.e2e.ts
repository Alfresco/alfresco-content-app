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
import { Site } from '@alfresco/js-api';
import {
  ApiClientFactory,
  Utils,
  test,
  TrashcanApi,
  NodesApi,
  SitesApi,
  SearchApi,
  SITE_VISIBILITY,
  SITE_ROLES,
  SIDEBAR_LABELS
} from '@alfresco/aca-playwright-shared';

test.describe('Search Results - General', () => {
  let trashcanApi: TrashcanApi;
  let nodesApi: NodesApi;
  let sitesApi: SitesApi;
  let sitesAdminApi: SitesApi;
  let searchApi: SearchApi;

  const random = Utils.random();
  const username = `user-${random}`;
  const randomDescription = random + '-' + random;
  const libraryNamePrefix = Utils.random();
  const hyphenLib: Pick<Site, 'id' | 'title'> = {
    title: `${libraryNamePrefix}-site`,
    id: `${libraryNamePrefix}-site`
  };
  const mixedLib: Pick<Site, 'id' | 'title'> = {
    title: `${libraryNamePrefix}My_Site`,
    id: `${libraryNamePrefix}-my-site`
  };
  const digitLib: Pick<Site, 'id' | 'title'> = {
    title: `${libraryNamePrefix}site2024`,
    id: `${libraryNamePrefix}site2024`
  };

  const site1 = {
    name: `lib-${random}-1`,
    id: `site-${random}-1`
  };
  const site2 = {
    name: `site-2-${random}`,
    id: `site-${random}-2`
  };
  const site3 = {
    name: `lib-${random}-2`,
    id: `site3-${random}`
  };
  const site4 = {
    name: `my-site-${random}`,
    id: `site4-${random}`,
    description: randomDescription
  };

  const userSitePrivate = `user-site-${random}-private`;
  const userSiteModerated = `user-site-${random}-moderated`;
  const userSitePublic = `user-site-${random}-public`;

  const adminSite1 = `admin-${random}-site1`;
  const adminSite2 = `admin-${random}-site2`;
  const adminSite3 = `admin-${random}-site3`;
  const adminSite4 = `admin-${random}-site4`;
  const adminPrivate = `admin-${random}-sitePrivate`;

  const siteRussian = {
    /* cspell:disable-next-line */
    name: `любимый-сайт-${random}`,
    id: `site-russian-id-${random}`
  };

  test.beforeAll(async () => {
    try {
      const apiClientFactory = new ApiClientFactory();
      await apiClientFactory.setUpAcaBackend('admin');
      await apiClientFactory.createUser({ username });
      trashcanApi = await TrashcanApi.initialize(username, username);
      sitesApi = await SitesApi.initialize(username, username);
      searchApi = await SearchApi.initialize(username, username);
      nodesApi = await NodesApi.initialize(username, username);
      sitesAdminApi = await SitesApi.initialize('admin');

      await sitesApi.createSite(site1.name, undefined, undefined, site1.id);
      await sitesApi.createSite(site2.name, undefined, undefined, site2.id);
      await sitesApi.createSite(site3.name, undefined, undefined, site3.id);
      await sitesApi.createSite(site4.name, undefined, site4.description, site4.id);

      await sitesApi.createSite(userSitePublic, SITE_VISIBILITY.PUBLIC);
      await sitesApi.createSite(userSiteModerated, SITE_VISIBILITY.MODERATED);
      await sitesApi.createSite(userSitePrivate, SITE_VISIBILITY.PRIVATE);

      await sitesAdminApi.createSite(adminSite1, SITE_VISIBILITY.PUBLIC);
      await sitesAdminApi.createSite(adminSite2, SITE_VISIBILITY.PUBLIC);
      await sitesAdminApi.createSite(adminSite3, SITE_VISIBILITY.PUBLIC);
      await sitesAdminApi.createSite(adminSite4, SITE_VISIBILITY.PUBLIC);
      await sitesAdminApi.addSiteMember(adminSite1, username, SITE_ROLES.SITE_CONSUMER.ROLE);
      await sitesAdminApi.addSiteMember(adminSite2, username, SITE_ROLES.SITE_CONTRIBUTOR.ROLE);
      await sitesAdminApi.addSiteMember(adminSite3, username, SITE_ROLES.SITE_COLLABORATOR.ROLE);
      await sitesAdminApi.addSiteMember(adminSite4, username, SITE_ROLES.SITE_MANAGER.ROLE);

      await sitesAdminApi.createSite(adminPrivate, SITE_VISIBILITY.PRIVATE);

      await sitesApi.createSite(siteRussian.name, SITE_VISIBILITY.PUBLIC, '', siteRussian.id);
      await sitesApi.createSite(hyphenLib.title, undefined, undefined, hyphenLib.id);
      await sitesApi.createSite(mixedLib.title, undefined, undefined, mixedLib.id);
      await sitesApi.createSite(digitLib.title, undefined, undefined, digitLib.id);
      await Promise.all([hyphenLib, mixedLib, digitLib].map((library) => searchApi.waitForNodes(library.id, { expect: 1 })));
    } catch (error) {
      console.error(`beforeAll failed: ${Utils.extractErrorMessage(error)}`);
    }
  });

  test.beforeEach(async ({ loginPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed', sitesAdminApi, [
      site1.id,
      site2.id,
      site3.id,
      site4.id,
      userSiteModerated,
      userSitePrivate,
      userSitePublic,
      adminSite1,
      adminSite2,
      adminSite3,
      adminSite4,
      adminPrivate,
      siteRussian.id,
      hyphenLib.id,
      mixedLib.id,
      digitLib.id
    ]);
  });

  test('[XAT-5594] Search library - full name match', async ({ searchPage }) => {
    await searchPage.searchWithin(site1.name, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(site1.name)).toBe(true);
    expect(await searchPage.dataTable.isItemPresent(site2.name)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site3.name)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site4.name)).toBe(false);
  });

  test('[XAT-5595] Search library - partial name match', async ({ searchPage }) => {
    await searchApi.waitForNodes(site3.id, { expect: 1 });
    await searchPage.searchWithin(`lib-${random}`, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(site1.name)).toBe(true);
    expect(await searchPage.dataTable.isItemPresent(site2.name)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site3.name)).toBe(true);
    expect(await searchPage.dataTable.isItemPresent(site4.name)).toBe(false);
  });

  test('[XAT-5596] Search library - description match', async ({ searchPage }) => {
    await searchPage.searchWithin(site4.description, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(site1.name)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site2.name)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site3.name)).toBe(false);
    expect(await searchPage.dataTable.isItemPresent(site4.name)).toBe(true);
  });

  test('[XAT-5598] Libraries Results page columns', async ({ searchPage }) => {
    await searchPage.searchWithin(site1.name, 'libraries');

    const expectedColumns = ['Name', 'Description', 'My Role', 'Visibility'];
    const actualColumns = Utils.trimArrayElements(await searchPage.dataTable.getColumnHeaders());

    expect(actualColumns).toEqual(expectedColumns);
  });

  test('[XAT-5599] Library visibility is correctly displayed', async ({ searchPage }) => {
    await searchPage.searchWithin(`user-site-${random}`, 'libraries');

    const expectedSitesVisibility = {
      [userSitePrivate]: SITE_VISIBILITY.PRIVATE,
      [userSiteModerated]: SITE_VISIBILITY.MODERATED,
      [userSitePublic]: SITE_VISIBILITY.PUBLIC
    };

    const actualSitesVisibility = await searchPage.dataTable.getSitesNameAndVisibility();

    expect(expectedSitesVisibility).toEqual(actualSitesVisibility);
  });

  test('[XAT-5600] User role is correctly displayed', async ({ searchPage }) => {
    const expectedSitesRoles = {
      [adminSite1]: SITE_ROLES.SITE_CONSUMER.LABEL,
      [adminSite2]: SITE_ROLES.SITE_CONTRIBUTOR.LABEL,
      [adminSite3]: SITE_ROLES.SITE_COLLABORATOR.LABEL,
      [adminSite4]: SITE_ROLES.SITE_MANAGER.LABEL
    };

    await searchPage.searchWithin(`admin-${random}-site`, 'libraries');

    const actualSitesRole = await searchPage.dataTable.getSitesNameAndRole();

    expect(expectedSitesRoles).toEqual(actualSitesRole);
  });

  test('[XAT-5601] Private sites are not displayed when user is not a member', async ({ searchPage }) => {
    await searchPage.searchWithin(`admin-${random}-site`, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(adminPrivate)).toBe(false);
  });

  test('[XAT-5602] Search libraries with special characters', async ({ searchPage }) => {
    await searchPage.searchWithin(siteRussian.name, 'libraries');

    expect(await searchPage.dataTable.isItemPresent(siteRussian.name)).toBe(true);
  });

  test('[XAT-21037] should find libraries whose names contain hyphen, underscore, mixed case or digits', async ({ searchPage }) => {
    await searchPage.searchWithin(hyphenLib.title, 'libraries');

    await expect(searchPage.dataTable.getRowByName(hyphenLib.title)).toBeVisible();
    await expect(searchPage.dataTable.getRowLocator).toHaveCount(1);

    await searchPage.searchWithin(mixedLib.title, 'libraries');

    await expect(searchPage.dataTable.getRowByName(mixedLib.title)).toBeVisible();
    await expect(searchPage.dataTable.getRowLocator).toHaveCount(1);

    await searchPage.searchWithin(`${libraryNamePrefix}my_site`, 'libraries');

    await expect(searchPage.dataTable.getRowByName(mixedLib.title)).toBeVisible();

    await searchPage.searchWithin(digitLib.title, 'libraries');

    await expect(searchPage.dataTable.getRowByName(digitLib.title)).toBeVisible();
    await expect(searchPage.dataTable.getRowLocator).toHaveCount(1);
  });

  test('[XAT-5591] Empty Search results - Libraries', async ({ searchPage }) => {
    await searchPage.sidenav.openPanel(SIDEBAR_LABELS.MY_LIBRARIES);
    /* cspell:disable-next-line */
    await searchPage.searchWithin('qwertyuiop', 'files');

    expect(await searchPage.dataTable.isEmpty()).toBe(true);
    expect(await searchPage.dataTable.emptySearchText.textContent()).toContain('Your search returned 0 results');
  });
});
