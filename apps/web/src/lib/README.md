# Smart Flowchart 前端集成指南

## 项目概述

这是一个基于 React 和 TypeScript 的智能流程图前端应用，集成了后端 API 支持，实现了画布项目的云端存储和管理。

## 后端接口对接

### 已对接的后端接口

前端已成功对接以下后端接口：

1. **获取项目列表**
   - 接口：`GET /api/projects/get`
   - 描述：获取所有项目列表
   - 前端调用：`projectApi.getProjects()`

2. **创建新项目**
   - 接口：`POST /api/projects/create?name={projectName}`
   - 描述：创建新项目
   - 前端调用：`projectApi.createProject(name)`

3. **获取项目内容**
   - 接口：`GET /api/projects/{id}/content`
   - 描述：获取指定项目的画布数据
   - 前端调用：`projectApi.getProjectContent(id)`

4. **保存项目内容**
   - 接口：`POST /api/projects/{id}/content`
   - 描述：保存画布数据到后端
   - 前端调用：`projectApi.saveProjectContent(id, data)`

5. **删除项目**
   - 接口：`DELETE /api/projects/{id}`
   - 描述：删除指定项目
   - 前端调用：`projectApi.deleteProject(id)`

### 配置说明

#### 1. 后端地址配置

编辑 `apps/web/src/lib/config.ts` 文件：

```typescript
export const APP_CONFIG = {
  api: {
    baseUrl: 'http://localhost:8080', // 修改为您的后端服务地址
    timeout: 10000, // 请求超时时间（毫秒）
    retryCount: 3, // 失败重试次数
  },
  // ... 其他配置
};
```

#### 2. 后端运行要求

确保您的后端服务：
- 运行在 `http://localhost:8080`（或您配置的地址）
- 支持跨域访问（已设置 `@CrossOrigin(origins = "*")`）
- 提供 `/api/projects` 相关接口

## 功能特性

### 1. 智能降级处理
- 当后端服务不可用时，自动降级到本地存储
- 保证应用的离线可用性
- 提供错误处理和用户反馈

### 2. 数据同步
- 优先使用后端存储
- 失败时自动切换到本地存储
- 恢复后端连接后可手动同步数据

### 3. 异步操作支持
- 所有数据操作都支持异步调用
- 提供加载状态和错误处理
- 保证良好的用户体验

## 文件结构

```
apps/web/src/
├── lib/
│   ├── api.ts          # API 请求封装
│   ├── config.ts       # 应用配置
│   └── README.md       # 本文档
├── app/
│   ├── storage.ts      # 存储服务（已更新为支持后端）
│   ├── app.tsx         # 主应用组件
│   ├── project-dashboard.tsx  # 项目仪表板
│   └── ...
```

## 开发说明

### 1. 数据类型定义

```typescript
// 项目元数据
export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

// 后端项目实体
export interface Project {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: number;
}
```

### 2. API 使用示例

```typescript
import { projectApi } from '../lib/api';

// 获取项目列表
const projects = await projectApi.getProjects();

// 创建项目
const newProjectId = await projectApi.createProject('新项目');

// 保存项目数据
await projectApi.saveProjectContent(projectIdId, JSON.stringify(data));
```

### 3. 错误处理

```typescript
try {
  const projects = await projectApi.getProjects();
  // 处理数据
} catch (error) {
  console.error('获取项目列表失败:', error);
  // 显示错误提示给用户
}
```

## 部署说明

### 生产环境部署

1. 修改后端地址为生产环境地址
2. 构建前端应用
3. 部署到 Web 服务器

### 环境变量支持

可以通过环境变量配置后端地址：

```bash
# .env 文件
REACT_APP_API_URL=https://your-production-api.com
```

然后在配置文件中使用：

```typescript
export const APP_CONFIG = {
  api: {
    baseUrl: process.env.REACT_APP_API_URL || 'http://localhost:8080',
    timeout: 10000,
  },
};
```

## 注意事项

1. **CORS 设置**：后端已配置跨域支持，确保前端可以正常访问
2. **数据格式**：画布数据以 JSON 格式存储和传输
3. **错误处理**：所有 API 调用都包含错误处理，建议在实际使用中添加用户友好的错误提示
4. **网络请求**：配置了请求超时和重试机制，确保网络异常时的稳定性

## 扩展开发

如果需要添加新的后端接口：

1. 在 `ProjectController.java` 中添加新的接口方法
2. 在 `api.ts` 中添加对应的 API 调用方法
3. 更新相关的前端组件和逻辑
4. 添加相应的错误处理和类型定义

## 技术支持

如遇问题，请检查：
1. 后端服务是否正常运行
2. 后端地址配置是否正确
3. 网络连接是否正常
4. 浏览器控制台是否有错误信息