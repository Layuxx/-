import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Drawnix } from '@drawnix/drawnix';
import { BoardChangeData } from '@plait-board/react-board';
import { ProjectDashboard } from './project-dashboard';
import { getProjectData, saveProjectData, getProjects, ProjectMeta } from './storage';
import { PlaitElement } from '@plait/core';
import { projectApi } from '../lib/api';

export function App() {
  // 所有状态变量必须在组件开始处声明
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [data, setData] = useState<PlaitElement[]>([]);
  const [projectMeta, setProjectMeta] = useState<ProjectMeta | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const latestDataRef = useRef<PlaitElement[]>([]);
  const navRef = useRef<HTMLDivElement>(null);

  // 调试：显示当前数据状态
  useEffect(() => {
    console.log('📊 当前数据显示状态:', {
      dataLength: data.length,
      dataType: typeof data,
      isArray: Array.isArray(data),
      firstElement: data[0],
      dataContent: data,
      isLoading: isLoading,
      currentProjectId: currentProjectId
    });

    // 如果数据不为空但 isLoading 仍然为 true，手动关闭加载状态
    if (data.length > 0 && isLoading) {
      console.log('🚨 数据已加载但 isLoading 仍为 true，手动关闭加载状态');
      setIsLoading(false);
    }
  }, [data, isLoading, currentProjectId]);

  useEffect(() => {
    if (currentProjectId) {
      loadProjectData(currentProjectId);
    }
  }, [currentProjectId]);

  const loadProjectData = async (projectId: string) => {
    setIsLoading(true);
    try {
      console.log('🔄 开始加载数据，项目ID:', projectId);

      const [savedData, allProjects] = await Promise.all([
        getProjectData(projectId),
        getProjects()
      ]);

      console.log('📦 原始数据:', savedData);
      console.log('📋 项目列表:', allProjects);
      console.log('📊 数据类型:', typeof savedData);
      console.log('🔍 是否为数组:', Array.isArray(savedData));

      // 确保 savedData 是数组，并且处理类型转换
      let dataArray: any[] = [];
      if (Array.isArray(savedData)) {
        dataArray = savedData;
      } else if (savedData) {
        // 如果 savedData 不是数组但存在，尝试转换为数组
        dataArray = [savedData];
      }

      console.log('✅ 处理后的数组数据:', dataArray);
      console.log('📈 数组长度:', dataArray.length);

      const meta = allProjects.find(p => p.id === projectId) || null;
      console.log('🏷️ 项目元数据:', meta);

      setProjectMeta(meta);
      setData(dataArray);
      setHasUnsavedChanges(false);

      console.log('✅ 数据加载完成，状态设置完毕');
    } catch (error) {
      console.error('❌ 加载项目数据失败:', error);
      // 加载失败时使用空数组
      setData([]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 核心代码：处理鼠标在导航栏上的移动 ---
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = nav.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // 设置 CSS 变量
      nav.style.setProperty('--mouse-x', `${x}px`);
      nav.style.setProperty('--mouse-y', `${y}px`);
    };

    nav.addEventListener('mousemove', handleMouseMove);
    return () => {
      nav.removeEventListener('mousemove', handleMouseMove);
    };
  }, [currentProjectId]); 
  // ---------------------------------------

  const handleChange = useCallback((changeData: BoardChangeData) => {
    setHasUnsavedChanges(true);
    latestDataRef.current = changeData.children;
  }, []);
  
  // 保存到后端的函数
  const saveToBackend = async () => {
    if (!currentProjectId) return;

    setIsSaving(true);
    try {
      const projectId = parseInt(currentProjectId);
      const jsonData = JSON.stringify(latestDataRef.current.length > 0 ? latestDataRef.current : data);
      await projectApi.saveProjectContent(projectId, jsonData);
      setHasUnsavedChanges(false);
      console.log('数据已保存到后端');
    } catch (error) {
      console.error('保存到后端失败:', error);
      // 如果后端保存失败，保存到本地
      await saveProjectData(currentProjectId, latestDataRef.current.length > 0 ? latestDataRef.current : data);
      setHasUnsavedChanges(false);
      console.log('数据已保存到本地');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (currentProjectId) {
      try {
        await saveToBackend();
      } catch (error) {
        console.error('保存项目数据失败:', error);
      }
    }
  };

  const handleBackToDashboard = async () => {
    if (hasUnsavedChanges) {
        if (!confirm('您有未保存的修改，确定要退出吗？')) return;
    }
    setIsLoading(true);
    try {
        setCurrentProjectId(null);
    } catch (error) {
        console.error('返回仪表板失败:', error);
    } finally {
        setIsLoading(false);
    }
  };

  if (!currentProjectId) {
    return <ProjectDashboard onSelectProject={setCurrentProjectId} />;
  }

  return (
    <div className="editor-layout">
      <style>{`
        .editor-layout {
          width: 100vw;
          height: 100vh;
          display: flex;
          flex-direction: column;
          background: #f1f5f9; /* 浅色背景，突出玻璃感 */
          overflow: hidden;
        }

        /* 顶部导航栏 (流式布局) */
        .top-navigation {
          height: 64px;
          /* 基础磨砂玻璃背景 */
          background: rgba(255, 255, 255, 0.65);
          backdrop-filter: blur(16px) saturate(180%);
          -webkit-backdrop-filter: blur(16px) saturate(180%);
          
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          z-index: 20; 
          flex-shrink: 0;
          position: relative;
          transition: border-color 0.3s;
          
          /* 默认边框颜色 */
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 0 4px 30px rgba(0, 0, 0, 0.03); 
        }

        /* --- ✨ iOS 液态玻璃光效层 ✨ --- */
        
        /* 1. 环境光晕 (Ambient Glow) */
        .top-navigation::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          opacity: 0; 
          transition: opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1);
          pointer-events: none;
          z-index: 0;
          
          /* 这是一个巨大的、柔和的彩色光斑，跟随鼠标移动 */
          background: radial-gradient(
            800px circle at var(--mouse-x) var(--mouse-y), 
            rgba(59, 130, 246, 0.08), /* 核心淡蓝 */
            rgba(139, 92, 246, 0.05), /* 边缘淡紫 */
            transparent 60%
          );
        }

        /* 2. 高光反射 (Specular Reflection) */
        .top-navigation::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          opacity: 0;
          transition: opacity 0.3s;
          pointer-events: none;
          z-index: 0;
          mix-blend-mode: overlay; /* 叠加模式 */
          
          /* 这是一个较小的、锐利的白色反光，模拟光源直射 */
          background: radial-gradient(
            400px circle at var(--mouse-x) var(--mouse-y), 
            rgba(255, 255, 255, 0.8) 0%,
            rgba(255, 255, 255, 0.1) 40%,
            transparent 80%
          );
        }

        /* 3. 边框流光 (Border Flow) - 使用额外的 div 来实现 */
        .glass-border {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 1px;
          background: radial-gradient(
            200px circle at var(--mouse-x) 0, 
            rgba(59, 130, 246, 0.8), /* 鼠标正下方边框高亮 */
            rgba(226, 232, 240, 0.5) 50%,
            transparent 100%
          );
          opacity: 0;
          transition: opacity 0.3s;
          pointer-events: none;
          z-index: 2;
        }

        /* 鼠标悬停时激活所有光效 */
        .top-navigation:hover::before,
        .top-navigation:hover::after,
        .top-navigation:hover .glass-border {
          opacity: 1;
        }

        /* --------------------------- */

        /* 左侧返回区 */
        .left-section {
          display: flex;
          align-items: center;
          gap: 16px;
          position: relative;
          z-index: 1; /* 确保文字在光晕之上 */
        }

        /* 右侧功能区 */
        .right-section {
          display: flex;
          align-items: center;
          gap: 12px;
          position: relative;
          z-index: 1; /* 确保文字在光晕之上 */
        }

        .back-btn {
          border: 1px solid transparent;
          background: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 12px;
          color: #64748b;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 1px 2px rgba(0,0,0,0.05);
        }
        .back-btn:hover {
          background: rgba(255, 255, 255, 0.9);
          color: #334155;
          transform: scale(1.05);
          box-shadow: 0 4px 12px rgba(0,0,0,0.08);
          border-color: rgba(59, 130, 246, 0.2);
        }
        .back-btn:active {
          transform: scale(0.95);
        }

        .divider {
          width: 1px;
          height: 24px;
          background: rgba(148, 163, 184, 0.3);
        }

        .project-info {
          display: flex;
          flex-direction: column;
        }
        .project-name {
          font-size: 16px;
          font-weight: 700;
          color: #1e293b;
          line-height: 1.2;
          letter-spacing: -0.02em;
        }
        .last-edited {
          font-size: 12px;
          color: #64748b;
          font-weight: 500;
        }

        /* 状态指示器 - 胶囊样式 */
        .status-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          padding: 6px 14px;
          border-radius: 20px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          font-weight: 600;
          /* 玻璃态胶囊 */
          background: rgba(255, 255, 255, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.6);
          box-shadow: 0 2px 8px rgba(0,0,0,0.02);
          position: relative;
          z-index: 1;
        }
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          transition: background 0.3s;
          position: relative;
        }

        /* 保存按钮样式 */
        .save-btn {
          border: 1px solid transparent;
          background: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px 16px;
          border-radius: 12px;
          color: #3b82f6;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          font-size: 14px;
          font-weight: 600;
          box-shadow: 0 1px 2px rgba(0,0,0,0.05);
          position: relative;
          z-index: 1;
        }

        .save-btn:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.9);
          color: #1d4ed8;
          transform: scale(1.05);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
          border-color: rgba(59, 130, 246, 0.2);
        }

        .save-btn:active:not(:disabled) {
          transform: scale(0.95);
        }

        .save-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .save-btn .btn-icon {
          width: 16px;
          height: 16px;
          margin-right: 6px;
        }

        .save-btn .btn-text {
          margin-right: 4px;
        }

        /* 保存中动画 */
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .save-btn .spinner {
          animation: spin 1s linear infinite;
        }
        
        /* 状态灯呼吸动画 */
        @keyframes pulse-amber {
          0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0); }
          100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }
        }
        @keyframes pulse-green {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }

        .status-unsaved {
          color: #d97706;
          background: rgba(255, 251, 235, 0.6);
          border-color: rgba(252, 211, 77, 0.3);
        }
        .status-unsaved .status-dot {
          background: #f59e0b;
          animation: pulse-amber 2s infinite;
        }

        .status-saved {
          color: #059669;
          background: rgba(236, 253, 245, 0.6);
          border-color: rgba(110, 231, 183, 0.3);
        }
        .status-saved .status-dot {
          background: #10b981;
          animation: pulse-green 2s infinite;
        }

        /* 画布容器 */
        .canvas-wrapper {
          flex: 1;
          position: relative;
          background: #fff; 
          opacity: 1;
          transition: opacity 0.3s ease;
          overflow: hidden;
          box-shadow: inset 0 4px 12px rgba(0,0,0,0.02); /* 内部阴影增加层次 */
        }
        .canvas-wrapper.loading {
          opacity: 0;
        }
      `}</style>

      {/* 顶部导航 (绑定 ref 用于捕获鼠标位置) */}
      <div className="top-navigation" ref={navRef}>
        {/* 边框流光层 */}
        <div className="glass-border"></div>

        <div className="left-section">
          <button 
            className="back-btn"
            onClick={handleBackToDashboard}
            title="返回项目列表"
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <div className="divider"></div>
          
          <div className="project-info">
            <span className="project-name">{projectMeta?.name || '未命名画布'}</span>
            <span className="last-edited">
                {projectMeta ? `更新于 ${new Date(projectMeta.updatedAt).toLocaleTimeString()}` : '加载中...'}
            </span>
          </div>
        </div>

        {/* 右侧功能区 */}
        <div className="right-section">
          <button
            className="save-btn"
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChanges}
            title={hasUnsavedChanges ? '保存画布数据' : '数据已是最新'}
          >
            {isSaving ? (
              <>
                <svg className="spinner btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                保存中...
              </>
            ) : (
              <>
                <svg className="btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                保存
              </>
            )}
          </button>

          <div className={`status-badge ${hasUnsavedChanges ? 'status-unsaved' : 'status-saved'}`}>
            <div className="status-dot"></div>
            <span>
              {hasUnsavedChanges ? '未保存' : '已同步'}
            </span>
          </div>
        </div>
      </div>

      {/* 画布主体 */}
      <div className={`canvas-wrapper ${isLoading ? 'loading' : ''}`}>
        <Drawnix 
          key={currentProjectId} 
          value={data} 
          onChange={handleChange}
          onSave={handleSave}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      </div>
    </div>
  );
}

export default App;
