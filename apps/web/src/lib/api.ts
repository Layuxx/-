import { getConfig } from './config';

// API 配置
export const API_CONFIG = {
  BASE_URL: getConfig().api.baseUrl,
  TIMEOUT: getConfig().api.timeout,
} as const;

// API 接口定义
export const API_ENDPOINTS = {
  PROJECTS: '/api/projects',
} as const;

// 通用 API 响应类型（适配后端 Result 类）
export interface ApiResponse<T = any> {
  code: number; // 1表示成功，0表示失败
  msg?: string; // 错误信息
  data: T; // 响应数据
}

// 后端返回的 Result 类结构
export interface Result<T = any> {
  code: number;
  msg: string;
  data: T;
}

// 成功响应的处理
export const handleSuccessResponse = <T>(result: Result<T>): T => {
  if (result.code !== 1) {
    throw new Error(result.msg || '操作失败');
  }
  return result.data;
};

// 项目接口类型定义
export interface Project {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: number;
}

// 项目内容接口定义
export interface ProjectContent {
  id: number;
  projectId: number;
  data: string;
}

// 项目元数据用于前端显示
export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

// HTTP 请求类
class ApiClient {
  private baseURL: string;
  private timeout: number;

  constructor(baseURL: string = API_CONFIG.BASE_URL, timeout: number = API_CONFIG.TIMEOUT) {
    this.baseURL = baseURL;
    this.timeout = timeout;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json() as Result<T>;

      // 检查后端返回的业务状态
      if (result.code !== 1) {
        throw new Error(result.msg || '操作失败');
      }

      return result.data;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('请求超时，请检查网络连接');
        }
        throw error;
      }
      throw new Error('网络请求失败');
    }
  }

  // GET 请求
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  // POST 请求
  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // PUT 请求
  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // DELETE 请求
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// 创建 API 客户端实例
export const apiClient = new ApiClient();

// 项目相关 API 服务
export const projectApi = {
  // 获取所有项目列表
  getProjects: async (): Promise<Project[]> => {
    return apiClient.get<Project[]>(API_ENDPOINTS.PROJECTS + '/get');
  },

  // 创建新项目
  createProject: async (name: string): Promise<number> => {
    return apiClient.post<number>(API_ENDPOINTS.PROJECTS + '/create', name);
  },

  // 获取项目内容
  getProjectContent: async (projectId: number): Promise<string> => {
    const url = `${API_ENDPOINTS.PROJECTS}/${projectId}/content`;
    console.log('🌐 请求项目内容 URL:', url);

    try {
      const response = await apiClient.get<string>(url);
      console.log('📦 API 返回的原始数据:', response);
      console.log('📊 数据类型:', typeof response);
      console.log('🔍 数据内容长度:', response?.length);
      return response;
    } catch (error) {
      console.error('❌ 获取项目内容失败:', error);
      throw error;
    }
  },

  // 保存项目内容
  saveProjectContent: async (projectId: number, data: string): Promise<void> => {
    return apiClient.post<void>(`${API_ENDPOINTS.PROJECTS}/${projectId}/content`, data);
  },

  // 删除项目
  deleteProject: async (projectId: number): Promise<void> => {
    return apiClient.delete<void>(`${API_ENDPOINTS.PROJECTS}/${projectId}`);
  },
};

