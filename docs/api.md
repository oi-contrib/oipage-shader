# API 详解

## 引入方式

### UMD

```html
<script src="./dist/shader.js"></script>
<script>
    // 全局变量 Shader
    Shader.shader();
</script>
```

### ES Module

```js
import Shader from "@oipage/shader";
```

### CommonJS

```js
const Shader = require("@oipage/shader");
```

> 三种引入方式由同一份源码构建，API 完全一致：
> `import` 走 ESM 产物 `dist/shader.esm.js`，`require` 走 CJS 产物 `dist/shader.cjs`，
> 浏览器 `<script>` 直接引入 UMD 产物 `dist/shader.js`（压缩版为 `dist/shader.min.js`，也是 unpkg / jsDelivr 的默认入口）。

### TypeScript

包内自带类型声明，并按入口区分：ESM 对应 `types/index.d.ts`，CJS 对应 `types/index.d.cts`。

```ts
// ESM
import Shader from "@oipage/shader";
import type { Token } from "@oipage/shader";

// CJS
import Shader = require("@oipage/shader");
const tokens: Shader.Token[] = Shader.tokenize("js", "const a = 1;");
```

> CJS 入口的 `export =` 声明用到了 `with { "resolution-mode": "import" }` 语法，
> 需要 TypeScript 5.3 及以上；更低版本请改用 ESM 引入，或用 `skipLibCheck` 跳过声明检查。

---

## 内置语言

| 语言 | id | 别名 |
| --- | --- | --- |
| HTML | `html` | — |
| CSS | `css` | — |
| JavaScript | `javascript` | `js` |
| TypeScript | `typescript` | `ts` |
| JSX | `jsx` | — |
| TSX | `tsx` | — |
| Python | `python` | `py` |
| JSON | `json` | — |
| Java | `java` | — |
| Go | `go` | — |
| C | `c` | — |
| Kotlin | `kotlin` | `kt` |
| Shell | `shell` | `sh`、`bash` |
| SQL | `sql` | `mysql` |

各语言的默认颜色键见 [lang.md](./lang.md)。

### TypeScript / JSX / TSX 说明

- `typescript` 在 JavaScript 关键字基础上增加了 `type` / `as` / `declare` / `readonly` / `satisfies` / `namespace` / `infer` / `keyof` / `is` 等语法关键字，并用独立的 `type` 颜色键着色 `string`、`number`、`unknown` 等基础类型。关键字后紧跟 `;`、`)`、`>`、`]` 等终止符时同样能命中，例如 `name: string;`、`Array<number>`。
- `jsx` = JavaScript + JSX 语法；`tsx` = TypeScript + JSX 语法。标签名、属性名、属性值分别使用 `tag` / `attrKey` / `attrValue` 颜色键，标签内的 `{}` 表达式会交回对应语言（`jsx` → `javascript`，`tsx` → `typescript`）继续着色，因此 `{/* 注释 */}`、`{items.map((x) => <li key={x}>{x}</li>)}` 这类写法都能正确处理。
- JSX 只在表达式位置识别，例如 `return (...)`、`const el = <Foo />`、`{ok ? <A /> : <B />}`。普通比较 `a < b`、泛型 `<T>` / `Array<string>` 不会被当成标签；TSX 中的泛型箭头函数按 TypeScript 约定写成 `<T,>` 即可避免歧义。
- 在 HTML 页面的 `<pre>` 中书写 JSX 时，标签的 `<`、`>` 需要转义为 `&lt;`、`&gt;`，否则会先被浏览器解析成真实标签。

---

## Shader.shader(rootEl?, opts?)

浏览器端使用。扫描 `rootEl`（省略时为其所在文档）下所有 `<pre tag="语言">` 元素，读取其内容并就地着色。

