import type { NodeData } from './types';
import { buildGraph } from './graph';

const files = import.meta.glob('../data/nodes/*.json', { eager: true, import: 'default' }) as Record<string, NodeData>;
export const allNodes: NodeData[] = Object.values(files);
export const graph = buildGraph(allNodes);
export const START_ID = 'class-1-5';
