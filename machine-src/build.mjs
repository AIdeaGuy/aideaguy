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
console.log("vvm.html", (h.length / 1024).toFixed(0) + " KB");
