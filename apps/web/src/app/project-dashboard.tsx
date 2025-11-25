import React, { useState, useEffect, useRef } from 'react';
import { ProjectMeta, getProjects, createProject, deleteProject } from './storage';

/**
 * 🎨 粒子网络背景组件
 * 实现鼠标移动产生连线的交互特效
 */
const ParticleNetworkBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    
    // 粒子配置
    const particleCount = Math.floor((width * height) / 15000); // 根据屏幕面积自动调整数量
    const connectionDistance = 140;
    const mouseDistance = 180;

    let particles: { x: number; y: number; vx: number; vy: number; size: number }[] = [];
    let mouse = { x: -1000, y: -1000 };

    // 初始化粒子
    const initParticles = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.5, // 速度更慢，更优雅
          vy: (Math.random() - 0.5) * 0.5,
          size: Math.random() * 2 + 1,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      initParticles();
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove);
    resize();

    // 动画循环
    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      
      // 更新并绘制粒子
      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;

        // 边界反弹
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        // 绘制点
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.4)'; // slate-400
        ctx.fill();

        // 粒子间连线 (仅当距离够近且不太密集时)
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < connectionDistance) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(203, 213, 225, ${0.2 * (1 - dist / connectionDistance)})`; // slate-300
            ctx.lineWidth = 1;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }

        // 鼠标连线交互
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < mouseDistance) {
            ctx.beginPath();
            // 鼠标附近的连线更亮、更蓝，强调交互感
            ctx.strokeStyle = `rgba(59, 130, 246, ${0.4 * (1 - dist / mouseDistance)})`; // blue-500
            ctx.lineWidth = 1.5;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
            
            // 鼠标附近的点轻微放大
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(59, 130, 246, ${0.3 * (1 - dist / mouseDistance)})`;
            ctx.fill();
        }
      });

      requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position: 'fixed', top: 0, left: 0, zIndex: 0, pointerEvents: 'none' }} />;
};

// ------------------------------------------------------------

interface ProjectDashboardProps {
  onSelectProject: (id: string) => void;
}

