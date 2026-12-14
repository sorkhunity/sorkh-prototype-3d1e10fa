// Local persistent database manager with robust auth simulation and SaaS support
// Collections: restaurant_users, restaurant_menu, restaurant_tables, restaurant_orders, restaurant_purchases, restaurant_content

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
    return `sorkh_restaurant_${collection}`;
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

    if (opts?.where) {
      const where = opts.where;
      rows = rows.filter((row: any) => {
        for (const [k, v] of Object.entries(where)) {
          if (row[k] !== v) return false;
        }
        return true;
      });
    }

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

export const db = new LocalDatabase();

// Authentication and SaaS System manager attached to window and exported
const CURRENT_USER_KEY = 'sorkh_restaurant_current_session';

export const auth = {
  async me(): Promise<{ actorId: string; role: 'owner' | 'admin' | 'member'; user: any | null }> {
    try {
      const raw = localStorage.getItem(CURRENT_USER_KEY);
      if (!raw) return { actorId: 'guest', role: 'member', user: null };
      const sessionUser = JSON.parse(raw);
      // Verify user exists in restaurant_users
      const users = db.readCollection ? (db as any).readCollection('restaurant_users') : [];
      // If db doesn't expose readCollection publicly, use query or fallback
      const found = await db.get('restaurant_users', sessionUser.id);
      if (!found || found.status === 'suspended') {
        localStorage.removeItem(CURRENT_USER_KEY);
        return { actorId: 'guest', role: 'member', user: null };
      }
      return {
        actorId: found.id,
        role: found.role,
        user: found
      };
    } catch (e) {
      return { actorId: 'guest', role: 'member', user: null };
    }
  },

  async login(credentials: { email: string; password?: string }): Promise<{ user: any }> {
    const email = credentials.email.trim().toLowerCase();
    const users = await db.list('restaurant_users');
    
    // Check if owner login
    if (email === 'owner@restaurant.saas' || (email.includes('owner') && credentials.password === 'owner123')) {
      let owner = users.find((u: any) => u.email === 'owner@restaurant.saas' || u.role === 'owner');
      if (!owner) {
        owner = await db.insert('restaurant_users', {
          name: 'مدیر کل رستوران',
          email: 'owner@restaurant.saas',
          role: 'owner',
          status: 'active',
          profile: { favoriteDish: 'استیک مخصوص', seatingPref: 'سالن VIP' },
          plan: { id: 'enterprise', name: 'اشتراک الماس VIP', status: 'approved', updated_at: new Date().toISOString() }
        });
      }
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(owner));
      return { user: owner };
    }

    const found = users.find((u: any) => u.email.toLowerCase() === email);
    if (!found) {
      throw new Error('کاربری با این ایمیل یافت نشد. لطفا ابتدا ثبت‌نام کنید.');
    }
    if (found.status === 'suspended') {
      throw new Error('حساب کاربری شما مسدود شده است.');
    }

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(found));
    return { user: found };
  },

  async register(data: { name: string; email: string; password?: string; profile?: any }): Promise<{ user: any }> {
    const email = data.email.trim().toLowerCase();
    const users = await db.list('restaurant_users');
    const existing = users.find((u: any) => u.email.toLowerCase() === email);
    if (existing) {
      throw new Error('این ایمیل قبلاً ثبت‌نام کرده است. لطفاً وارد شوید.');
    }

    const newUser = await db.insert('restaurant_users', {
      name: data.name,
      email,
      role: 'member',
      status: 'active',
      profile: data.profile || { favoriteDish: 'پیتزا ایتالیایی', seatingPref: 'تراس' },
      plan: { id: 'starter', name: 'پایه', status: 'approved', updated_at: new Date().toISOString() }
    });

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
    return { user: newUser };
  },

  async logout(): Promise<void> {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  async listUsers(searchQ?: string): Promise<any[]> {
    if (searchQ) {
      const res = await db.query('restaurant_users', {
        search: { q: searchQ, fields: ['name', 'email'] }
      });
      return res.rows;
    }
    return await db.list('restaurant_users', { order: { field: 'created_at', dir: 'desc' } });
  },

  async setUserStatus(userId: string, status: 'active' | 'suspended'): Promise<any> {
    return await db.update('restaurant_users', userId, { status });
  },

  async listPurchases(): Promise<any[]> {
    return await db.list('restaurant_purchases', { order: { field: 'created_at', dir: 'desc' } });
  },

  async purchasePlan(data: { planId: string; planName: string; amount: number; currency: string }): Promise<any> {
    const session = await this.me();
    if (!session.user) throw new Error('ابتدا وارد حساب کاربری خود شوید.');

    const purchase = await db.insert('restaurant_purchases', {
      user_id: session.user.id,
      user_name: session.user.name,
      user_email: session.user.email,
      plan_id: data.planId,
      plan_name: data.planName,
      amount: data.amount,
      currency: data.currency || 'تومان',
      status: 'pending'
    });

    // Also update user plan status
    await db.update('restaurant_users', session.user.id, {
      plan: {
        id: data.planId,
        name: data.planName,
        status: 'pending',
        updated_at: new Date().toISOString()
      }
    });

    return purchase;
  },

  async reviewPurchase(purchaseId: string, status: 'approved' | 'rejected', note?: string): Promise<any> {
    if (status === 'rejected' && (!note || note.length < 10)) {
      throw new Error('لطفاً دلیل رد درخواست را حداقل در ۱۰ کاراکتر وارد کنید.');
    }
    const purchase = await db.get('restaurant_purchases', purchaseId);
    if (!purchase) throw new Error('درخواست یافت نشد.');

    const updated = await db.update('restaurant_purchases', purchaseId, { status, note: note || '' });

    if (purchase.user_id) {
      const user = await db.get('restaurant_users', purchase.user_id);
      if (user && user.plan) {
        await db.update('restaurant_users', purchase.user_id, {
          plan: {
            ...user.plan,
            status: status === 'approved' ? 'approved' : 'rejected',
            updated_at: new Date().toISOString()
          }
        });
      }
    }

    return updated;
  },

  async listContent(): Promise<any[]> {
    const session = await this.me();
    const all = await db.list('restaurant_content', { order: { field: 'created_at', dir: 'desc' } });
    if (session.role === 'owner') {
      return all;
    }
    return all.filter((c: any) => c.status === 'published');
  },

  async saveContent(data: { id?: string; kind: 'text' | 'image' | 'video'; title: string; body: string; mediaPath?: string; mediaUrl?: string; status: 'draft' | 'published' }): Promise<any> {
    if (data.id) {
      return await db.update('restaurant_content', data.id, {
        title: data.title,
        body: data.body,
        kind: data.kind,
        mediaPath: data.mediaPath,
        mediaUrl: data.mediaUrl,
        status: data.status
      });
    } else {
      return await db.insert('restaurant_content', {
        title: data.title,
        body: data.body,
        kind: data.kind || 'text',
        mediaPath: data.mediaPath || '',
        mediaUrl: data.mediaUrl || '',
        status: data.status || 'draft'
      });
    }
  },

  async deleteContent(contentId: string): Promise<boolean> {
    return await db.remove('restaurant_content', contentId);
  },

  async uploadMedia(file: File): Promise<{ path: string; kind: 'image' | 'video'; url: string; name: string; size: number; mimeType: string }> {
    if (file.size > 25 * 1024 * 1024) {
      throw new Error('حجم فایل نباید بیشتر از ۲۵ مگابایت باشد.');
    }
    const isVideo = file.type.includes('video') || file.name.endsWith('.mp4') || file.name.endsWith('.webm');
    const kind = isVideo ? 'video' : 'image';
    
    // Create a local blob URL for simulation
    const url = URL.createObjectURL(file);
    return {
      path: `uploads/${Date.now()}_${file.name}`,
      kind,
      url,
      name: file.name,
      size: file.size,
      mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg')
    };
  }
};

declare global {
  interface Window {
    db: LocalDatabase;
    auth: typeof auth;
  }
}

window.db = db;
window.auth = auth;
