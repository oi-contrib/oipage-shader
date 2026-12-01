import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts, { KEYWORDS, TYPE_KEYWORDS } from "../../../src/langs/typescript.js";
import defaultColors from "../../../src/colors/typescript.js";
import { flatten } from "../../helpers.js";
import { describe, it, expect } from "../_runner.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("typescript lexer", () => {
    it("keywords include typescript syntax", () => {
        expect(KEYWORDS.indexOf("type") > -1).toBeTruthy();
        expect(KEYWORDS.indexOf("as") > -1).toBeTruthy();
        expect(KEYWORDS.indexOf("declare") > -1).toBeTruthy();
        expect(KEYWORDS.indexOf("readonly") > -1).toBeTruthy();
        expect(TYPE_KEYWORDS.indexOf("string") > -1).toBeTruthy();
    });

    it("colours keywords and primitive types", () => {
        const src = "export async function load (id: number): Promise<void> {\n" +
            "    const name: string = value as unknown as string;\n" +
            "    return;\n" +
            "}\n";
        const tokens = ts.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.content.trim() === "export" && t.color === defaultColors.key)).toBeTruthy();
        expect(tokens.some(t => t.content.trim() === "async" && t.color === defaultColors.key)).toBeTruthy();
        expect(tokens.some(t => t.content.trim() === "as" && t.color === defaultColors.key)).toBeTruthy();
        expect(tokens.some(t => t.content.trim() === "number" && t.color === defaultColors.type)).toBeTruthy();
        expect(tokens.some(t => t.content.trim() === "string" && t.color === defaultColors.type)).toBeTruthy();
    });

    it("generic type parameters keep their punctuation", () => {
        const src = "function map<T> (list: T[]): T[] { return list; }";
        const tokens = ts.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.content === "<" && t.color === defaultColors.insign)).toBeTruthy();
    });

    it("does not treat type assertions as jsx tags", () => {
        const src = "const el = <HTMLDivElement>document.body;";
        const tokens = ts.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.color === defaultColors.tag)).toBeFalsy();
    });

    it("full fixture", () => {
        const src = fs.readFileSync(path.join(__dirname, "../../fixtures/sample.ts"), "utf8");
        const tokens = ts.tokenize(src);
        expect(flatten(tokens)).toBe(src);
    });
});