export const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ onSelectProject }) => {
  const [projects, setProjects] = useState<ProjectMeta[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const projectList = await getProjects();
      setProjects(projectList);
    } catch (error) {
      console.error('加载项目列表失败:', error);
      // 显示错误提示
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const newProject = await createProject(newName);
      await loadProjects();
      setIsCreating(false);
      setNewName('');
      onSelectProject(newProject.id);
    } catch (error) {
      console.error('创建项目失败:', error);
      // 显示错误提示
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('确定要删除这个画布吗？数据无法恢复哦。')) {
      try {
        await deleteProject(id);
        await loadProjects();
      } catch (error) {
        console.error('删除项目失败:', error);
        // 显示错误提示
      }
    }
  };

  return (
    <div className="dashboard-container">
      <ParticleNetworkBackground />
      
      <style>{`
        .dashboard-container {
          min-height: 100vh;
          /* 浅灰渐变背景，给 Canvas 垫底 */
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          padding: 60px 40px;
          color: #1e293b;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          position: relative;
          overflow-x: hidden;
        }

        /* 玻璃拟态容器 */
        .content-wrapper {
          position: relative;
          z-index: 1; /* 确保在 Canvas 之上 */
          max-width: 1200px;
          margin: 0 auto;
        }

        .header {
          margin-bottom: 50px;
          text-align: left;
          position: relative;
        }
        
        /* 标题下方的装饰线 */
        .header::after {
          content: '';
          position: absolute;
          bottom: -15px;
          left: 0;
          width: 60px;
          height: 4px;
          background: #3b82f6;
          border-radius: 2px;
        }

        .title {
          font-size: 42px;
          font-weight: 800;
          /* 渐变文字 */
          background: linear-gradient(90deg, #1e293b 0%, #3b82f6 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin: 0 0 12px 0;
          letter-spacing: -0.03em;
        }
        
        .subtitle {
          color: #64748b;
          font-size: 18px;
          font-weight: 400;
          max-width: 600px;
          line-height: 1.6;
        }

        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 32px;
          padding-bottom: 40px;
        }

        /* 卡片高级样式 */
        .card {
          /* 玻璃拟态背景 */
          background: rgba(255, 255, 255, 0.7);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          
          border-radius: 20px;
          height: 220px;
          padding: 28px;
          display: flex;
          flex-direction: column;
          position: relative;
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); /* 弹性动画 */
          box-shadow: 
            0 4px 6px -1px rgba(0, 0, 0, 0.05), 
            0 2px 4px -1px rgba(0, 0, 0, 0.03),
            inset 0 0 0 1px rgba(255, 255, 255, 0.5); /* 内发光边框 */
          cursor: pointer;
          overflow: hidden;
        }

        .card:hover {
          transform: translateY(-8px) scale(1.02);
          background: rgba(255, 255, 255, 0.9);
          box-shadow: 
            0 20px 25px -5px rgba(59, 130, 246, 0.15), 
            0 10px 10px -5px rgba(59, 130, 246, 0.05),
            inset 0 0 0 1px rgba(255, 255, 255, 0.8);
        }
        
        /* 新建卡片特殊样式 */
        .create-card {
          background: rgba(255, 255, 255, 0.4);
          border: 2px dashed rgba(148, 163, 184, 0.5);
          justify-content: center;
          align-items: center;
          color: #64748b;
          box-shadow: none;
        }
        
        .create-card:hover {
          border-color: #3b82f6;
          color: #3b82f6;
          background: rgba(59, 130, 246, 0.05);
          transform: translateY(-4px);
          box-shadow: 0 10px 20px -5px rgba(59, 130, 246, 0.1);
        }

        /* 图标容器 */
        .icon-wrapper {
          width: 56px;
          height: 56px;
          border-radius: 16px;
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
          color: #2563eb;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          margin-bottom: 20px;
          box-shadow: 0 4px 6px -2px rgba(59, 130, 246, 0.1);
          transition: transform 0.3s ease;
        }
        
        .card:hover .icon-wrapper {
          transform: scale(1.1) rotate(5deg); /* 有趣的微交互 */
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: white;
        }

        .project-name {
          font-size: 20px;
          font-weight: 700;
          color: #1e293b;
          margin: 0 0 8px 0;
          line-height: 1.4;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .project-meta {
          font-size: 13px;
          color: #94a3b8;
          margin-top: auto;
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 500;
        }

        .delete-btn {
          position: absolute;
          top: 20px;
          right: 20px;
          width: 32px;
          height: 32px;
          border-radius: 10px;
          border: none;
          background: rgba(255, 255, 255, 0.8);
          color: #ef4444;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0;
          transform: translateX(10px);
          transition: all 0.3s ease;
          box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        
        .card:hover .delete-btn {
          opacity: 1;
          transform: translateX(0);
        }
        
        .delete-btn:hover {
          background: #fee2e2;
          color: #b91c1c;
        }

        /* 输入框样式优化 */
        .create-input {
          width: 100%;
          padding: 12px 16px;
          border: 2px solid transparent;
          background: #f1f5f9;
          border-radius: 12px;
          font-size: 15px;
          outline: none;
          transition: all 0.2s;
          color: #334155;
        }
        .create-input:focus {
          background: white;
          border-color: #3b82f6;
          box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
        }
        
        .btn-group {
          width: 100%;
          display: flex;
          gap: 10px;
          margin-top: 12px;
        }
        
        .btn-primary {
          flex: 1;
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: white;
          border: none;
          padding: 10px;
          border-radius: 10px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3);
        }
        .btn-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 8px -1px rgba(59, 130, 246, 0.4);
        }
        
        .btn-ghost {
          flex: 1;
          background: white;
          color: #64748b;
          border: 1px solid #e2e8f0;
          padding: 10px;
          border-radius: 10px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-ghost:hover {
          background: #f8fafc;
          color: #475569;
          border-color: #cbd5e1;
        }

        .plus-icon {
          font-size: 48px;
          background: linear-gradient(135deg, #94a3b8 0%, #cbd5e1 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-bottom: 8px;
          transition: all 0.3s;
        }
        .create-card:hover .plus-icon {
          background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          transform: scale(1.1) rotate(90deg);
        }
      `}</style>

      <div className="content-wrapper">
        <div className="header">
          <h1 className="title">我的画布空间</h1>
          <p className="subtitle">管理您的创意与知识库，随时开启新的思考。让思维在无限的画布上自由流动。</p>
        </div>
        
        <div className="grid">
          {/* 新建卡片 */}
          <div 
            className={`card create-card`}
            onClick={() => !isCreating && setIsCreating(true)}
          >
            {isCreating ? (
              <div className="input-group" onClick={e => e.stopPropagation()}>
                <input 
                  autoFocus
                  className="create-input"
                  placeholder="新画布名称..."
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                />
                <div className="btn-group">
                  <button className="btn-primary" onClick={handleCreate}>创建</button>
                  <button 
                    className="btn-ghost" 
                    onClick={(e) => { e.stopPropagation(); setIsCreating(false); }}
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="plus-icon">+</span>
                <span style={{ fontWeight: 600, fontSize: '16px' }}>新建画布</span>
              </>
            )}
          </div>

          {/* 项目列表卡片 */}
          {projects.map(project => (
            <div 
              key={project.id}
              className="card"
              onClick={() => onSelectProject(project.id)}
            >
              <div className="icon-wrapper">
                <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
              </div>
              
              <h3 className="project-name">{project.name}</h3>
              
              <div className="project-meta">
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ opacity: 0.7 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {new Date(project.updatedAt).toLocaleDateString()}
              </div>
              
              <button 
                className="delete-btn"
                onClick={(e) => handleDelete(e, project.id)}
                title="删除画布"
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};