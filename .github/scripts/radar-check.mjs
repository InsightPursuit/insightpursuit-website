// Checks one Creator Radar daily file before it may go live without a human merge.
// Usage: node radar-check.mjs <new latest.json> <current main latest.json> [today YYYY-MM-DD]
// Prints the edition and exits 0 when the file is safe to publish; prints why and exits 1 otherwise.
// (written by Claude)
import { readFileSync } from "node:fs";

const [newPath, mainPath, todayArg] = process.argv.slice(2);
const fail = (why) => { console.log("NOT OK: " + why); process.exit(1); };

let data, current;
try { data = JSON.parse(readFileSync(newPath, "utf8")); } catch (e) { fail("new file is not valid JSON"); }
try { current = JSON.parse(readFileSync(mainPath, "utf8")); } catch (e) { current = {}; }

const iso = /^\d{4}-\d{2}-\d{2}$/;
if (!iso.test(data.edition || "")) fail("edition is missing or not YYYY-MM-DD");
if (current.edition && data.edition <= current.edition) fail(`edition ${data.edition} is not newer than live ${current.edition}`);

// Only today's edition (UTC), or yesterday's / tomorrow's to allow for time zones.
const today = todayArg || new Date().toISOString().slice(0, 10);
const day = (s) => Date.parse(s + "T00:00:00Z") / 86400000;
if (Math.abs(day(data.edition) - day(today)) > 1) fail(`edition ${data.edition} is not within a day of ${today}`);

const picks = Array.isArray(data.picks) ? data.picks : [];
if (picks.length < 3 || picks.length > 30) fail(`expected 3 to 30 picks, found ${picks.length}`);
for (const p of picks) {
  if (!p || typeof p.title !== "string" || !p.title.trim()) fail("a pick has no title");
  if (!Number.isInteger(p.rank)) fail(`pick "${p.title}" has no whole-number rank`);
  for (const k of ["source_views", "source_subs"]) {
    if (p[k] != null && !(typeof p[k] === "number" && p[k] >= 0)) fail(`pick "${p.title}" has a bad ${k}`);
  }
}

// No markup or script anywhere in the text, and every link must be https.
(function walk(v, path) {
  if (typeof v === "string") {
    if (/<\s*\/?\s*[a-z!]/i.test(v) || /javascript:|data:text\/html/i.test(v)) fail(`markup or script in ${path}`);
    if (/url$/i.test(path) && v && !/^https:\/\//.test(v)) fail(`${path} is not an https link`);
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
})(data, "");

console.log(data.edition);
