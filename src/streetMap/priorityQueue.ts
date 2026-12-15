type Entry = { node: number; cost: number };

/** Binary heap: always returns the cheapest entry, in O(log n). */
export class PriorityQueue {
  private entries: Entry[] = [];

  get isEmpty() {
    return this.entries.length === 0;
  }

  push(entry: Entry) {
    this.entries.push(entry);
    this.moveUp(this.entries.length - 1);
  }

  popCheapest() {
    const cheapest = this.entries[0];
    const last = this.entries.pop()!;
    if (!this.isEmpty) {
      this.entries[0] = last;
      this.moveDown(0);
    }
    return cheapest;
  }

  private moveUp(index: number) {
    const parent = (index - 1) >> 1;
    if (index === 0 || this.costAt(parent) <= this.costAt(index)) return;
    this.swap(index, parent);
    this.moveUp(parent);
  }

  private moveDown(index: number) {
    const child = this.getCheapestChild(index);
    if (child >= this.entries.length || this.costAt(index) <= this.costAt(child)) return;
    this.swap(index, child);
    this.moveDown(child);
  }

  private getCheapestChild(index: number) {
    const left = 2 * index + 1;
    const right = left + 1;
    if (right >= this.entries.length) return left;
    return this.costAt(right) < this.costAt(left) ? right : left;
  }

  private costAt(index: number) {
    return this.entries[index].cost;
  }

  private swap(a: number, b: number) {
    [this.entries[a], this.entries[b]] = [this.entries[b], this.entries[a]];
  }
}