// 前端存储 API（用于向后端存储兼容）
export const storageApi = {
  // 获取所有项目列表（同时从后端获取，如果失败则使用本地存储）
  getProjects: async (): Promise<ProjectMeta[]> => {
    try {
      const backendProjects = await projectApi.getProjects();
      // 将后端项目格式转换为前端格式
      return backendProjects.map(p => ({
        id: p.id.toString(),
        name: p.name,
        createdAt: new Date(p.createdAt).getTime(),
        updatedAt: new Date(p.updatedAt).getTime(),
      }));
    } catch (error) {
      console.warn('后端项目获取失败，使用本地存储:', error);
      // 如果后端不可用，回退到本地存储
      return getLocalProjects();
    }
  },

  // 创建新项目
  createProject: async (name: string): Promise<ProjectMeta> => {
    try {
      const projectId = await projectApi.createProject(name);
      return {
        id: projectId.toString(),
        name,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    } catch (error) {
      console.warn('后端项目创建失败，使用本地存储:', error);
      return createLocalProject(name);
    }
  },

  // 删除项目
  deleteProject: async (id: string): Promise<void> => {
    try {
      const projectId = parseInt(id);
      await projectApi.deleteProject(projectId);
      // 同时删除本地存储的数据
      localStorage.removeItem('drawnix_project_data_' + id);
    } catch (error) {
      console.warn('后端项目删除失败，删除本地存储:', error);
      deleteLocalProject(id);
    }
  },

  // 获取项目数据
  getProjectData: async (id: string): Promise<any[]> => {
    try {
      const projectId = parseInt(id);
      console.log('🔍 从后端获取项目数据，项目ID:', projectId);

      const data = await projectApi.getProjectContent(projectId);
      console.log('📦 后端返回的原始数据:', data);
      console.log('📊 数据类型:', typeof data);
      console.log('🔍 数据内容长度:', data?.length);

      if (!data || data === 'null' || data === 'undefined') {
        console.log('⚠️ 数据为空，返回空数组');
        return [];
      }

      // 处理双重转义的字符串
      let parsedData: any;
      try {
        parsedData = JSON.parse(data);
        if (typeof parsedData === 'string') {
          parsedData = JSON.parse(parsedData);
        }
      } catch (parseError) {
        console.warn('⚠️ JSON 解析失败，返回原始数据:', parseError);
        return [];
      }

      console.log('✅ JSON解析后的数据:', parsedData);
      console.log('🔍 解析后数据类型:', typeof parsedData);
      console.log('🔍 解析后是否为数组:', Array.isArray(parsedData));

      let result: any[] = [];
      if (Array.isArray(parsedData)) {
        result = parsedData;
      } else if (parsedData) {
        // 如果解析后的数据不是数组但存在，包装成数组
        result = [parsedData];
      }

      console.log('🎯 最终返回的数据:', result);
      console.log('📈 数组长度:', result.length);

      return result;
    } catch (error) {
      console.warn('❌ 后端项目数据获取失败，使用本地存储:', error);
      console.log('🔄 尝试从本地存储获取数据...');
      return getLocalProjectData(id);
    }
  },

  // 保存项目数据
  saveProjectData: async (id: string, data: any[]): Promise<void> => {
    try {
      const projectId = parseInt(id);
      const jsonData = JSON.stringify(data);
      await projectApi.saveProjectContent(projectId, jsonData);
    } catch (error) {
      console.warn('后端项目数据保存失败，使用本地存储:', error);
      saveLocalProjectData(id, data);
    }
  },
};

// 本地存储辅助函数（作为后端不可用时的后备方案）
const getLocalProjects = (): ProjectMeta[] => {
  try {
    const list = localStorage.getItem('drawnix_projects_list');
    return list ? JSON.parse(list) : [];
  } catch (e) {
    return [];
  }
};

const createLocalProject = (name: string): ProjectMeta => {
  const projects = getLocalProjects();
  const newProject: ProjectMeta = {
    id: Date.now().toString(),
    name,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  projects.unshift(newProject);
  localStorage.setItem('drawnix_projects_list', JSON.stringify(projects));
  return newProject;
};

const deleteLocalProject = (id: string) => {
  const projects = getLocalProjects().filter(p => p.id !== id);
  localStorage.setItem('drawnix_projects_list', JSON.stringify(projects));
  localStorage.removeItem('drawnix_project_data_' + id);
};

const getLocalProjectData = (id: string): any[] => {
  try {
    const data = localStorage.getItem('drawnix_project_data_' + id);
    if (!data || data === 'null' || data === 'undefined') {
      return [];
    }
    const parsedData = JSON.parse(data);
    return Array.isArray(parsedData) ? parsedData : [];
  } catch (e) {
    return [];
  }
};

const saveLocalProjectData = (id: string, data: any[]) => {
  localStorage.setItem('drawnix_project_data_' + id, JSON.stringify(data));

  // 更新修改时间
  const projects = getLocalProjects();
  const project = projects.find(p => p.id === id);
  if (project) {
    project.updatedAt = Date.now();
    localStorage.setItem('drawnix_projects_list', JSON.stringify(projects));
  }
};