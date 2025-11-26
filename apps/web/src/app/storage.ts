import { PlaitElement } from '@plait/core';
import { storageApi } from '../lib/api';

export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

// 获取所有项目列表
export const getProjects = async (): Promise<ProjectMeta[]> => {
  return await storageApi.getProjects();
};

// 创建新项目
export const createProject = async (name: string): Promise<ProjectMeta> => {
  return await storageApi.createProject(name);
};

// 删除项目
export const deleteProject = async (id: string): Promise<void> => {
  return await storageApi.deleteProject(id);
};

// 获取某个项目的数据
export const getProjectData = async (id: string): Promise<PlaitElement[]> => {
  return await storageApi.getProjectData(id);
};

// 保存项目数据
export const saveProjectData = async (id: string, data: PlaitElement[]): Promise<void> => {
  return await storageApi.saveProjectData(id, data);
};

// 导出本地存储函数（用于向后兼容或特殊场景）
export const getProjectsLocal = (): ProjectMeta[] => {
  const list = localStorage.getItem('drawnix_projects_list');
  return list ? JSON.parse(list) : [];
};

export const getProjectDataLocal = (id: string): PlaitElement[] => {
  try {
    const data = localStorage.getItem('drawnix_project_data_' + id);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};