import Cursor from "../core/cursor.js";
import Buffer from "../core/buffer.js";
import comment from "../core/comment.js";
import readString from "../core/string.js";

/**
 * JavaScript 家族（javascript / typescript / jsx / tsx）共享词法器。
 *
 * 各语言通过 options 区分：
 *   - keywords / typeKeywords：关键字与类型关键字集合
 *   - jsx：是否识别 JSX 标签语法
 *   - termKeywords：关键字是否允许紧贴 ; ) > 等终止符（javascript 关闭以保持原行为）
 *   - boundaries：边界字符集合（typescript / tsx 额外加入 :）
 */

export const JS_KEYWORDS = [
    "abstract", "arguments", "boolean", "break", "byte",
    "case", "catch", "char", "class", "const",
    "continue", "debugger", "default", "delete", "do",
    "double", "else", "enum", "eval", "export",
    "extends", "false", "final", "finally", "float",
    "for", "function", "goto", "if", "implements",
    "import", "in", "instanceof", "int", "interface",
    "let", "long", "native", "new", "null",
    "package", "private", "protected", "public", "return",
    "short", "static", "super", "switch", "synchronized",
    "this", "throw", "throws", "transient", "true",
    "try", "typeof", "var", "void", "with", "yield"
];

const BOUNDARIES = [";", "{", "}", "(", ")", ".", "\n", "=", "+", ">", "<", "[", "]", "-", "*", "/", "^", "!", ","];
export { BOUNDARIES };
const QUOTES = ["'", '"', "`"];

// JSX 只能出现在“表达式位置”，这些前导字符/关键字用于判断 < 是标签还是比较/泛型
const JSX_START_CHARS = ["(", "{", "[", ",", "=", ":", "?", ";", ">", "!", "&", "|", "+", "-", "*", "/", "%", "^", "~", "}"];
const JSX_START_WORDS = ["return", "case", "default", "else", "yield", "await", "do", "in", "of"];

const TAG_NAME_CHAR = /[A-Za-z0-9_$.:-]/;
const ATTR_NAME_CHAR = /[A-Za-z0-9_$:-]/;
const SPACE_CHAR = /\s/;

// 关键字可以“紧贴”的终止符：`return;`、`value as string;`、`<number>` 等
const WORD_TERM_CHARS = [";", ",", ")", "]", "}", ">", "|", "&", "=", "\n", "[", ":", "(", "{", ".", "?", "<"];

/**
 * 把缓冲区末尾的单词判为关键字并单独着色，前缀保持普通文本色。
 * 支持两种触发：单词后跟空格（沿用原有行为），或紧贴终止符。
 *
 * @returns {boolean} 是否命中
 */
function flushTrailingWord(buf, tokens, cur, set, color, textColor, allowTerm) {
    if (buf.value === "") return false;
    const m = /([A-Za-z_$][A-Za-z0-9_$]*)$/.exec(buf.value);
    if (!m) return false;
    const word = m[1];
    if (set.indexOf(word) === -1) return false;

    const ch = cur.peekChar();
    const isSpace = ch !== "" && SPACE_CHAR.test(ch) && ch !== "\n";
    const prefix = buf.value.substring(0, buf.value.length - word.length);
    const prefixIsIndent = /^\s*$/.test(prefix);

    if (isSpace) {
        // javascript 保持原有行为：关键字必须位于缓冲区开头（前缀只有缩进）
        if (!prefixIsIndent && !allowTerm) return false;
    } else {
        if (!allowTerm) return false;
        // 源码结束（ch 为空）也视为终止
        if (ch !== "" && WORD_TERM_CHARS.indexOf(ch) === -1) return false;
    }

    if (prefix !== "" && !prefixIsIndent) tokens.push({ color: textColor, content: prefix });
    const head = prefixIsIndent ? prefix : "";
    tokens.push({ color, content: head + word + (isSpace ? cur.advance(1) : "") });
    buf.clear();
    return true;
}

/**
 * 探测 cur 处是否是 JSX 标签开头（只读，不移动游标）。
 * 返回 { name, selfClosing } 或 null。
 *
 * 为了避免把 TS 泛型（如 `<T extends X>`、`<T,>`）误判成标签，
 * 这里额外要求：非自闭合标签必须能在后面找到对应的闭合标签。
 */
