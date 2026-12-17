export function now() {
  return new Date().toISOString();
}
export function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("zh-CN");
}
export function shortDate(value) {
  const date = new Date(value),
    today = new Date(),
    yesterday = new Date();
  if (!value || !Number.isFinite(date.getTime())) return "—";
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "今天";
  if (date.toDateString() === yesterday.toDateString()) return "昨天";
  return date.getFullYear() === today.getFullYear()
    ? date.getMonth() + 1 + "/" + date.getDate()
    : formatDate(value);
}

/**
 * 格式化时间
 */
export function formatDetailDate(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
