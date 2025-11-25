import { PlaitElement, PlaitBoard, Point } from '@plait/core';

// 定义简单的图结构接口
interface GraphNode {
    id: string;
    width: number;
    height: number;
    x: number;
    y: number;
    element: PlaitElement;
    layer: number; // 层级
    rank: number;  // 同一层级的排序
}

interface GraphEdge {
    source: string;
    target: string;
}

/**
 * 简化的分层布局算法 (Simplified Layered Layout)
 * 原理：
 * 1. 构建图结构 (邻接表)
 * 2. 拓扑排序/BFS 确定每个节点的层级 (Layer)
 * 3. 计算每个节点在层级中的位置 (X, Y)
 * 4. 返回新的坐标映射
 */
export const calculateSmartLayout = (board: PlaitBoard, elements: PlaitElement[]): Map<string, Point> => {
    const nodes: Map<string, GraphNode> = new Map();
    const edges: GraphEdge[] = [];
    const adj: Map<string, string[]> = new Map(); // 邻接表
    const revAdj: Map<string, string[]> = new Map(); // 反向邻接表（用于查找父节点）

    // 1. 数据预处理：分离节点和连线
    elements.forEach(el => {
        // 判断是否为连线 (简单的判断逻辑：看是否有 source 和 target 属性)
        if ((el as any).source && (el as any).target) {
             const edge = el as any;
             edges.push({ source: edge.source.id, target: edge.target.id });
             
             if (!adj.has(edge.source.id)) adj.set(edge.source.id, []);
             adj.get(edge.source.id)!.push(edge.target.id);

             if (!revAdj.has(edge.target.id)) revAdj.set(edge.target.id, []);
             revAdj.get(edge.target.id)!.push(edge.source.id);
        } else {
            // 是节点 (Shape, Text, etc.)
            // 尝试获取宽高，如果没有则给默认值
            const points = (el as any).points || [[0,0]];
            // 简单的包围盒估算，实际项目中可以使用 Plait 的 getRectangle 
            const width = 160; 
            const height = 80;
            
            const x = points[0][0];
            const y = points[0][1];

            nodes.set(el.id, {
                id: el.id,
                width,
                height,
                x,
                y,
                element: el,
                layer: -1,
                rank: -1
            });
        }
    });

    // 2. 层级计算 (BFS)
    // 找到入度为0的节点作为根节点
    const roots = Array.from(nodes.values()).filter(n => {
        const parents = revAdj.get(n.id);
        return !parents || parents.length === 0;
    });

    // 如果没有根节点（也就是有环，或者全是散点），选第一个作为起点
    const queue = roots.length > 0 ? roots : [Array.from(nodes.values())[0]];
    const visited = new Set<string>();

    queue.forEach(q => {
        if(q) {
            q.layer = 0;
            visited.add(q.id);
        }
    });

    let processQueue = [...queue];
    
    // 防止死循环的最大迭代次数
    let safetyCounter = 0;
    const MAX_ITERATIONS = 1000;

    while(processQueue.length > 0 && safetyCounter < MAX_ITERATIONS) {
        safetyCounter++;
        const current = processQueue.shift();
        if (!current) continue;

        const childrenIds = adj.get(current.id) || [];
        childrenIds.forEach(childId => {
            const childNode = nodes.get(childId);
            // 如果子节点存在，并且还没有被访问过（避免环路死循环）
            if (childNode && !visited.has(childId)) {
                childNode.layer = current.layer + 1;
                visited.add(childId);
                processQueue.push(childNode);
            }
        });
    }

    // 处理未连接的孤立节点，放到第0层
    nodes.forEach(node => {
        if (node.layer === -1) node.layer = 0;
    });

    // 3. 坐标计算
    const LAYOUT_CONFIG = {
        nodeSeparation: 60,  // 节点水平间距
        layerSeparation: 150, // 层级垂直间距
        startX: 100,
        startY: 100
    };

    const layers: Map<number, GraphNode[]> = new Map();
    nodes.forEach(node => {
        if (!layers.has(node.layer)) layers.set(node.layer, []);
        layers.get(node.layer)!.push(node);
    });

    const newPositions = new Map<string, Point>();

    // 遍历每一层，设置位置
    Array.from(layers.keys()).sort((a, b) => a - b).forEach(layerIndex => {
        const layerNodes = layers.get(layerIndex)!;
        let currentX = LAYOUT_CONFIG.startX;
        const currentY = LAYOUT_CONFIG.startY + layerIndex * LAYOUT_CONFIG.layerSeparation;

        layerNodes.forEach(node => {
            newPositions.set(node.id, [currentX, currentY]);
            // 更新 X 轴，准备下一个节点
            currentX += node.width + LAYOUT_CONFIG.nodeSeparation;
        });
    });

    return newPositions;
};