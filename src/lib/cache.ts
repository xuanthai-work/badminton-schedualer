// Bộ nhớ đệm "hiện ngay, làm mới nền" cho dữ liệu của chính người dùng.
// Chỉ dùng trong effect/handler (cần window). Khóa luôn kèm userId; xóa hết khi đăng xuất.
const PREFIX = "bs.cache.v1.";
const memory = new Map<string, unknown>();

export function readCache<T>(key: string): T | undefined {
  if (memory.has(key)) return memory.get(key) as T;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const value = JSON.parse(raw) as T;
    memory.set(key, value);
    return value;
  } catch {
    return undefined;
  }
}

export function writeCache<T>(key: string, value: T): void {
  memory.set(key, value);
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage đầy hoặc bị chặn: chỉ dùng bộ nhớ */
  }
}

export function clearCache(): void {
  memory.clear();
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(PREFIX)) window.localStorage.removeItem(k);
    }
  } catch {
    /* bỏ qua */
  }
}
