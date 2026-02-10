import type { Coord } from '../../types/grid.ts';
import { coordKey } from '../../types/grid.ts';

export type DKey = [number, number];

export interface DNode {
  coord: Coord;
  key: DKey;
}

export function keyLess(a: DKey, b: DKey): boolean {
  return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
}

export class DStarHeap {
  private heap: DNode[] = [];

  get size(): number { return this.heap.length; }
  isEmpty(): boolean { return this.heap.length === 0; }

  topKey(): DKey {
    if (this.heap.length === 0) return [Infinity, Infinity];
    return this.heap[0].key;
  }

  insert(coord: Coord, key: DKey): void {
    this.heap.push({ coord, key });
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): DNode {
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  /** Remove all entries for the given coord (by key string). */
  remove(coordStr: string): void {
    this.heap = this.heap.filter(n => coordKey(n.coord) !== coordStr);
    this.rebuild();
  }

  contains(coordStr: string): boolean {
    return this.heap.some(n => coordKey(n.coord) === coordStr);
  }

  private rebuild(): void {
    for (let i = Math.floor(this.heap.length / 2) - 1; i >= 0; i--) {
      this.sinkDown(i);
    }
  }

  private bubbleUp(i: number): void {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!keyLess(this.heap[i].key, this.heap[parent].key)) break;
      [this.heap[parent], this.heap[i]] = [this.heap[i], this.heap[parent]];
      i = parent;
    }
  }

  private sinkDown(i: number): void {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && keyLess(this.heap[left].key, this.heap[smallest].key)) smallest = left;
      if (right < n && keyLess(this.heap[right].key, this.heap[smallest].key)) smallest = right;
      if (smallest === i) break;
      [this.heap[smallest], this.heap[i]] = [this.heap[i], this.heap[smallest]];
      i = smallest;
    }
  }
}
