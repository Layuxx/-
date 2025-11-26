import React from 'react';
import { useBoard } from '@plait-board/react-board';
import { ToolButton } from '../../tool-button';

export const SmartLayoutButton: React.FC = () => {
    const board = useBoard();

    const handleAutoLayout = () => {
        // 使用类型断言告诉 TS 我们知道 autoLayout 存在
        if ((board as any).autoLayout) {
            (board as any).autoLayout();
        }
    };

    return (
        <ToolButton 
            name="一键智能整理"
            // 这里直接用 Emoji 当图标
            icon={<span style={{ fontSize: '18px', lineHeight: 1 }}>🪄</span>} 
            onClick={handleAutoLayout}
            // 注意：这里删除了 active={false} 这一行
        />
    );
};