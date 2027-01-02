// Puts the tool into one file, ../vvm.html, served at /vvm. Run: node machine-src/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const at = f => new URL(f, import.meta.url), get = f => readFileSync(at(f), "utf8");
let h = get("page.html");
const put = (mark, text) => { if (h.split(mark).length !== 2) throw new Error("Expected one " + mark); h = h.replace(mark, () => text); };
put("/*MAKE_CSS*/", get("make.css"));
put("<!--MAKE-->", get("make.html"));
put("<!--BOOK-->", get("book.html"));
put("<!--SCRIPTS-->", ["store.js", "data.js", "logic.js", "core.js", "parts.js", "app.js", "make.js"].map(f => { const s = get(f); if (/<\/script/i.test(s)) throw new Error(f); return "<script>\n" + s + "</script>"; }).join("\n"));
writeFileSync(at("../vvm.html"), h);
/* The same hook rule for every agent that writes a video, made from core.js so there is only one wording. */
const { HOOK_RULE } = new Function(get("core.js") + ";return { HOOK_RULE };")();
writeFileSync(at("HOOK-RULE.md"), ["# The hook rule", "", "For every agent that writes or checks a video. The Viral Video Machine sends these same lines to the visitor's AI.", "", ...HOOK_RULE.map((x, i) => i + 1 + ". " + x), "",
  "## Writing", "", "Draft 10 hooks. Label both parts of each: **breaks a belief** and **left unanswered**. List every question the script opens, with the second it opens and the second it's answered.", "",
  "## Checking", "", "A different AI from the one that wrote it rejects a script if:", "", "- either part of the hook is missing", "- the surprise isn't true, or nobody can back it up", "- at any point nothing is left unanswered before the last answer", "- the last answer comes before the final third, or never comes", "",
  "Show Sean the best three that pass.", "", "Edit `HOOK_RULE` in core.js or the text in build.mjs, then run the build. Don't edit this file by hand.", ""].join("\n"));
console.log("vvm.html", (h.length / 1024).toFixed(0) + " KB");
