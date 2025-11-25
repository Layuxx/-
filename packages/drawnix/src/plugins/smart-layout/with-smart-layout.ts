import { PlaitBoard, Transforms, PlaitElement, getSelectedElements } from '@plait/core';
import { calculateSmartLayout } from './layout-engine';

export const withSmartLayout = (board: PlaitBoard) => {
    // 扩展 board 对象，向外暴露 autoLayout 方法
    (board as any).autoLayout = () => {
        const children = board.children;
        
        // 1. 获取需要布局的元素
        // 如果有选中元素，只布局选中的；否则布局全图
        const selectedElements = getSelectedElements(board);
        const elementsToLayout = selectedElements.length > 0 ? selectedElements : children;

        if (elementsToLayout.length === 0) return;

        // 2. 计算新位置
        const newPositions = calculateSmartLayout(board, elementsToLayout);

        // 3. 应用变更 (Batch Update 以支持撤销)
        newPositions.forEach((newPoint, id) => {
            const element = elementsToLayout.find(e => e.id === id);
            if (element) {
                const currentPoints = (element as any).points;
                // 只有当元素有点集属性时才移动 (忽略纯文本或其他特殊组件)
                if (currentPoints && currentPoints.length > 0) {
                    const dx = newPoint[0] - currentPoints[0][0];
                    const dy = newPoint[1] - currentPoints[0][1];

                    // 构建新的点集 (平移)
                    const newPoints = currentPoints.map((p: any) => [p[0] + dx, p[1] + dy]);

                    const path = PlaitBoard.findPath(board, element);
                    // 使用 Plait 核心变换 API 更新位置
                    Transforms.setNode(board, { points: newPoints } as Partial<PlaitElement>, path);
                }
            }
        });
        
        console.log('✨ Smart Layout applied!');
    };

    return board;
};