export function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}
export function normalizeAvatarCharacter(value) {
  const text = String(value || "").trim();
  if (!text) return "📦";
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return segmenter.segment(text)[Symbol.iterator]().next().value?.segment || "📦";
  }
  return Array.from(text)[0] || "📦";
}

/**
 * 格式化自定义属性
 */
export function formatAttributeValue(definition, value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  switch (definition.dataType) {
    case "BOOLEAN":
      return value === true || value === "true" ? "是" : "否";

    case "MULTI_SELECT":
      return Array.isArray(value) ? value.join("、") : String(value);

    default:
      return String(value);
  }
}

/**
 * 判断自定义属性是否为空
 */
export function isEmptyAttribute(value) {
  return value === null || value === undefined || value === "";
}
