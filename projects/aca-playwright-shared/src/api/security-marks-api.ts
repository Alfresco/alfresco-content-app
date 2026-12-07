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

import { ApiClientFactory } from './api-client-factory';

type ClearanceOperation = 'ADD' | 'REMOVE';

export class SecurityMarksApi {
  private readonly apiService = new ApiClientFactory();

  static async initialize(userName: string, password?: string): Promise<SecurityMarksApi> {
    const classObj = new SecurityMarksApi();
    await classObj.apiService.setUpAcaBackend(userName, password);
    return classObj;
  }

  async createSecurityGroup(groupName: string, groupType = 'USER_REQUIRES_ANY'): Promise<string> {
    const securityGroup = await this.apiService.securityGroupsApi.createSecurityGroup({ groupName, groupType });
    if (!securityGroup.entry.id) {
      throw new Error(`${this.constructor.name} ${this.createSecurityGroup.name}: security group ${groupName} was not created`);
    }
    return securityGroup.entry.id;
  }

  async createSecurityMark(securityGroupId: string, markName: string): Promise<string> {
    const response = await this.apiService.securityMarksApi.createSecurityMarks(securityGroupId, [{ name: markName }]);
    const securityMark = 'entry' in response ? response.entry : response.list?.entries?.[0]?.entry;
    if (!securityMark) {
      throw new Error(`${this.constructor.name} ${this.createSecurityMark.name}: security mark ${markName} was not created`);
    }
    return securityMark.id;
  }

  async addClearance(authorityId: string, securityGroupId: string, securityMarkId: string): Promise<void> {
    await this.updateClearance(authorityId, securityGroupId, securityMarkId, 'ADD');
  }

  async removeClearance(authorityId: string, securityGroupId: string, securityMarkId: string): Promise<void> {
    await this.updateClearance(authorityId, securityGroupId, securityMarkId, 'REMOVE');
  }

  async deleteSecurityGroup(securityGroupId: string, securityMarkIds: string[] = []): Promise<void> {
    for (const securityMarkId of securityMarkIds) {
      await this.apiService.securityMarksApi.deleteSecurityMark(securityGroupId, securityMarkId);
    }
    await this.apiService.securityGroupsApi.deleteSecurityGroup(securityGroupId);
  }

  private async updateClearance(authorityId: string, securityGroupId: string, securityMarkId: string, op: ClearanceOperation): Promise<void> {
    await this.apiService.authorityClearanceApi.updateAuthorityClearance(authorityId, [{ groupId: securityGroupId, op, id: securityMarkId }]);
  }
}
