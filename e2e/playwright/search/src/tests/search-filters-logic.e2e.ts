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
import { ApiClientFactory, Utils, test, NodesApi, TrashcanApi, SearchApi } from '@alfresco/aca-playwright-shared';

test.describe('Search - Filters - Logic', () => {
  let nodesApi: NodesApi;
  let trashcanApi: TrashcanApi;
  let searchApi: SearchApi;

  const randomUsername = Utils.random();
  const randomFilename = Utils.random();
  const randomFileTitle = Utils.random();
  const randomFileDescription = Utils.random();
  const username = `user1${randomUsername}`;
  const logicFile1 = {
    name: `${username}-${randomFilename}logic-${randomFilename}cats-${randomFilename}clouds`,
    title: `${randomFileTitle}logic-${randomFileTitle}clouds`,
    description: `${randomFileDescription}logic-${randomFileDescription}clouds`
  };
  const logicFile1NameSplit = logicFile1.name.split('-');
  const logicFile1TitleSplit = logicFile1.title.split('-');
  const logicFile1DescriptionSplit = logicFile1.description.split('-');
  const logicFile2 = {
    name: `${username}-${randomFilename}logic-${randomFilename}cats-${randomFilename}sky`,
    title: `${randomFileTitle}logic-${randomFileTitle}sky`,
    description: `${randomFileDescription}logic-${randomFileDescription}sky`
  };

  const w1 = `${Utils.random()}scary`;
  const w2 = `${Utils.random()}fish`;
  const w3 = `${Utils.random()}gigantic`;
  const phraseFile = {
    name: `phrase-ordered there are ${w1} ${w2} in the water`
  };
  const gapFile = {
    name: `gap-separated ${w1} ${w3} ${w2}`
  };
  const reversedFile = {
    name: `reversed-words ${w2} ${w1}`
  };

  const a = `${Utils.random()}big`;
  const b = `${Utils.random()}yellow`;
  const c = `${Utils.random()}banana`;
  const phraseFileABC = {
    name: `phrase-match ${a} ${b} ${c}`
  };
  const singleFileABC = {
    name: `single-match ${a} ${c}`
  };
  const bFileABC = {
    name: `only-b-c ${b} ${c}`
  };
  const excludeOnlyWord = `${Utils.random()}banana`;
  const otherWord = `${Utils.random()}orange`;
  const excludedFile = `${excludeOnlyWord} one`;
  const otherFile = `${otherWord} two`;
  const common = `${Utils.random()}common`;
  const w = `${Utils.random()}banana`;
  const x = `${Utils.random()}orange`;
  const t = `${Utils.random()}ttl`;
  const caseFile1 = `${common} ${w} one`;
  const caseFile2 = `${common} ${x} two`;
  const titledFile = `${common} three`;
  const untitledFile = `${common} four`;

  test.beforeEach(async ({ loginPage, searchPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
    await searchPage.navigate();
  });

  test.beforeAll(async () => {
    try {
      const apiClientFactory = new ApiClientFactory();
      await apiClientFactory.setUpAcaBackend('admin');
      await apiClientFactory.createUser({ username });
      nodesApi = await NodesApi.initialize(username, username);
      trashcanApi = await TrashcanApi.initialize(username, username);
      searchApi = await SearchApi.initialize(username, username);
      await nodesApi.createFile(logicFile1.name, undefined, logicFile1.title, logicFile1.description);
      await nodesApi.createFile(logicFile2.name, undefined, logicFile2.title, logicFile2.description);
      await nodesApi.createFile(phraseFile.name);
      await nodesApi.createFile(gapFile.name);
      await nodesApi.createFile(reversedFile.name);
      await nodesApi.createFile(phraseFileABC.name);
      await nodesApi.createFile(singleFileABC.name);
      await nodesApi.createFile(bFileABC.name);
      await nodesApi.createFile(excludedFile);
      await nodesApi.createFile(otherFile);
      await nodesApi.createFile(caseFile1, undefined, undefined, undefined);
      await nodesApi.createFile(caseFile2, undefined, undefined, undefined);
      await nodesApi.createFile(titledFile, undefined, t, undefined);
      await nodesApi.createFile(untitledFile, undefined, undefined, undefined);
      await searchApi.waitForNodes(logicFile1.name, { expect: 1 });
      await searchApi.waitForNodes(logicFile2.name, { expect: 1 });
      await searchApi.waitForNodes(phraseFile.name, { expect: 1 });
      await searchApi.waitForNodes(gapFile.name, { expect: 1 });
      await searchApi.waitForNodes(reversedFile.name, { expect: 1 });
      await searchApi.waitForNodes(phraseFileABC.name, { expect: 1 });
      await searchApi.waitForNodes(singleFileABC.name, { expect: 1 });
      await searchApi.waitForNodes(bFileABC.name, { expect: 1 });
      await searchApi.waitForNodes(excludedFile, { expect: 1 });
      await searchApi.waitForNodes(otherFile, { expect: 1 });
      await searchApi.waitForNodes(caseFile1, { expect: 1 });
      await searchApi.waitForNodes(caseFile2, { expect: 1 });
      await searchApi.waitForNodes(titledFile, { expect: 1 });
      await searchApi.waitForNodes(untitledFile, { expect: 1 });
    } catch (error) {
      console.error(`beforeAll failed: ${Utils.extractErrorMessage(error)}`);
      throw error;
    }
  });

  test.afterAll(async () => {
    await Utils.deleteNodesSitesEmptyTrashcan(nodesApi, trashcanApi, 'afterAll failed');
  });

  test('[XAT-5584] should able to filter search result with logic filter with Match All', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchAllInput.fill(
      `${logicFile1NameSplit[0]} ${logicFile1NameSplit[1]} ${logicFile1TitleSplit[1]} ${logicFile1DescriptionSplit[1]}`
    );
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeVisible();
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeHidden();
  });

  test('[XAT-5585] should able to filter search result with logic filter with Match Any', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchAnyInput.fill(
      `${logicFile1NameSplit[2]}-${logicFile1NameSplit[3]} ${logicFile1TitleSplit[0]} ${logicFile1DescriptionSplit[0]}`
    );
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(2);
    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeVisible();
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeVisible();
  });

  test('[XAT-5586] should able to filter search result with logic filter with Exclude', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchAnyInput.fill(
      `${logicFile1NameSplit[0]}-${logicFile1NameSplit[1]} ${logicFile1TitleSplit[0]} ${logicFile1DescriptionSplit[0]}`
    );
    await searchPage.searchFiltersLogic.excludeInput.fill(`${logicFile1DescriptionSplit[1]}`);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeVisible();
  });

  test('[XAT-5587] should able to filter search result with logic filter with Exact Phrase', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchExactInput.fill(logicFile1.name);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeVisible();

    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchExactInput.fill(logicFile1.title);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeVisible();

    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchExactInput.fill(logicFile1.description);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeVisible();
  });

  test('[XAT-5588] should able to filter search result with logic filter with combination of 4 option available', async ({ searchPage }) => {
    const logicFile2NameSplit = logicFile2.name.split('-');

    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchAllInput.fill(`${logicFile1NameSplit[1]} ${logicFile1TitleSplit[0]}, ${logicFile1DescriptionSplit[0]}`);
    await searchPage.searchFiltersLogic.matchAnyInput.fill(`${logicFile1NameSplit[0]} ${logicFile1TitleSplit[2]}`);
    await searchPage.searchFiltersLogic.excludeInput.fill(`${logicFile1NameSplit[3]}`);
    await searchPage.searchFiltersLogic.matchExactInput.fill(`${logicFile2NameSplit[1]}-${logicFile2NameSplit[2]}-${logicFile2NameSplit[3]}`);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(logicFile1.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(logicFile2.name)).toBeVisible();
  });

  test('[GAP A-052/A-055] should match the exact phrase only when words are adjacent and in order', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchExactInput.fill(`${w1} ${w2}`);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(phraseFile.name)).toBeVisible();
    await expect(searchPage.dataTable.getRowByName(gapFile.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(reversedFile.name)).toBeHidden();
  });

  test('[GAP A-053] should not match the exact phrase when the word order is reversed', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchExactInput.fill(`${w2} ${w1}`);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    expect(await searchPage.dataTable.getRowsCount()).toBe(1);
    await expect(searchPage.dataTable.getRowByName(reversedFile.name)).toBeVisible();
    await expect(searchPage.dataTable.getRowByName(phraseFile.name)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(gapFile.name)).toBeHidden();
  });

  test('[GAP A-102] should hide the excluded file when Exclude is used with no other term', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.excludeInput.fill(excludeOnlyWord);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    await expect(searchPage.dataTable.getRowByName(excludedFile)).toBeHidden();
    await searchPage.dataTable.goThroughPagesLookingForRowWithName(otherFile);
    await expect(searchPage.dataTable.getRowByName(otherFile)).toBeVisible();
  });

  test('[GAP A-098] should exclude regardless of the letter case of the excluded word', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchAnyInput.fill(common);
    await searchPage.searchFiltersLogic.excludeInput.fill(w.toUpperCase());
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    await expect(searchPage.dataTable.getRowByName(caseFile1)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(caseFile2)).toBeVisible();
  });

  test('[GAP A-104] should keep files that have no title when excluding a word found in another file\'s title', async ({ searchPage }) => {
    await searchPage.searchFilters.logicFilter.click();
    await searchPage.searchFiltersLogic.matchAnyInput.fill(common);
    await searchPage.searchFiltersLogic.excludeInput.fill(t);
    await searchPage.searchMenuCard.menuCardApply.click();
    await searchPage.dataTable.spinnerWaitForReload();

    await expect(searchPage.dataTable.getRowByName(titledFile)).toBeHidden();
    await expect(searchPage.dataTable.getRowByName(untitledFile)).toBeVisible();
  });

    test('[GAP A-097] should combine Match All with Exclude (AND NOT)', async ({ searchPage }) => {
      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.matchAllInput.fill(`${c}`);
      await searchPage.searchFiltersLogic.excludeInput.fill(`${a}`);
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      expect(await searchPage.dataTable.getRowsCount()).toBe(1);
      await expect(searchPage.dataTable.getRowByName(bFileABC.name)).toBeVisible();
      await expect(searchPage.dataTable.getRowByName(phraseFileABC.name)).toBeHidden();
      await expect(searchPage.dataTable.getRowByName(singleFileABC.name)).toBeHidden();
    });
  });
