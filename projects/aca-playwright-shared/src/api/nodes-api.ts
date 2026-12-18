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
import { NodeChildAssociationPaging, NodeEntry, NodePaging, NodesIncludeQuery, NodeBodyUpdate } from '@alfresco/js-api';
import { NodeContentTree, flattenNodeContentTree } from './node-content-tree';
import { logger, Utils } from '../utils';

export class NodesApi {
  private readonly apiService: ApiClientFactory;

  constructor() {
    this.apiService = new ApiClientFactory();
  }

  static async initialize(userName: string, password?: string): Promise<NodesApi> {
    const classObj = new NodesApi();
    await classObj.apiService.setUpAcaBackend(userName, password);
    return classObj;
  }

  async createFolder(
    name: string,
    parentId: string = '-my-',
    title: string = '',
    description: string = '',
    author: string = '',
    aspectNames: string[] = []
  ): Promise<NodeEntry> {
    try {
      return await this.createNode('cm:folder', name, parentId, title, description, null, author, true, aspectNames);
    } catch (error) {
      const message = `${this.constructor.name} ${this.createFolder.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async createFile(
    name: string,
    parentId: string = '-my-',
    title: string = '',
    description: string = '',
    author: string = '',
    majorVersion: boolean = true,
    aspectNames: string[] = []
  ): Promise<NodeEntry> {
    try {
      return await this.createNode('cm:content', name, parentId, title, description, null, author, majorVersion, aspectNames);
    } catch (error) {
      const message = `${this.constructor.name} ${this.createFile.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async createFiles(names: string[], relativePath = '/'): Promise<NodePaging> {
    try {
      return await this.createContent({ files: names }, relativePath);
    } catch (error) {
      const message = `${this.constructor.name} ${this.createFiles.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async createMultipleFiles(count: number, parentId = '-my-'): Promise<NodeEntry[]> {
    const createdFiles: NodeEntry[] = [];
    for (let i = 0; i < count; i++) {
      const file = await this.createFile(`file-${Utils.random()}-${i}`, parentId);
      if (file) {
        createdFiles.push(file);
      }
    }
    logger.info(
      `${this.constructor.name} ${this.createMultipleFiles.name}: created ${createdFiles.length} of ${count} files in parent "${parentId}"`
    );
    return createdFiles;
  }

  async createFolders(names: string[], relativePath = '/', parentId = '-my-'): Promise<NodePaging> {
    try {
      return await this.createContent({ folders: names }, relativePath, parentId);
    } catch (error) {
      const message = `${this.constructor.name} ${this.createFolders.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async deleteDeletedNode(name: string): Promise<void> {
    try {
      await this.apiService.trashCan.deleteDeletedNode(name);
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.deleteDeletedNode.name}: ${Utils.extractErrorMessage(error)}`);
    }
  }

  private async createNode(
    nodeType: string,
    name: string,
    parentId: string = '-my-',
    title: string = '',
    description: string = '',
    imageProps: any = null,
    author: string = '',
    majorVersion: boolean = true,
    aspectNames: string[] = []
  ): Promise<NodeEntry> {
    const nodeBody = {
      name,
      nodeType,
      relativePath: '/',
      properties: {
        'cm:title': title,
        'cm:description': description,
        'cm:author': author
      },
      aspectNames
    };
    if (imageProps) {
      nodeBody.properties = Object.assign(nodeBody.properties, imageProps);
    }

    try {
      return await this.apiService.nodes.createNode(parentId, nodeBody, {
        majorVersion
      });
    } catch (error) {
      if (JSON.stringify(error).includes('409')) {
        logger.warn(
          `${this.constructor.name} ${this.createNode.name}: node "${name}" already exists in parent "${parentId}", retrieving existing node`
        );
        const existingNodeId = await this.getNodeIdFromParent(name, parentId);
        if (existingNodeId) {
          return this.getNodeById(existingNodeId);
        }
      }
      const message = `${this.constructor.name} ${this.createNode.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async renameNode(nodeId: string, newName: string): Promise<NodeEntry | null> {
    try {
      return this.apiService.nodes.updateNode(nodeId, { name: newName });
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.renameNode.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  /**
   * Delete multiple nodes.
   * @param nodeIds The list of node IDs to delete.
   * @param permanent Delete permanently, without moving to the trashcan? (default: true)
   */
  async deleteNodes(nodeIds: string[], permanent: boolean = true): Promise<any> {
    try {
      await this.apiService.nodes.deleteNodes(nodeIds, { permanent });
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.deleteNodes.name}: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async updateNode(nodeId: string, nodeBodyUpdate: NodeBodyUpdate, opts?: NodesIncludeQuery): Promise<NodeEntry | null> {
    try {
      return await this.apiService.nodes.updateNode(nodeId, nodeBodyUpdate, opts);
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.updateNode.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async updateNodeContent(nodeId: string, content: string | Buffer, majorVersion = true, comment?: string, newName?: string): Promise<NodeEntry> {
    try {
      const opts: { [key: string]: string | boolean } = { majorVersion };
      if (comment !== undefined) {
        opts['comment'] = comment;
      }
      if (newName !== undefined) {
        opts['name'] = newName;
      }
      return await this.apiService.nodes.updateNodeContent(nodeId, content as unknown as string, opts); // NOSONAR
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.updateNodeContent.name}: ${Utils.extractErrorMessage(error)}`);
      return Promise.reject(error);
    }
  }

  /**
   * Delete all nodes of the currently logged in user
   * @param userNodeId The id of User node, all child nodes of "userNodeId" will be gathered as a list and deleted ( e.g.: "-my-" - User Homes folder)
   */
  async deleteCurrentUserNodes(): Promise<void> {
    try {
      const userNodes = (await this.getNodeChildren('-my-'))?.list?.entries ?? [];
      const userNodesIds = userNodes.map((nodeChild) => nodeChild.entry.id);
      await this.deleteNodes(userNodesIds);
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.deleteCurrentUserNodes.name}: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async checkoutNodes(nodeIds: string[]) {
    try {
      for (const nodeId of nodeIds) {
        await this.apiService.nodes.checkoutNode(nodeId);
      }
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.checkoutNodes.name}: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async cancelCheckout(nodeIds: string[]) {
    try {
      for (const nodeId of nodeIds) {
        await this.apiService.nodes.cancelCheckoutNode(nodeId);
      }
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.cancelCheckout.name}: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async isFileCheckedOutWithRetry(nodeId: string, expect: boolean): Promise<boolean> {
    const data = { expect, retry: 5 };
    let isCheckedOut = false;
    try {
      const check = async () => {
        const node = await this.getNodeById(nodeId);
        isCheckedOut = (node?.entry?.aspectNames ?? []).includes('cm:checkedOut');
        if (isCheckedOut !== data.expect) {
          return Promise.reject(new Error(`Checked-out state mismatch: expected=${data.expect}, actual=${isCheckedOut}`));
        }
        return Promise.resolve(isCheckedOut);
      };
      return await Utils.retryCall(check, data.retry);
    } catch {}
    return isCheckedOut;
  }

  async createContent(content: NodeContentTree, relativePath = '/', parentId = '-my-'): Promise<NodePaging> {
    try {
      return this.apiService.nodes.createNode(parentId, flattenNodeContentTree(content, relativePath) as any);
    } catch (error) {
      const message = `${this.constructor.name} ${this.createContent.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async getNodeById(id: string, opts?: NodesIncludeQuery): Promise<NodeEntry> {
    try {
      return this.apiService.nodes.getNode(id, opts);
    } catch (error) {
      const message = `${this.constructor.name} ${this.getNodeById.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async getRepositoryFolderId(): Promise<string> {
    try {
      const folder = (await this.createFolder(`e2e-deleteMe-${Utils.random()}`, '-my-')).entry;
      await this.deleteNodeById(folder.id);
      if (!folder.parentId) {
        throw new Error('getRepositoryFolderId: parent id (repository folder) is undefined');
      }
      return folder.parentId;
    } catch (error) {
      const message = `${this.constructor.name} ${this.getRepositoryFolderId.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async getNodeIdFromParent(name: string, parentId: string): Promise<string> {
    try {
      const children = (await this.getNodeChildren(parentId))?.list?.entries ?? [];
      return children.find((elem) => elem.entry.name === name)?.entry.id ?? '';
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.getNodeIdFromParent.name}: ${Utils.extractErrorMessage(error)}`);
      return '';
    }
  }

  private async getNodeChildren(nodeId: string): Promise<NodeChildAssociationPaging | null> {
    try {
      const opts = {
        include: ['properties']
      };
      return this.apiService.nodes.listNodeChildren(nodeId, opts);
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.getNodeChildren.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async deleteNodeById(id: string, permanent: boolean = true): Promise<void> {
    try {
      await this.apiService.nodes.deleteNode(id, { permanent });
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.deleteNodeById.name}: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async cleanupNodeTemplatesItems(nodeNames: string[]): Promise<void> {
    try {
      const templatesFolderId = await this.getNodeTemplatesFolderId();
      for (const nodeName of nodeNames) {
        const nodeId = await this.getNodeIdFromParent(nodeName, templatesFolderId);
        await this.deleteNodeById(nodeId);
      }
    } catch (error) {
      logger.error(`Admin Actions - cleanupNodeTemplatesItems failed: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async cleanupSpaceTemplatesItems(nodeNames: string[]): Promise<void> {
    try {
      const spaceTemplatesNodeId = await this.getSpaceTemplatesFolderId();
      for (const nodeName of nodeNames) {
        const nodeId = await this.getNodeIdFromParent(nodeName, spaceTemplatesNodeId);
        await this.deleteNodeById(nodeId);
      }
    } catch (error) {
      logger.error(`Admin Actions - cleanupSpaceTemplatesFolder failed: ${Utils.extractErrorMessage(error)}`);
    }
  }

  async getNodeTemplatesFolderId(): Promise<string> {
    try {
      return this.getNodeIdFromParent('Node Templates', await this.getDataDictionaryId());
    } catch (error) {
      logger.error(`Admin Actions - getNodeTemplatesFolderId failed: ${Utils.extractErrorMessage(error)}`);
      return '';
    }
  }

  async getSpaceTemplatesFolderId(): Promise<string> {
    try {
      return this.getNodeIdFromParent('Space Templates', await this.getDataDictionaryId());
    } catch (error) {
      logger.error(`Admin Actions - getSpaceTemplatesFolderId failed: ${Utils.extractErrorMessage(error)}`);
      return '';
    }
  }

  async getScriptsFolderId(): Promise<string> {
    return this.getNodeIdFromParent('Scripts', await this.getDataDictionaryId());
  }

  private async getDataDictionaryId(): Promise<string> {
    return this.getNodeIdFromParent('Data Dictionary', '-root-').catch((error) => {
      logger.error(`Admin Actions - getDataDictionaryId failed: ${Utils.extractErrorMessage(error)}`);
      return '';
    });
  }

  async setGranularPermission(nodeId: string, username: string, role: string, inheritPermissions = false): Promise<NodeEntry | null> {
    const data = {
      permissions: {
        isInheritanceEnabled: inheritPermissions,
        locallySet: [
          {
            authorityId: username,
            name: role
          }
        ]
      }
    };

    try {
      return this.apiService.nodes.updateNode(nodeId, data);
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.setGranularPermission.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async removeUserAccessOnNodeTemplate(nodeName: string): Promise<NodeEntry | null> {
    try {
      const templatesRootFolderId = await this.getNodeTemplatesFolderId();
      const nodeId: string = await this.getNodeIdFromParent(nodeName, templatesRootFolderId);

      return this.setInheritPermissions(nodeId, false);
    } catch (error) {
      logger.error(`Admin Actions - removeUserAccessOnNodeTemplate failed: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async removeUserAccessOnSpaceTemplate(nodeName: string): Promise<NodeEntry | null> {
    try {
      const templatesRootFolderId = await this.getSpaceTemplatesFolderId();
      const nodeId: string = await this.getNodeIdFromParent(nodeName, templatesRootFolderId);

      return this.setInheritPermissions(nodeId, false);
    } catch (error) {
      logger.error(`Admin Actions - removeUserAccessOnSpaceTemplate failed: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async setInheritPermissions(nodeId: string, inheritPermissions: boolean): Promise<NodeEntry | null> {
    const data = {
      permissions: {
        isInheritanceEnabled: inheritPermissions
      }
    };

    try {
      return this.apiService.nodes.updateNode(nodeId, data);
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.setInheritPermissions.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  private async addAspects(nodeId: string, aspectNames: string[]): Promise<NodeEntry | null> {
    try {
      return this.apiService.nodes.updateNode(nodeId, { aspectNames });
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.addAspects.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async createFileLink(originalNodeId: string, destinationId: string): Promise<NodeEntry | null> {
    const name = (await this.getNodeById(originalNodeId)).entry.name;
    const nodeBody = {
      name: `Link to ${name}.url`,
      nodeType: 'app:filelink',
      properties: {
        'cm:destination': originalNodeId
      }
    };

    try {
      const link = await this.apiService.nodes.createNode(destinationId, nodeBody);
      await this.addAspects(originalNodeId, ['app:linked']);
      return link;
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.createFileLink.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async createFolderLink(originalNodeId: string, destinationId: string): Promise<NodeEntry | null> {
    const name = (await this.getNodeById(originalNodeId)).entry.name;
    const nodeBody = {
      name: `Link to ${name}.url`,
      nodeType: 'app:folderlink',
      properties: {
        'cm:title': `Link to ${name}.url`,
        'cm:destination': originalNodeId,
        'cm:description': `Link to ${name}.url`,
        'app:icon': 'space-icon-link'
      }
    };

    try {
      const link = await this.apiService.nodes.createNode(destinationId, nodeBody);
      await this.addAspects(originalNodeId, ['app:linked']);
      return link;
    } catch (error) {
      logger.error(`${this.constructor.name} ${this.createFolderLink.name}: ${Utils.extractErrorMessage(error)}`);
      return null;
    }
  }

  async createLinkToFileName(originalFileName: string, originalFileParentId: string, destinationParentId?: string): Promise<NodeEntry | null> {
    destinationParentId ??= originalFileParentId;

    try {
      const nodeId = await this.getNodeIdFromParent(originalFileName, originalFileParentId);

      return this.createFileLink(nodeId, destinationParentId);
    } catch (error) {
      const message = `Admin Actions - createLinkToFileName failed : ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async createLinkToFolderName(originalFolderName: string, originalFolderParentId: string, destinationParentId?: string): Promise<NodeEntry | null> {
    destinationParentId ??= originalFolderParentId;

    try {
      const nodeId = await this.getNodeIdFromParent(originalFolderName, originalFolderParentId);
      return this.createFolderLink(nodeId, destinationParentId);
    } catch (error) {
      const message = `Admin Actions - createLinkToFolderName failed : ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async getNodeProperty(nodeId: string, property: string): Promise<string> {
    try {
      const node = await this.getNodeById(nodeId);
      return node.entry.properties?.[property] ?? '';
    } catch (error) {
      const message = `${this.constructor.name} ${this.getNodeProperty.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async clearNodeProperty(nodeId: string, property: string): Promise<void> {
    try {
      await this.apiService.nodes.updateNode(nodeId, { properties: { [property]: '' } });
    } catch (error) {
      const message = `${this.constructor.name} ${this.clearNodeProperty.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async isFileShared(nodeId: string): Promise<boolean> {
    try {
      const sharedId = await this.getNodeProperty(nodeId, 'qshare:sharedId');
      return sharedId !== '';
    } catch (error) {
      const message = `${this.constructor.name} ${this.isFileShared.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  private async getLockType(nodeId: string): Promise<string> {
    try {
      const lockType = await this.getNodeProperty(nodeId, 'cm:lockType');
      return lockType || '';
    } catch (error) {
      const message = `${this.constructor.name} ${this.getLockType.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }

  async isFileLockedWrite(nodeId: string): Promise<boolean> {
    try {
      return (await this.getLockType(nodeId)) === 'WRITE_LOCK';
    } catch (error) {
      const message = `${this.constructor.name} ${this.isFileLockedWrite.name}: ${Utils.extractErrorMessage(error)}`;
      logger.error(message);
      throw new Error(message);
    }
  }
}
