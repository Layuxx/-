import { PlaitElement } from '@plait/core';

export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

const PROJECTS_KEY = 'drawnix_projects_list';
const DATA_PREFIX = 'drawnix_project_data_';

// 获取所有项目列表
export const getProjects = (): ProjectMeta[] => {
  try {
    const list = localStorage.getItem(PROJECTS_KEY);
    return list ? JSON.parse(list) : [];
  } catch (e) {
    return [];
  }
};

// 创建新项目
export const createProject = (name: string): ProjectMeta => {
  const projects = getProjects();
  const newProject: ProjectMeta = {
    id: Date.now().toString(), // 简单的 ID 生成
    name,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  
  projects.unshift(newProject); // 加到最前面
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  return newProject;
};

// 删除项目
export const deleteProject = (id: string) => {
  const projects = getProjects().filter(p => p.id !== id);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  localStorage.removeItem(DATA_PREFIX + id); // 清除数据
};

// 获取某个项目的数据
export const getProjectData = (id: string): PlaitElement[] => {
  try {
    const data = localStorage.getItem(DATA_PREFIX + id);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

// 保存项目数据
export const saveProjectData = (id: string, data: PlaitElement[]) => {
  localStorage.setItem(DATA_PREFIX + id, JSON.stringify(data));
  
  // 更新修改时间
  const projects = getProjects();
  const project = projects.find(p => p.id === id);
  if (project) {
    project.updatedAt = Date.now();
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  }
};