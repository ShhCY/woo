export function readJSON<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeJSON(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}
