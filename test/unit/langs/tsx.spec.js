import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tsx from "../../../src/langs/tsx.js";
import defaultColors from "../../../src/colors/tsx.js";
import { flatten } from "../../helpers.js";
import { describe, it, expect } from "../_runner.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("tsx lexer", () => {
    it("combines jsx tags with typescript keywords", () => {
        const src = "const Card = ({ title }: Props) => <div className=\"card\">{title as string}</div>;";
        const tokens = tsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.content === "div" && t.color === defaultColors.tag)).toBeTruthy();
        expect(tokens.some(t => t.content === "className" && t.color === defaultColors.attrKey)).toBeTruthy();
        expect(tokens.some(t => t.content.trim() === "as" && t.color === defaultColors.key)).toBeTruthy();
        expect(tokens.some(t => t.content.trim() === "string" && t.color === defaultColors.type)).toBeTruthy();
    });

    it("generic arrow functions are not parsed as tags", () => {
        const src = "const identity = <T,>(value: T): T => value;\nconst isSmall = count < 10;\n";
        const tokens = tsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
        expect(tokens.some(t => t.color === defaultColors.tag)).toBeFalsy();
    });

    it("full fixture", () => {
        const src = fs.readFileSync(path.join(__dirname, "../../fixtures/sample.tsx"), "utf8");
        const tokens = tsx.tokenize(src);
        expect(flatten(tokens)).toBe(src);
    });
});
