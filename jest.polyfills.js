// Jest polyfills for React Native and Node.js environment

// TextEncoder/TextDecoder polyfill
global.TextEncoder = global.TextEncoder || require('util').TextEncoder;
global.TextDecoder = global.TextDecoder || require('util').TextDecoder;

// Crypto polyfill for tests
global.crypto = global.crypto || {
  getRandomValues: (arr) => {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  },
  randomUUID: () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
};

// Performance API polyfill
global.performance = global.performance || {
  now: () => Date.now(),
  mark: () => {},
  measure: () => {},
  getEntriesByName: () => [],
  getEntriesByType: () => [],
};

// Fetch polyfill for tests
global.fetch = global.fetch || jest.fn(() =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
    blob: () => Promise.resolve(new Blob()),
  })
);

// FormData polyfill
global.FormData = global.FormData || class FormData {
  constructor() {
    this.data = new Map();
  }

  append(key, value) {
    this.data.set(key, value);
  }

  get(key) {
    return this.data.get(key);
  }

  has(key) {
    return this.data.has(key);
  }

  delete(key) {
    return this.data.delete(key);
  }
};

// Blob polyfill
global.Blob = global.Blob || class Blob {
  constructor(chunks = [], options = {}) {
    this.size = 0;
    this.type = options.type || '';
    this.chunks = chunks;

    if (chunks) {
      this.size = chunks.reduce((acc, chunk) => {
        if (typeof chunk === 'string') {
          return acc + chunk.length;
        }
        return acc + (chunk.byteLength || chunk.length || 0);
      }, 0);
    }
  }

  slice(start = 0, end = this.size, contentType = '') {
    return new Blob(this.chunks.slice(start, end), { type: contentType });
  }

  text() {
    return Promise.resolve(this.chunks.join(''));
  }

  arrayBuffer() {
    return Promise.resolve(new ArrayBuffer(this.size));
  }
};

// File polyfill
global.File = global.File || class File extends global.Blob {
  constructor(chunks, name, options = {}) {
    super(chunks, options);
    this.name = name;
    this.lastModified = options.lastModified || Date.now();
  }
};

// URL polyfill
global.URL = global.URL || class URL {
  constructor(url, base) {
    if (base) {
      this.href = new URL(base).href + '/' + url;
    } else {
      this.href = url;
    }

    const parts = this.href.split('/');
    this.protocol = parts[0];
    this.host = parts[2] || '';
    this.hostname = this.host.split(':')[0];
    this.port = this.host.split(':')[1] || '';
    this.pathname = '/' + parts.slice(3).join('/');
    this.search = '';
    this.hash = '';

    if (this.pathname.includes('?')) {
      const [path, search] = this.pathname.split('?');
      this.pathname = path;
      this.search = '?' + search;
    }

    if (this.search.includes('#')) {
      const [search, hash] = this.search.split('#');
      this.search = search;
      this.hash = '#' + hash;
    }
  }

  toString() {
    return this.href;
  }

  static createObjectURL(blob) {
    return 'blob:' + Math.random().toString(36);
  }

  static revokeObjectURL(url) {
    // No-op for tests
  }
};

// URLSearchParams polyfill
global.URLSearchParams = global.URLSearchParams || class URLSearchParams {
  constructor(params = '') {
    this.params = new Map();

    if (typeof params === 'string') {
      params = params.startsWith('?') ? params.slice(1) : params;
      params.split('&').forEach(pair => {
        const [key, value] = pair.split('=');
        if (key) {
          this.params.set(decodeURIComponent(key), decodeURIComponent(value || ''));
        }
      });
    }
  }

  append(key, value) {
    this.params.set(key, value);
  }

  delete(key) {
    this.params.delete(key);
  }

  get(key) {
    return this.params.get(key);
  }

  has(key) {
    return this.params.has(key);
  }

  set(key, value) {
    this.params.set(key, value);
  }

  toString() {
    const pairs = [];
    for (const [key, value] of this.params.entries()) {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
    return pairs.join('&');
  }
};

// localStorage polyfill
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn(),
};

global.localStorage = global.localStorage || localStorageMock;
global.sessionStorage = global.sessionStorage || localStorageMock;

// matchMedia polyfill
global.matchMedia = global.matchMedia || jest.fn().mockImplementation(query => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: jest.fn(), // deprecated
  removeListener: jest.fn(), // deprecated
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  dispatchEvent: jest.fn(),
}));

// IntersectionObserver polyfill
global.IntersectionObserver = global.IntersectionObserver || jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// ResizeObserver polyfill
global.ResizeObserver = global.ResizeObserver || jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// MutationObserver polyfill
global.MutationObserver = global.MutationObserver || jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  takeRecords: jest.fn(),
}));

// requestAnimationFrame polyfill
global.requestAnimationFrame = global.requestAnimationFrame || jest.fn().mockImplementation(cb => {
  return setTimeout(cb, 16);
});

global.cancelAnimationFrame = global.cancelAnimationFrame || jest.fn().mockImplementation(id => {
  return clearTimeout(id);
});

// MessageChannel polyfill
global.MessageChannel = global.MessageChannel || jest.fn().mockImplementation(() => {
  const port1 = { postMessage: jest.fn(), onmessage: null };
  const port2 = { postMessage: jest.fn(), onmessage: null };
  return { port1, port2 };
});

// Suppress specific warnings in tests
const originalWarn = console.warn;
console.warn = (...args) => {
  if (
    typeof args[0] === 'string' &&
    (args[0].includes('componentWillReceiveProps') ||
     args[0].includes('componentWillMount') ||
     args[0].includes('componentWillUpdate'))
  ) {
    return;
  }
  originalWarn.apply(console, args);
};