import React, { useState, useEffect } from 'react';
import { useBoard } from '@plait-board/react-board';
import { ToolButton } from '../../tool-button';
import { BoardChangeData } from '@plait/core';

// 定义 Props，允许外部传入保存逻辑
interface SaveButtonProps {
    onSave?: () => Promise<void> | void;
    hasUnsavedChanges?: boolean;
}

export const SaveButton: React.FC<SaveButtonProps> = ({ onSave, hasUnsavedChanges = false }) => {
    const board = useBoard();
    const [isSaving, setIsSaving] = useState(false);

    // 处理点击保存
    const handleClick = async () => {
        if (!onSave) return;
        
        setIsSaving(true);
        try {
            await onSave();
            // 可以在这里加一个短暂的成功提示，比如 Toast
            console.log('保存成功！');
        } catch (error) {
            console.error('保存失败', error);
            alert('保存失败，请检查网络');
        } finally {
            setTimeout(() => setIsSaving(false), 500);
        }
    };

    // 根据状态显示不同的图标和颜色
    // 💾 = 保存
    // ⏳ = 保存中
    // 🔴 = 有未保存修改 (小红点)
    
    return (
        <div style={{ position: 'relative', display: 'inline-block' }}>
            <ToolButton 
                name={isSaving ? "正在保存..." : "保存画布 (Ctrl+S)"}
                icon={
                    <span style={{ fontSize: '18px', lineHeight: 1, position: 'relative' }}>
                        {isSaving ? '⏳' : '💾'}
                        {/* 如果有未保存修改且不在保存中，显示一个小红点 */}
                        {!isSaving && hasUnsavedChanges && (
                            <span style={{
                                position: 'absolute',
                                top: -2,
                                right: -4,
                                width: 8,
                                height: 8,
                                backgroundColor: '#ff4d4f',
                                borderRadius: '50%',
                                border: '1px solid white'
                            }} />
                        )}
                    </span>
                } 
                onClick={handleClick}
            />
        </div>
    );
};