function probeTag(cur) {
    if (cur.peekChar() !== "<") return null;
    const next = cur.source[cur.i + 1];
    if (!next) return null;

    // 片段 <> ... </>
    if (next === ">") {
        return cur.source.indexOf("</>", cur.i + 2) > -1 ? { name: "", selfClosing: false } : null;
    }
    // 闭合标签不应出现在表达式位置
    if (next === "/") return null;
    if (!/[A-Za-z_$]/.test(next)) return null;

    let j = cur.i + 1;
    let name = "";
    while (j < cur.length && TAG_NAME_CHAR.test(cur.source[j])) {
        name += cur.source[j];
        j++;
    }
    const follow = cur.source[j] || "";
    if (follow !== "" && follow !== ">" && follow !== "/" && !SPACE_CHAR.test(follow)) return null;

    // 找到标签头结束的 ">"（跳过属性里的引号内容与 {表达式} 中的 >）
    let k = j;
    let quote = "";
    let depth = 0;
    while (k < cur.length) {
        const c = cur.source[k];
        if (quote !== "") {
            if (c === "\\") {
                k += 2;
                continue;
            }
            if (c === quote) quote = "";
            k++;
            continue;
        }
        if (c === '"' || c === "'" || c === "`") {
            quote = c;
            k++;
            continue;
        }
        if (c === "{") {
            depth++;
            k++;
            continue;
        }
        if (c === "}" && depth > 0) {
            depth--;
            k++;
            continue;
        }
        if (c === ">" && depth === 0) break;
        k++;
    }
    if (k >= cur.length) return null;

    // 自闭合：标签头前一个非空字符是 "/"
    if (cur.source[k - 1] === "/") return { name, selfClosing: true };

    // 非自闭合必须有对应的闭合标签，否则大概率是泛型
    return cur.source.indexOf("</" + name, k + 1) > -1 ? { name, selfClosing: false } : null;
}

/**
 * 判断 cur 处的 "<" 是否处于表达式位置（即可能是 JSX 标签）。
 * 直接回看源码中前一个非空白字符/单词，避免受缓冲区拆词影响。
 */
function isJSXStart(cur) {
    if (!probeTag(cur)) return false;

    let k = cur.i - 1;
    while (k >= 0 && SPACE_CHAR.test(cur.source[k])) k--;
    if (k < 0) return true;

    if (JSX_START_CHARS.indexOf(cur.source[k]) > -1) return true;

    let start = k;
    while (start >= 0 && /[A-Za-z0-9_$]/.test(cur.source[start])) start--;
    const word = cur.source.substring(start + 1, k + 1);
    return word !== "" && JSX_START_WORDS.indexOf(word) > -1;
}

