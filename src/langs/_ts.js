/**
 * TypeScript 关键字补充：在 JavaScript 关键字基础上增加类型系统相关语法。
 */
export const TS_KEYWORDS = [
    "as", "asserts", "async", "await", "declare", "from",
    "global", "infer", "is", "keyof", "module", "namespace",
    "of", "override", "readonly", "satisfies", "type", "unique"
];

/**
 * 基础类型关键字：使用独立的 type 颜色，缺失时回落到 key 颜色。
 */
export const TS_TYPES = [
    "any", "unknown", "never", "string", "number",
    "boolean", "bigint", "symbol", "object", "undefined"
];

export default { TS_KEYWORDS, TS_TYPES };
