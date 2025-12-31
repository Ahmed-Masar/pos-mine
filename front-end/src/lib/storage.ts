/**
 * Storage utility for ceramic shop management system
 * Uses localStorage (window.storage API) for data persistence
 */

// Storage keys
export const STORAGE_KEYS = {
  PRODUCTS: 'products',
  CUSTOMERS: 'customers',
  INVOICES: 'invoices',
  RETURNS: 'returns',
  WAREHOUSES: 'warehouses',
  USERS: 'users',
  SETTINGS: 'settings',
  CATEGORIES: 'categories',
  STOCK_MOVEMENTS: 'stockMovements',
  SALES_HISTORY: 'salesHistory',
  LOGIN_STATE: 'loginState',
  TRANSACTIONS: 'transactions',
} as const;

// Helper to get storage key for individual items
export const getItemKey = (type: string, id: string): string => {
  return `${type}:${id}`;
};

// Helper to get all keys for a type
export const getTypeKeys = (type: string): string[] => {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(`${type}:`)) {
      keys.push(key);
    }
  }
  return keys;
};

// Storage API
export const storage = {
  // Save single item
  save<T>(type: string, id: string, data: T): boolean {
    try {
      const key = getItemKey(type, id);
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`Error saving ${type}:${id}:`, error);
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new Error('Storage is full. Please clear some data.');
      }
      return false;
    }
  },

  // Get single item
  get<T>(type: string, id: string): T | null {
    try {
      const key = getItemKey(type, id);
      const item = localStorage.getItem(key);
      if (!item) return null;
      return JSON.parse(item) as T;
    } catch (error) {
      console.error(`Error getting ${type}:${id}:`, error);
      return null;
    }
  },

  // Get all items of a type
  getAll<T>(type: string): T[] {
    try {
      const keys = getTypeKeys(type);
      const items: T[] = [];
      keys.forEach((key) => {
        const item = localStorage.getItem(key);
        if (item) {
          try {
            items.push(JSON.parse(item) as T);
          } catch (e) {
            console.error(`Error parsing ${key}:`, e);
          }
        }
      });
      return items;
    } catch (error) {
      console.error(`Error getting all ${type}:`, error);
      return [];
    }
  },

  // Delete single item
  delete(type: string, id: string): boolean {
    try {
      const key = getItemKey(type, id);
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error deleting ${type}:${id}:`, error);
      return false;
    }
  },

  // Delete all items of a type
  deleteAll(type: string): boolean {
    try {
      const keys = getTypeKeys(type);
      keys.forEach((key) => localStorage.removeItem(key));
      return true;
    } catch (error) {
      console.error(`Error deleting all ${type}:`, error);
      return false;
    }
  },

  // Save list (for categories, settings, etc.)
  saveList<T>(key: string, items: T[]): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      return true;
    } catch (error) {
      console.error(`Error saving list ${key}:`, error);
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new Error('Storage is full. Please clear some data.');
      }
      return false;
    }
  },

  // Get list
  getList<T>(key: string): T[] {
    try {
      const item = localStorage.getItem(key);
      if (!item) return [];
      return JSON.parse(item) as T[];
    } catch (error) {
      console.error(`Error getting list ${key}:`, error);
      return [];
    }
  },

  // Clear all data
  clear(): boolean {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing storage:', error);
      return false;
    }
  },

  // Get storage size (approximate)
  getSize(): number {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key);
        if (value) {
          total += key.length + value.length;
        }
      }
    }
    return total;
  },

  // Check if storage is available
  isAvailable(): boolean {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  },
};

// Generate unique ID
export const generateId = (prefix: string = 'id'): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Generate invoice number
export const generateInvoiceNumber = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `INV-${year}${month}${day}-${random}`;
};

// Generate return number
export const generateReturnNumber = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `RET-${year}${month}${day}-${random}`;
};

