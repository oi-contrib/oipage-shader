import createScriptLexer, { JS_KEYWORDS } from "./_script.js";
import defaultColors from "../colors/jsx.js";

const handler = createScriptLexer({
    id: ["jsx"],
    keywords: JS_KEYWORDS,
    jsx: true,
    termKeywords: true,
    defaultColors
});

export const id = handler.id;
export const tokenize = handler.tokenize;
export { defaultColors };
export default handler;
