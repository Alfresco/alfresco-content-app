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

  const waitForNodesToBeIndexed = async (names: string[]): Promise<void> => {
    await Promise.all(names.map((name) => searchApi.waitForNodes(name, { expect: 1 })));
  };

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
      await searchApi.waitForNodes(logicFile1.name, { expect: 1 });
      await searchApi.waitForNodes(logicFile2.name, { expect: 1 });
    } catch (error) {
      console.error(`beforeAll failed: ${Utils.extractErrorMessage(error)}`);
      throw error;
    }
  });

  test.beforeEach(async ({ loginPage, searchPage }) => {
    await Utils.tryLoginUser(loginPage, username, username, 'beforeEach failed');
    await searchPage.navigate();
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

  test.describe('Exact phrase', () => {
    const firstWord = `${Utils.random()}scary`;
    const secondWord = `${Utils.random()}fish`;
    const gapWord = `${Utils.random()}gigantic`;
    const adjacentWordsFileName = `phrase-ordered there are ${firstWord} ${secondWord} in the water`;
    const gapSeparatedWordsFileName = `gap-separated ${firstWord} ${gapWord} ${secondWord}`;
    const reversedWordsFileName = `reversed-words ${secondWord} ${firstWord}`;

    test.beforeAll(async () => {
      const fileNames = [adjacentWordsFileName, gapSeparatedWordsFileName, reversedWordsFileName];
      await nodesApi.createFiles(fileNames);
      await waitForNodesToBeIndexed(fileNames);
    });

    test('[XAT-21030] should match the exact phrase only when words are adjacent and in order', async ({ searchPage }) => {
      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.matchExactInput.fill(`${firstWord} ${secondWord}`);
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      await expect(searchPage.dataTable.getRowByName(adjacentWordsFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowLocator).toHaveCount(1);
      await expect(searchPage.dataTable.getRowByName(gapSeparatedWordsFileName)).toBeHidden();
      await expect(searchPage.dataTable.getRowByName(reversedWordsFileName)).toBeHidden();

      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.matchExactInput.fill(`${secondWord} ${firstWord}`);
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      await expect(searchPage.dataTable.getRowByName(reversedWordsFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowLocator).toHaveCount(1);
      await expect(searchPage.dataTable.getRowByName(adjacentWordsFileName)).toBeHidden();
      await expect(searchPage.dataTable.getRowByName(gapSeparatedWordsFileName)).toBeHidden();
    });
  });

  test.describe('Exclude', () => {
    const excludedWord = `${Utils.random()}banana`;
    const otherWord = `${Utils.random()}orange`;
    const excludedWordFileName = `${excludedWord} one`;
    const otherWordFileName = `${otherWord} two`;

    const sharedWord = `${Utils.random()}common`;
    const lowerCaseWord = `${Utils.random()}banana`;
    const unrelatedWord = `${Utils.random()}orange`;
    const lowerCaseWordFileName = `${sharedWord} ${lowerCaseWord} one`;
    const unrelatedWordFileName = `${sharedWord} ${unrelatedWord} two`;

    const titleWord = `${Utils.random()}ttl`;
    const titledFileName = `${sharedWord} three`;
    const untitledFileName = `${sharedWord} four`;

    test.beforeAll(async () => {
      const fileNames = [excludedWordFileName, otherWordFileName, lowerCaseWordFileName, unrelatedWordFileName, untitledFileName];
      await nodesApi.createFiles(fileNames);
      await nodesApi.createFile(titledFileName, undefined, titleWord);
      await waitForNodesToBeIndexed([...fileNames, titledFileName]);
    });

    test('[XAT-21032] should hide the excluded file when Exclude is used with no other term', async ({ searchPage }) => {
      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.excludeInput.fill(excludedWord);
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      await searchPage.dataTable.goThroughPagesLookingForRowWithName(otherWordFileName);
      await expect(searchPage.dataTable.getRowByName(otherWordFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowByName(excludedWordFileName)).toBeHidden();
    });

    test('[XAT-21033] should exclude regardless of the letter case of the excluded word', async ({ searchPage }) => {
      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.matchAnyInput.fill(sharedWord);
      await searchPage.searchFiltersLogic.excludeInput.fill(lowerCaseWord.toUpperCase());
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      await expect(searchPage.dataTable.getRowByName(unrelatedWordFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowByName(lowerCaseWordFileName)).toBeHidden();
    });

    test('[XAT-21034] should keep untitled files when excluding by title', async ({ searchPage }) => {
      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.matchAnyInput.fill(sharedWord);
      await searchPage.searchFiltersLogic.excludeInput.fill(titleWord);
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      await expect(searchPage.dataTable.getRowByName(untitledFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowByName(titledFileName)).toBeHidden();
    });
  });

  test.describe('Match All with Exclude', () => {
    const bigWord = `${Utils.random()}big`;
    const yellowWord = `${Utils.random()}yellow`;
    const bananaWord = `${Utils.random()}banana`;
    const allThreeWordsFileName = `phrase-match ${bigWord} ${yellowWord} ${bananaWord}`;
    const bigAndBananaFileName = `single-match ${bigWord} ${bananaWord}`;
    const yellowAndBananaFileName = `only-yellow-banana ${yellowWord} ${bananaWord}`;

    test.beforeAll(async () => {
      const fileNames = [allThreeWordsFileName, bigAndBananaFileName, yellowAndBananaFileName];
      await nodesApi.createFiles(fileNames);
      await waitForNodesToBeIndexed(fileNames);
    });

    test('[XAT-21035] should combine Match All with Exclude (AND NOT)', async ({ searchPage }) => {
      await searchPage.searchFilters.logicFilter.click();
      await searchPage.searchFiltersLogic.matchAllInput.fill(bananaWord);
      await searchPage.searchFiltersLogic.excludeInput.fill(bigWord);
      await searchPage.searchMenuCard.menuCardApply.click();
      await searchPage.dataTable.spinnerWaitForReload();

      await expect(searchPage.dataTable.getRowByName(yellowAndBananaFileName)).toBeVisible();
      await expect(searchPage.dataTable.getRowLocator).toHaveCount(1);
      await expect(searchPage.dataTable.getRowByName(allThreeWordsFileName)).toBeHidden();
      await expect(searchPage.dataTable.getRowByName(bigAndBananaFileName)).toBeHidden();
    });
  });
});
