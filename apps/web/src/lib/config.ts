// 应用配置文件
export const APP_CONFIG = {
  // 后端 API 配置
  api: {
    baseUrl: 'http://localhost:8080', // 修改为您的后端服务地址
    timeout: 10000, // 请求超时时间（毫秒）
    retryCount: 3, // 失败重试次数
  },

  // 应用配置
  app: {
    name: 'Smart Flowchart',
    version: '1.0.0',
    localStorageKey: {
      projects: 'drawnix_projects_list',
      dataPrefix: 'drawnix_project_data_',
    }
  },

  // 调试配置
  debug: {
    enableConsoleLog: true, // 是否启用控制台日志
    enableApiLog: true, // 是否记录 API 请求日志
  }
} as const;

// 创建配置类型
export type AppConfig = typeof APP_CONFIG;

// 获取当前配置
export const getConfig = (): AppConfig => {
  return APP_CONFIG;
};

// 更新配置
export const updateConfig = (newConfig: Partial<AppConfig>): void => {
  // 这里可以实现配置的运行时更新
  // 目前配置是只读的，需要修改源代码
  console.warn('配置为只读，请修改 config.ts 文件');
};