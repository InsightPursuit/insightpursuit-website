// Checks the weekly Hook of the week file before it may go live without a human merge.
// Usage: node hook-check.mjs <new hook-of-the-week.json>
// Prints the week and exits 0 when the file is safe to publish; prints why and exits 1 otherwise.
// (written by Claude)
import { readFileSync } from "node:fs";

const [newPath] = process.argv.slice(2);
const fail = (why) => { console.log("NOT OK: " + why); process.exit(1); };

let data;
try { data = JSON.parse(readFileSync(newPath, "utf8")); } catch (e) { fail("file is not valid JSON"); }
if (!data || typeof data !== "object" || Array.isArray(data)) fail("file is not a JSON object");

for (const k of ["week", "hook_type", "hook", "why", "formula"]) {
  if (typeof data[k] !== "string" || !data[k].trim()) fail(`${k} is missing`);
  if (data[k].length > 600) fail(`${k} is too long`);
}
const ex = Array.isArray(data.examples) ? data.examples : [];
if (ex.length < 1 || ex.length > 5) fail(`expected 1 to 5 examples, found ${ex.length}`);
for (const e of ex) {
  if (!e || typeof e.title !== "string" || !e.title.trim()) fail("an example has no title");
  for (const k of ["views", "subs"]) {
    if (e[k] != null && !(typeof e[k] === "number" && e[k] >= 0)) fail(`example "${e.title}" has a bad ${k}`);
  }
  if (!/^https:\/\/(www\.)?youtube\.com\//.test(e.url || "")) fail(`example "${e.title}" needs a youtube.com https link`);
}

// No markup or script anywhere, and every link must be https.
(function walk(v, path) {
  if (typeof v === "string") {
    if (/<\s*\/?\s*[a-z!]/i.test(v) || /javascript:|data:text\/html/i.test(v)) fail(`markup or script in ${path}`);
    if (/url$/i.test(path) && v && !/^https:\/\//.test(v)) fail(`${path} is not an https link`);
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
})(data, "");

console.log(data.week);
