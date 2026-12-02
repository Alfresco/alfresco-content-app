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

import { DeletedNodeEntry } from '@alfresco/js-api';
import { ApiClientFactory } from './api-client-factory';
import { logger, Utils } from '../utils';

export class TrashcanApi {
  private readonly apiService = new ApiClientFactory();

  static async initialize(userName: string, password?: string): Promise<TrashcanApi> {
    const classObj = new TrashcanApi();
    await classObj.apiService.setUpAcaBackend(userName, password);
    return classObj;
  }

  /**
   * Empties the trashcan. Uses multiple batches 1000 nodes each.
   */
  async emptyTrashcan(): Promise<void> {
    try {
      const nodes = await this.apiService.trashCan.listDeletedNodes({ maxItems: 1000 });
      const ids = nodes?.list?.entries?.map((node) => node?.entry?.id).filter((id) => typeof id === 'string') ?? [];

      for (const id of ids) {
        await this.apiService.trashCan.deleteDeletedNode(id);
      }
    } catch (error) {
      logger.error(`User Actions - emptyTrashcan failed: ${Utils.extractErrorMessage(error)}`);
    }
  }

  /**
   * Checks every second whether the node is in the trashcan. Throws when it is still not there after all retries.
   * @param nodeId The ID of the deleted node.
   * @param retry How many times to check (default: 30, so about 30 seconds).
   */
  async waitForDeletedNode(nodeId: string, retry = 30): Promise<DeletedNodeEntry> {
    try {
      return await Utils.retryCall(() => this.apiService.trashCan.getDeletedNode(nodeId), retry, 1000);
    } catch (error) {
      logger.error(
        `${this.constructor.name} ${this.waitForDeletedNode.name}: node ${nodeId} not found in trashcan: ${Utils.extractErrorMessage(error)}`
      );
      throw error;
    }
  }
}
