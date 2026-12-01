import { createRequire } from "node:module";
import pluginNodeResolve from "@rollup/plugin-node-resolve";

const require = createRequire(import.meta.url);
const pkg = require("./package.json");

const banner = `/*!
 * @oipage/shader v${pkg.version}
 * git+https://github.com/oi-contrib/oipage-shader.git
 */`;

/**
 * 一份源码产出三种格式：
 * - dist/shader.js      UMD，浏览器 <script> 直接引入（压缩版 dist/shader.min.js）
 * - dist/shader.esm.js  ES Module，供 import 与打包器使用
 * - dist/shader.cjs     CommonJS，供 require 使用
 */
export default {
    input: "./src/index.js",
    output: [
        {
            name: "Shader",
            file: "./dist/shader.js",
            format: "umd",
            banner
        },
        {
            file: "./dist/shader.esm.js",
            format: "es",
            banner
        },
        {
            file: "./dist/shader.cjs",
            format: "cjs",
            exports: "default",
            banner
        }
    ],
    plugins: [pluginNodeResolve()]
};