function createScriptLexer(options) {
    const KEYWORDS = options.keywords || JS_KEYWORDS;
    const TYPE_KEYWORDS = options.typeKeywords || [];
    const JSX_ON = !!options.jsx;
    // 是否允许关键字紧贴终止符（typescript / jsx / tsx 开启；javascript 保持原行为）
    const TERM_KEYWORDS = !!options.termKeywords;
    const BOUNDARY_CHARS = options.boundaries || BOUNDARIES;
    const defaultColors = options.defaultColors;

    /**
     * JSX 子标签（在 JSX 子节点中遇到 "<" 时调用）。
     * 返回 { name, selfClosing }
     */
    function readJSXOpen(cur, tokens, colors, tokenizeFn) {
        const tagColor = colors.tag || colors.node || colors.funName || colors.key;
        const attrKeyColor = colors.attrKey || colors.execName || colors.funName || colors.text;
        const attrValueColor = colors.attrValue || colors.string;

        tokens.push({ color: colors.insign, content: cur.advance(1) }); // <

        let name = "";
        while (cur.i < cur.length && TAG_NAME_CHAR.test(cur.peekChar())) {
            name += cur.advance(1);
        }
        if (name !== "") tokens.push({ color: tagColor, content: name });

        let selfClosing = false;
        while (cur.i < cur.length) {
            // 标签内空白原样保留
            let space = "";
            while (cur.i < cur.length && SPACE_CHAR.test(cur.peekChar())) {
                space += cur.advance(1);
            }
            if (space !== "") tokens.push({ color: colors.text, content: space });
            if (cur.i >= cur.length) break;

            if (cur.peek(2) === "/>") {
                tokens.push({ color: colors.insign, content: cur.advance(1) });
                tokens.push({ color: colors.insign, content: cur.advance(1) });
                selfClosing = true;
                break;
            }
            if (cur.peekChar() === ">") {
                tokens.push({ color: colors.insign, content: cur.advance(1) });
                break;
            }
            // {...props}
            if (cur.peekChar() === "{") {
                readJSXExpr(cur, tokens, colors, tokenizeFn);
                continue;
            }

            let attr = "";
            while (cur.i < cur.length && ATTR_NAME_CHAR.test(cur.peekChar())) {
                attr += cur.advance(1);
            }
            if (attr === "") {
                tokens.push({ color: colors.text, content: cur.advance(1) });
                continue;
            }
            tokens.push({ color: attrKeyColor, content: attr });

            // 属性值可选
            let ws = "";
            while (cur.i < cur.length && SPACE_CHAR.test(cur.peekChar())) {
                ws += cur.advance(1);
            }
            if (ws !== "") tokens.push({ color: colors.text, content: ws });

            if (cur.peekChar() !== "=") continue;

            tokens.push({ color: colors.insign, content: cur.advance(1) });
            let ws2 = "";
            while (cur.i < cur.length && SPACE_CHAR.test(cur.peekChar())) {
                ws2 += cur.advance(1);
            }
            if (ws2 !== "") tokens.push({ color: colors.text, content: ws2 });

            const q = cur.peekChar();
            if (q === '"' || q === "'") {
                readString(cur, tokens, attrValueColor, { quotes: ["'", '"'], escape: true });
            } else if (q === "{") {
                readJSXExpr(cur, tokens, colors, tokenizeFn);
            } else if (cur.i < cur.length) {
                let val = "";
                while (cur.i < cur.length && !SPACE_CHAR.test(cur.peekChar()) &&
                    cur.peekChar() !== ">" && cur.peek(2) !== "/>") {
                    val += cur.advance(1);
                }
                if (val !== "") tokens.push({ color: attrValueColor, content: val });
            }
        }
        return { name, selfClosing };
    }

    /**
     * JSX 子节点：文本、嵌套标签、{表达式}
     * 遇到 “</...” 即视为当前标签闭合并返回。
     */
    function readJSXChildren(cur, tokens, colors, tokenizeFn) {
        const tagColor = colors.tag || colors.node || colors.funName || colors.key;

        while (cur.i < cur.length) {
            if (cur.peek(2) === "</") {
                tokens.push({ color: colors.insign, content: cur.advance(2) });
                let name = "";
                while (cur.i < cur.length && cur.peekChar() !== ">") {
                    name += cur.advance(1);
                }
                if (name !== "") tokens.push({ color: tagColor, content: name });
                if (cur.peekChar() === ">") tokens.push({ color: colors.insign, content: cur.advance(1) });
                return;
            }

            const ch = cur.peekChar();
            if (ch === "<") {
                const inner = readJSXOpen(cur, tokens, colors, tokenizeFn);
                if (!inner.selfClosing) readJSXChildren(cur, tokens, colors, tokenizeFn);
                continue;
            }
            if (ch === "{") {
                readJSXExpr(cur, tokens, colors, tokenizeFn);
                continue;
            }

            let text = "";
            while (cur.i < cur.length && cur.peekChar() !== "<" && cur.peekChar() !== "{") {
                text += cur.advance(1);
            }
            if (text !== "") tokens.push({ color: colors.text, content: text });
        }
    }

    /**
     * JSX 花括号表达式：按括号层级截取内部源码，再交回主词法器着色。
     */
    function readJSXExpr(cur, tokens, colors, tokenizeFn) {
        tokens.push({ color: colors.insign, content: cur.advance(1) }); // {

        let depth = 1;
        let inner = "";
        while (cur.i < cur.length) {
            const ch = cur.peekChar();

            // 字符串/模板字符整体拷贝，避免其中的 } 影响层级
            if (ch === '"' || ch === "'" || ch === "`") {
                inner += cur.advance(1);
                while (cur.i < cur.length) {
                    const c = cur.peekChar();
                    if (c === "\\") {
                        inner += cur.advance(1);
                        if (cur.i < cur.length) inner += cur.advance(1);
                        continue;
                    }
                    inner += cur.advance(1);
                    if (c === ch) break;
                }
                continue;
            }
            // 注释整体拷贝
            if (ch === "/" && cur.peek(2) === "/*") {
                inner += cur.advance(2);
                while (cur.i < cur.length && cur.peek(2) !== "*/") inner += cur.advance(1);
                if (cur.i < cur.length) inner += cur.advance(2);
                continue;
            }
            if (ch === "/" && cur.peek(2) === "//") {
                while (cur.i < cur.length && cur.peekChar() !== "\n") inner += cur.advance(1);
                continue;
            }

            if (ch === "{") {
                depth++;
                inner += cur.advance(1);
                continue;
            }
            if (ch === "}") {
                depth--;
                if (depth === 0) break;
                inner += cur.advance(1);
                continue;
            }
            inner += cur.advance(1);
        }

        if (inner !== "") {
            const innerTokens = tokenizeFn(inner, colors);
            for (let i = 0; i < innerTokens.length; i++) tokens.push(innerTokens[i]);
        }
        if (cur.peekChar() === "}") tokens.push({ color: colors.insign, content: cur.advance(1) });
    }

    function tokenize(source, colors) {
        colors = colors || defaultColors;
        source = source || "";
        const cur = new Cursor(source);
        const buf = new Buffer();
        const tokens = [];
        const typeColor = colors.type || colors.key;

        while (cur.i < cur.length) {
            // 注释会立即产出 token，需先提交缓冲区，避免前后文本错序
            if (cur.peek(2) === "/*" || cur.peek(2) === "//") {
                if (buf.value !== "") buf.flush(tokens, colors.text, colors.insign);
            }
            if (comment.block(cur, tokens, colors.annotation)) continue;
            if (comment.line(cur, tokens, colors.annotation, "//")) continue;

            if (QUOTES.indexOf(cur.peekChar()) > -1) {
                if (buf.value !== "") buf.flush(tokens, colors.text, colors.insign);
                if (readString(cur, tokens, colors.string, { quotes: QUOTES, escape: true })) continue;
            }

            const ch = cur.peekChar();

            if (JSX_ON && ch === "<" && isJSXStart(cur)) {
                if (buf.value !== "") buf.flush(tokens, colors.text, colors.insign);
                const node = readJSXOpen(cur, tokens, colors, tokenize);
                if (!node.selfClosing) readJSXChildren(cur, tokens, colors, tokenize);
                continue;
            }

            if (ch === "(" && (buf.value.charAt(0) === " " ||
                (cur.i - buf.value.length - 1 >= 0 && cur.source[cur.i - buf.value.length - 1] === " "))) {
                tokens.push({ color: colors.funName, content: buf.value });
                buf.value = "(";
                cur.advance(1);
                continue;
            }

            if (ch === "(") {
                tokens.push({ color: colors.execName, content: buf.value });
                buf.value = "(";
                cur.advance(1);
                continue;
            }

            // 类型/关键字可能紧贴终止符（如 `return;`、`: string;`），须先于边界判定
            if (flushTrailingWord(buf, tokens, cur, TYPE_KEYWORDS, typeColor, colors.text, TERM_KEYWORDS)) continue;
            if (flushTrailingWord(buf, tokens, cur, KEYWORDS, colors.key, colors.text, TERM_KEYWORDS)) continue;

            if (BOUNDARY_CHARS.indexOf(ch) > -1) {
                buf.flush(tokens, colors.text, colors.insign);
                tokens.push({ color: colors.insign, content: ch });
                buf.clear();
                cur.advance(1);
                continue;
            }

            buf.appendChar(cur.advance(1));
        }
        // 源码末尾残留的单词同样按关键字/类型判定
        flushTrailingWord(buf, tokens, cur, TYPE_KEYWORDS, typeColor, colors.text, TERM_KEYWORDS);
        flushTrailingWord(buf, tokens, cur, KEYWORDS, colors.key, colors.text, TERM_KEYWORDS);
        buf.flush(tokens, colors.text, colors.insign);
        return tokens;
    }

    return { id: options.id, defaultColors, tokenize };
}

export default createScriptLexer;
