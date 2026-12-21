// Eager-loads ch01 for instant LCP (CLS = 0); lazy-imports ch02..ch19 as separate Vite chunks
import ch01 from './ch01.js';

const cache = { ch01 };

const loaders = {
  ch02: () => import('./ch02.js'),
  ch03: () => import('./ch03.js'),
  ch04: () => import('./ch04.js'),
  ch05: () => import('./ch05.js'),
  ch06: () => import('./ch06.js'),
  ch07: () => import('./ch07.js'),
  ch08: () => import('./ch08.js'),
  ch09: () => import('./ch09.js'),
  ch10: () => import('./ch10.js'),
  ch11: () => import('./ch11.js'),
  ch12: () => import('./ch12.js'),
  ch13: () => import('./ch13.js'),
  ch14: () => import('./ch14.js'),
  ch15: () => import('./ch15.js'),
  ch16: () => import('./ch16.js'),
  ch17: () => import('./ch17.js'),
  ch18: () => import('./ch18.js'),
  ch19: () => import('./ch19.js'),
};

export function getLoadedChapter(id) {
  return cache[id] || null;
}

export async function loadChapter(id) {
  if (cache[id]) return cache[id];
  const fn = loaders[id];
  if (!fn) return ch01;
  const mod = await fn();
  cache[id] = mod.default;
  return cache[id];
}
