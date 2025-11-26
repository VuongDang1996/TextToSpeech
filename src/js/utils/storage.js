/**
 * Storage - LocalStorage wrapper with type safety
 */

export class Storage {
  constructor(prefix = 'tts_app_') {
    this.prefix = prefix;
  }

  get(key) {
    try {
      const item = localStorage.getItem(this.prefix + key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error reading ${key}:`, error);
      return null;
    }
  }

  set(key, value) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Error saving ${key}:`, error);
      return false;
    }
  }

  remove(key) {
    localStorage.removeItem(this.prefix + key);
  }

  clear() {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith(this.prefix)) {
        localStorage.removeItem(key);
      }
    });
  }

  has(key) {
    return localStorage.getItem(this.prefix + key) !== null;
  }

  getAll() {
    const result = {};
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith(this.prefix)) {
        const shortKey = key.replace(this.prefix, '');
        result[shortKey] = this.get(shortKey);
      }
    });
    return result;
  }
}
