import createScriptLexer, { JS_KEYWORDS } from "./_script.js";
import defaultColors from "../colors/javascript.js";

const handler = createScriptLexer({
    id: ["javascript", "js"],
    keywords: JS_KEYWORDS,
    defaultColors
});

export const id = handler.id;
export const tokenize = handler.tokenize;
export { defaultColors };
export default handler;
