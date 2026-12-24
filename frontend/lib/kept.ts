// The gallery's pages of your resume, kept in this browser (IndexedDB) so a later visit shows them without typesetting.
// One account's at a time: read by whoever they belong to, erased when the session ends or someone else signs in
// (lib/auth.ts). Nothing here throws: a browser that can't keep them typesets them again on each visit.
export type Kept = { account: string; slug: string; edition: string; body: string; pdf: Blob; picture: Blob; at: number };

// whose pages are here, for <head>'s script (app/[lang]/layout.tsx) to know before the first paint
export const keptKey = "rayume:pages";
const signedInKey = "rayume:signed-in";
const maxAge = 30 * 86_400_000;
const most = 60;
const heaviest = 3_000_000;

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export const keptFor = () => read(keptKey);
function note(account: string | null) {
  document.documentElement.toggleAttribute("data-kept", !!account);
  try {
    if (account) localStorage.setItem(keptKey, account);
    else localStorage.removeItem(keptKey);
  } catch {}
}

let db: Promise<IDBDatabase> | undefined;
const opened = () =>
  (db ??= new Promise<IDBDatabase>((ok, no) => {
    const ask = indexedDB.open("rayume", 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore("pages", { keyPath: ["account", "slug"] });
    ask.onerror = () => no(ask.error);
    ask.onsuccess = () => {
      const shut = () => {
        ask.result.close();
        db = undefined;
      };
      ask.result.onversionchange = shut;
      ask.result.onclose = shut; // the site's data was cleared
      ok(ask.result);
    };
  }).catch((e) => {
    db = undefined;
    throw e;
  }));

// every record, handed to `work` in one transaction; settles once what it changed is on disk
async function change(work: (pages: IDBObjectStore, all: Kept[]) => void, still = () => true) {
  const base = await opened();
  if (!still()) return;
  const tx = base.transaction("pages", "readwrite");
  const pages = tx.objectStore("pages");
  const all = pages.getAll() as IDBRequest<Kept[]>;
  all.onsuccess = () => work(pages, all.result);
  await new Promise<void>((ok, no) => {
    tx.oncomplete = () => ok();
    tx.onabort = tx.onerror = () => no(tx.error);
  });
}
const drop = (pages: IDBObjectStore, k: Kept) => pages.delete([k.account, k.slug]);

// The account's pages set with this very text; every other one here is out of date or someone else's, and goes
export async function readKept(account: string, body: string): Promise<Kept[]> {
  let good: Kept[] = [];
  try {
    await change((pages, all) => {
      const fits = (k: Kept) => k.account === account && k.body === body && Date.now() - k.at < maxAge;
      good = all.filter(fits);
      for (const k of all) if (!fits(k)) drop(pages, k);
    });
  } catch {
    good = [];
  }
  note(good.length ? account : null);
  return good;
}

export async function keep(k: Omit<Kept, "at">) {
  // signed out while it was typeset, here or in another tab
  const still = () => !!read(signedInKey);
  if (!still() || k.pdf.size + k.picture.size > heaviest) return;
  try {
    await change((pages, all) => {
      note(k.account);
      pages.put({ ...k, at: Date.now() });
      const others = all.filter((o) => o.slug !== k.slug || o.account !== k.account).sort((a, b) => b.at - a.at);
      for (const o of others.slice(most - 1)) drop(pages, o);
    }, still);
  } catch {}
}

// Waits a second at most, so a stuck database never holds up signing out
export async function eraseKept() {
  note(null);
  if (typeof indexedDB === "undefined") return;
  await Promise.race([change((pages) => pages.clear()).catch(() => {}), new Promise((ok) => setTimeout(ok, 1000))]);
}