```html
<pre tag="java">
// 注释
public class A {}
</pre>

<script>
    // 扫描整个页面
    Shader.shader();

    // 只处理某个区块
    Shader.shader(document.getElementById("code-area"));
</script>
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `rootEl` | `HTMLElement?` | 扫描范围，缺省为 `document.body` |
| `opts.colors` | `object?` | 覆盖默认颜色 |

> `tag` 属性的值即 `langId`，支持别名（如 `js`、`ts`、`py`、`mysql`）。内置语言见上文「内置语言」。

---

## Shader.tokenize(langId, source, colors?)

把源码编译成 token 数组。

```js
Shader.tokenize("javascript", "const a = 1;");
// [
//   { color: "#ff0000", content: "const " },
//   { color: "#000000", content: "a = 1;" }
// ]
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `langId` | `string` | 语言 id，未知语言会抛出异常 |
| `source` | `string` | 源码文本 |
| `colors` | `object?` | 覆盖该语言的默认颜色 |

返回的每个 token 结构为：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `color` | `string` | CSS 颜色值（如 `#ff0000`） |
| `content` | `string` | 该段文本原文 |

---

## Shader.toHTML(langId, source, colors?)

在 `tokenize` 基础上，直接拼接成带颜色的 HTML 字符串：

```js
Shader.toHTML("css", ".box { color: red; }");
// '<span style="color:#1e50b3;">.box </span><span ...>...</span>'
```

---

## Shader.registerLangHandler(handler, langIds?)

注册自定义语言。

```js
Shader.registerLangHandler({
    id: ["mylang"],           // 也可以省略，改用第二个参数传入
    defaultColors: { text: "#000000" },
    tokenize(source, colors) {
        return [{ color: colors.text, content: source }];
    }
}, ["mylang", "ml"]);         // 支持多个别名

Shader.tokenize("mylang", "hello");
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string[]` | 语言 id 及别名 |
| `defaultColors` | `object` | 该语言的默认颜色 |
| `tokenize` | `(source, colors) => token[]` | 解析函数 |

> 复用工具（`Cursor` / `Buffer` / 注释与字符串解析）位于 `src/core/`，编写新语言时可参考 `src/langs/` 下现有实现。
>
> JavaScript 家族（`javascript` / `typescript` / `jsx` / `tsx`）共用 `src/langs/_script.js`，需要扩展同类语言时可向 `createScriptLexer` 传入 `keywords`、`typeKeywords`、`jsx`、`termKeywords`、`boundaries` 等选项复用其词法逻辑。

---

## Shader.PR_* 常量

命名参考 googlearchive/code-prettify，用于表达颜色语义：

| 常量 | 值 | 含义 |
| --- | --- | --- |
| `PR_PLAIN` | `pln` | 普通文本 |
| `PR_KEYWORD` | `kwd` | 关键字 |
| `PR_STRING` | `str` | 字符串 |
| `PR_COMMENT` | `com` | 注释 |
| `PR_LITERAL` | `lit` | 字面量 |
| `PR_PUNCTUATION` | `pun` | 标点/符号 |
| `PR_TAG` | `tag` | 标签 |
| `PR_ATTRIB_NAME` | `atn` | 属性名 |
| `PR_ATTRIB_VALUE` | `atv` | 属性值 |
| `PR_TYPE` | `typ` | 类型 |
| `PR_DECLARATION` | `dec` | 声明 |
| `PR_SOURCE` | `src` | 源 |
| `PR_NOCODE` | `nocode` | 非代码 |

---

## 自定义颜色

每种语言的默认颜色见 [lang.md](./lang.md)。传入 `colors` 时按需覆盖即可，未覆盖的字段仍使用默认值：

```js
Shader.tokenize("javascript", code, {
    key: "#ff0000",
    string: "#008000",
    annotation: "#888888"
});
```

`tsx` 还会用到 `type`、`tag`、`attrKey`、`attrValue` 四个键：

```js
Shader.tokenize("tsx", code, {
    type: "#005cc5",
    tag: "#22863a",
    attrKey: "#6f42c1",
    attrValue: "#032f62"
});
```
