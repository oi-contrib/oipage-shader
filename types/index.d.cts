/**
 * CommonJS 类型入口。
 *
 * CJS 产物运行时形态是 `module.exports = Shader`，因此用 `export =` 声明；
 * 公共类型以命名空间形式挂在 `Shader` 下（`Shader.Token` 等），保持与 ESM 入口的能力一致。
 *
 * 这里对 ESM 声明文件的引用需要显式 `resolution-mode`，
 * 否则在 `moduleResolution: node16` 且消费方是 CJS 时会报 TS1541/TS1542。
 */
import type {
    Shader as ShaderApi,
    Token as TokenType,
    TokenizeFn as TokenizeFnType,
    ColorPalette as ColorPaletteType,
    LangHandler as LangHandlerType,
    AnyColors as AnyColorsType,
    Render as RenderType
} from "./index.js" with { "resolution-mode": "import" };

declare const Shader: ShaderApi;

declare namespace Shader {
    export type Token = TokenType;
    export type TokenizeFn<C = AnyColorsType> = TokenizeFnType<C>;
    export type ColorPalette = ColorPaletteType;
    export type LangHandler<C = AnyColorsType> = LangHandlerType<C>;
    export type AnyColors = AnyColorsType;
    export type Render = RenderType;
}

export = Shader;
