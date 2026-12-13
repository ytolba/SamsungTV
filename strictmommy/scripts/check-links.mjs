// Checks that every source URL in src/data/sources.ts and the legal links still
// resolve. Run before each release: `npm run check:links`.
// Health agencies reorganise their sites often; a dead citation link is a
// common reason for an App Store reviewer to question a health app.
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../src/data/sources.ts", import.meta.url), "utf8");
const urls = [...new Set([...text.matchAll(/url: "(https:[^"]+)"/g)].map((m) => m[1]))];

let failed = 0;
for (const url of urls) {
  try {
    const res = await fetch(url, { method: "GET", redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (link check)" } });
    const ok = res.status < 400 || res.status === 403; // some sites block bots with 403
    if (!ok) failed++;
    console.log(`${ok ? "ok " : "BAD"} ${res.status} ${url}${res.url !== url ? ` -> ${res.url}` : ""}`);
  } catch (e) {
    failed++;
    console.log(`ERR ${url} ${e.message}`);
  }
}
console.log(`\n${urls.length - failed}/${urls.length} links OK`);
process.exit(failed ? 1 : 0);
