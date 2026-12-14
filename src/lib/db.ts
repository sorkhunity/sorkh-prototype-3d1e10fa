// Local persistent database manager using localStorage
// Collections supported: skate_users, skate_lessons, skate_challenges, skate_submissions, skate_purchases, skate_content

interface QueryOptions {
  limit?: number;
  offset?: number;
  where?: Record<string, any>;
  search?: { q: string; fields: string[] };
  order?: { field: string; dir?: 'asc' | 'desc' };
}

interface QueryResult<T> {
  rows: T[];
  total: number;
  limit: number;
  offset: number;
}

type SubscriberCallback = () => void;

class LocalDatabase {
  private listeners: Record<string, SubscriberCallback[]> = {};

  private getStorageKey(collection: string): string {
    return `sorkh_skate_${collection}`;
  }

  private readCollection<T = any>(collection: string): T[] {
    try {
      const raw = localStorage.getItem(this.getStorageKey(collection));
      if (!raw) return [];
      return JSON.parse(raw);
    } catch (e) {
      console.error(`Error reading collection ${collection}:`, e);
      return [];
    }
  }

  private writeCollection<T = any>(collection: string, data: T[]): void {
    try {
      localStorage.setItem(this.getStorageKey(collection), JSON.stringify(data));
      this.notify(collection);
    } catch (e) {
      console.error(`Error writing collection ${collection}:`, e);
    }
  }

  private notify(collection: string): void {
    if (this.listeners[collection]) {
      for (const cb of this.listeners[collection]) {
        try {
          cb();
        } catch (e) {
          console.error('Subscriber callback error:', e);
        }
      }
    }
  }

  async list<T = any>(collection: string, opts?: { order?: { field: string; dir?: 'asc' | 'desc' } }): Promise<T[]> {
    let rows = this.readCollection<T>(collection);
    if (opts?.order) {
      const { field, dir = 'desc' } = opts.order;
      rows.sort((a: any, b: any) => {
        const valA = a[field];
        const valB = b[field];
        if (valA < valB) return dir === 'asc' ? -1 : 1;
        if (valA > valB) return dir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return rows;
  }

  async query<T = any>(collection: string, opts?: QueryOptions): Promise<QueryResult<T>> {
    let rows = this.readCollection<T>(collection);

    // Where filtering
    if (opts?.where) {
      const where = opts.where;
      rows = rows.filter((row: any) => {
        for (const [k, v] of Object.entries(where)) {
          if (row[k] !== v) return false;
        }
        return true;
      });
    }

    // Search filtering (normalizes Persian/Arabic letters if needed)
    if (opts?.search && opts.search.q && opts.search.fields.length > 0) {
      const q = opts.search.q.trim().toLowerCase()
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک');
      const fields = opts.search.fields;
      rows = rows.filter((row: any) => {
        return fields.some(f => {
          const val = String(row[f] || '').toLowerCase()
            .replace(/ي/g, 'ی')
            .replace(/ك/g, 'ک');
          return val.includes(q);
        });
      });
    }

    // Sorting
    if (opts?.order) {
      const { field, dir = 'desc' } = opts.order;
      rows.sort((a: any, b: any) => {
        const valA = a[field];
        const valB = b[field];
        if (valA < valB) return dir === 'asc' ? -1 : 1;
        if (valA > valB) return dir === 'asc' ? 1 : -1;
        return 0;
      });
    }

    const total = rows.length;
    const limit = opts?.limit || 50;
    const offset = opts?.offset || 0;
    const paginatedRows = rows.slice(offset, offset + limit);

    return {
      rows: paginatedRows,
      total,
      limit,
      offset
    };
  }

  async get<T = any>(collection: string, id: string): Promise<T | null> {
    const rows = this.readCollection<T>(collection);
    const found = rows.find((r: any) => r.id === id);
    return found || null;
  }

  async insert<T = any>(collection: string, data: Omit<T, 'id' | 'created_at' | 'updated_at'>): Promise<T> {
    const rows = this.readCollection<T>(collection);
    const now = new Date().toISOString();
    const id = 'id_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
    const newRow = {
      ...data,
      id,
      created_at: now,
      updated_at: now
    } as unknown as T;

    rows.unshift(newRow);
    this.writeCollection(collection, rows);
    return newRow;
  }

  async update<T = any>(collection: string, id: string, patch: Partial<T>): Promise<T | null> {
    const rows = this.readCollection<T>(collection);
    let updatedRow: any = null;
    const now = new Date().toISOString();

    const newRows = rows.map((r: any) => {
      if (r.id === id) {
        updatedRow = {
          ...r,
          ...patch,
          updated_at: now
        };
        return updatedRow;
      }
      return r;
    });

    if (updatedRow) {
      this.writeCollection(collection, newRows);
    }
    return updatedRow;
  }

  async remove(collection: string, id: string): Promise<boolean> {
    const rows = this.readCollection(collection);
    const filtered = rows.filter((r: any) => r.id !== id);
    if (filtered.length !== rows.length) {
      this.writeCollection(collection, filtered);
      return true;
    }
    return false;
  }

  subscribe(collection: string, cb: SubscriberCallback): () => void {
    if (!this.listeners[collection]) {
      this.listeners[collection] = [];
    }
    this.listeners[collection].push(cb);

    return () => {
      this.listeners[collection] = this.listeners[collection].filter(item => item !== cb);
    };
  }
}

// Global db instance
declare global {
  interface Window {
    db: LocalDatabase;
  }
}

export const db = new LocalDatabase();
window.db = db;
