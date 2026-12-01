import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import jsx from "../../../src/langs/jsx.js";
import defaultColors from "../../../src/colors/jsx.js";
import { flatten } from "../../helpers.js";
import { describe, it, expect } from "../_runner.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("jsx lexer", () => {
    it("colours tag, attribute and value", () => {
        const src = '<div className="card" id={n}>hi</div>';
        const tokens = jsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.content === "div" && t.color === defaultColors.tag)).toBeTruthy();
        expect(tokens.some(t => t.content === "className" && t.color === defaultColors.attrKey)).toBeTruthy();
        expect(tokens.some(t => t.content === '"card"' && t.color === defaultColors.attrValue)).toBeTruthy();
        expect(tokens.some(t => t.content === "hi" && t.color === defaultColors.text)).toBeTruthy();
    });

    it("self closing tag and fragment", () => {
        const src = "const el = <><Item count={1} /><br /></>;";
        const tokens = jsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.content === "Item" && t.color === defaultColors.tag)).toBeTruthy();
        expect(tokens.some(t => t.content === "br" && t.color === defaultColors.tag)).toBeTruthy();
    });

    it("expressions inside braces are tokenized", () => {
        const src = "<ul>{items.map((it) => <li key={it}>{it}</li>)}</ul>";
        const tokens = jsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.content === "map" && t.color === defaultColors.execName)).toBeTruthy();
        expect(tokens.some(t => t.content === "li" && t.color === defaultColors.tag)).toBeTruthy();
    });

    it("comparison operators are not treated as tags", () => {
        const src = "const ok = a < b && c > d;";
        const tokens = jsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.color === defaultColors.tag)).toBeFalsy();
    });

    it("full fixture", () => {
        const src = fs.readFileSync(path.join(__dirname, "../../fixtures/sample.jsx"), "utf8");
        const tokens = jsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
    });
});
