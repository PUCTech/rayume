// Tells Bing (and the engines it shares with) which public pages a deploy changed, over IndexNow: free, no account.
// The key is public by design: it only has to match the file in public/. Run by .github/workflows/indexnow.yml.
//   git diff --name-only HEAD^ HEAD | node scripts/indexnow.mjs     the pages those files write
//   node scripts/indexnow.mjs --all                                 every page but the single templates
import { pathToFileURL } from "node:url";

const site = "https://rayume.com";
const key = "fd6f2f1fc25b9ff86f6f553cfd995020";

const pathOf = (url) => new URL(url).pathname;

// shortcut: only a page's own files count, not shared components or the API's templates; add those if Bing lags on them
export function changedPages(files, urls) {
  const paths = new Set();
  for (const f of files) {
    const file = f.replace(/^frontend\/app\/\[lang\]\//, "");
    if (file === f) continue;
    const [, doc] = file.match(/^docs\/content\/[^/]+\/(.+)\.md$/) ?? [];
    const [, kind, piece] = file.match(/^resources\/(posts|articles)\/(?:pt-BR\/)?([^/]+)\.tsx?$/) ?? [];
    if (doc) paths.add(doc === "index" ? "/docs" : `/docs/${doc}`);
    else if (piece) paths.add(`/resources${kind === "posts" ? "/blog" : ""}${piece === "index" ? "" : `/${piece}`}`);
    else if (file.startsWith("(home)/")) paths.add("/");
    else paths.add(`/${file.split("/").slice(0, -1).join("/")}`);
  }
  return urls.filter((u) => paths.has(pathOf(u)));
}

async function main() {
  const res = await fetch(`${site}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap answered ${res.status}`);
  const urls = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replaceAll("&amp;", "&"));

  let urlList;
  if (process.argv.includes("--all")) urlList = urls.filter((u) => !pathOf(u).startsWith("/templates/"));
  else {
    let input = "";
    for await (const chunk of process.stdin) input += chunk;
    urlList = changedPages(input.split("\n").filter(Boolean), urls);
  }
  console.log(urlList.length ? urlList.join("\n") : "no public page changed");
  if (!urlList.length || process.argv.includes("--dry-run")) return;

  const sent = await fetch("https://www.bing.com/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList }),
  });
  // 202: taken, the key is still being checked
  if (!sent.ok) throw new Error(`IndexNow answered ${sent.status}: ${(await sent.text()).slice(0, 300)}`);
  console.log(`IndexNow took ${urlList.length} addresses (${sent.status})`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
