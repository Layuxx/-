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

// 通用 API 响应类型
export interface ApiResponse<T = any> {
  code: number;
  msg?: string;
  data: T;
}

// 后端返回的 Result 类结构
export interface Result<T = any> {
  code: number;
  msg: string;
  data: T;
}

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

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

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
  // 注意：这里将返回类型改为 any，因为可能是字符串也可能是已解析的对象
  getProjectContent: async (projectId: number): Promise<any> => {
    const url = `${API_ENDPOINTS.PROJECTS}/${projectId}/content`;
    console.log('🌐 请求项目内容 URL:', url);

    try {
      const response = await apiClient.get<any>(url);
      console.log('📦 API 返回的原始数据:', response);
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

// 前端存储 API
export const storageApi = {
  getProjects: async (): Promise<ProjectMeta[]> => {
    try {
      const backendProjects = await projectApi.getProjects();
      return backendProjects.map(p => ({
        id: p.id.toString(),
        name: p.name,
        createdAt: new Date(p.createdAt).getTime(),
        updatedAt: new Date(p.updatedAt).getTime(),
      }));
    } catch (error) {
      console.warn('后端项目获取失败，使用本地存储:', error);
      return getLocalProjects();
    }
  },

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

  deleteProject: async (id: string): Promise<void> => {
    try {
      const projectId = parseInt(id);
      await projectApi.deleteProject(projectId);
      localStorage.removeItem('drawnix_project_data_' + id);
    } catch (error) {
      console.warn('后端项目删除失败，删除本地存储:', error);
      deleteLocalProject(id);
    }
  },

  // 🔥 核心修改：智能解析逻辑 🔥
  getProjectData: async (id: string): Promise<any[]> => {
    try {
      const projectId = parseInt(id);
      console.log('🔍 从后端获取项目数据，项目ID:', projectId);

      const data = await projectApi.getProjectContent(projectId);
      console.log('📊 获取到的数据类型:', typeof data);

      // 1. 如果数据为空
      if (!data) {
        console.log('⚠️ 数据为空，返回空数组');
        return [];
      }

      // 2. 如果已经是数组（你的情况大概率走这里）
      if (Array.isArray(data)) {
        console.log('✅ 数据已经是数组，直接返回');
        return data;
      }

      // 3. 如果是对象但不是数组（例如被 {data: [...]} 包裹）
      if (typeof data === 'object') {
        if (data.data && Array.isArray(data.data)) {
           console.log('✅ 数据被包裹在 data 字段中，提取返回');
           return data.data;
        }
        // 如果是单个对象，包裹成数组返回
        console.log('✅ 数据是单个对象，包裹为数组');
        return [data];
      }

      // 4. 如果是字符串，才尝试解析
      if (typeof data === 'string') {
        try {
          let parsed = JSON.parse(data);
          // 处理双重序列化的情况
          if (typeof parsed === 'string') {
            parsed = JSON.parse(parsed);
          }
          
          if (Array.isArray(parsed)) return parsed;
          if (parsed && parsed.data && Array.isArray(parsed.data)) return parsed.data;
          
          return parsed ? [parsed] : [];
        } catch (parseError) {
          console.warn('⚠️ 字符串 JSON 解析失败:', parseError);
          return [];
        }
      }

      return [];
    } catch (error) {
      console.warn('❌ 后端获取失败，尝试本地存储:', error);
      return getLocalProjectData(id);
    }
  },

  saveProjectData: async (id: string, data: any[]): Promise<void> => {
    try {
      const projectId = parseInt(id);
      // 发送时，我们还是转成 JSON 字符串，这样后端可以用 String 接收
      const jsonData = JSON.stringify(data);
      await projectApi.saveProjectContent(projectId, jsonData);
    } catch (error) {
      console.warn('后端保存失败，使用本地存储:', error);
      saveLocalProjectData(id, data);
    }
  },
};

// --- 本地存储 (Fallback) ---
const getLocalProjects = (): ProjectMeta[] => {
  try {
    const list = localStorage.getItem('drawnix_projects_list');
    return list ? JSON.parse(list) : [];
  } catch (e) { return []; }
};

const createLocalProject = (name: string): ProjectMeta => {
  const projects = getLocalProjects();
  const newProject = {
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
    if (!data) return [];
    const parsedData = JSON.parse(data);
    return Array.isArray(parsedData) ? parsedData : [];
  } catch (e) { return []; }
};

const saveLocalProjectData = (id: string, data: any[]) => {
  localStorage.setItem('drawnix_project_data_' + id, JSON.stringify(data));
  // Update meta... (simplified)
};