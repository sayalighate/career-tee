import type { NodeData } from './types';
import { buildGraph } from './graph';
import { ncoNodes } from './nco';

const files = import.meta.glob('../data/nodes/*.json', { eager: true, import: 'default' }) as Record<string, NodeData>;
/** Hand-written steps, one JSON file each. */
export const fileNodes: NodeData[] = Object.values(files);

const gen = ncoNodes();
// attach generated job families to the field steps that lead to them
const merged = fileNodes.map((n) => {
  const extra = gen.fieldEdges.get(n.id);
  return extra ? { ...n, next: [...new Set([...n.next, ...extra])] } : n;
});

export const allNodes: NodeData[] = [...merged, ...gen.nodes];
export const graph = buildGraph(allNodes);
export const START_ID = 'class-1-5';
