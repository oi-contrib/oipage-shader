import createScriptLexer, { JS_KEYWORDS, BOUNDARIES } from "./_script.js";
import { TS_KEYWORDS, TS_TYPES } from "./_ts.js";
import defaultColors from "../colors/typescript.js";

export const KEYWORDS = JS_KEYWORDS.concat(TS_KEYWORDS);
export const TYPE_KEYWORDS = TS_TYPES;

const handler = createScriptLexer({
    id: ["typescript", "ts"],
    keywords: KEYWORDS,
    typeKeywords: TYPE_KEYWORDS,
    boundaries: BOUNDARIES.concat([":"]),
    termKeywords: true,
    defaultColors
});

export const id = handler.id;
export const tokenize = handler.tokenize;
export { defaultColors };
export default handler;
