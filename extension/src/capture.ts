export type Captured = { title: string; company: string; place: string; logo: string; url: string; description: string; html: string };

// Runs inside the open tab through chrome.scripting.executeScript, which serializes the function: it can't use
// imports or anything outside its own body. Returns null when the tab isn't showing a job, so the popup shows No job.
// LinkedIn is read from its markup; any other site from the schema.org JobPosting in its JSON-LD, which job boards
// and ATS pages (Greenhouse, Lever, Ashby, Workday, Indeed, Gupy...) publish for Google.
// Text follows docs/security/README.md (prompt injection, defence 5): only what the user can see, no zero-width
// characters. `html` is the job pane's raw markup, hidden parts included; it's never shown, so don't feed it to the AI.
export function capture(): Captured | null {
  const clean = (s: string | undefined) => (s ?? "").replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").trim();

  const fromJsonLd = (): Captured | null => {
      // Parsed as data, never run. The description is HTML in a string: DOMParser builds an inert document (no scripts,
      // no loads), and only its text is kept. It isn't what the page shows, but the popup's job card shows all of it
      // before anything is saved (docs/security/README.md, prompt injection, defence 5).
      type Obj = Record<string, unknown>;
      const isJob = (n: Obj) => [n["@type"]].flat().includes("JobPosting");
      const find = (n: unknown): Obj | null => {
        if (Array.isArray(n)) return n.map(find).find(Boolean) ?? null;
        if (!n || typeof n !== "object") return null;
        return isJob(n as Obj) ? (n as Obj) : find((n as Obj)["@graph"]);
      };
      let posting: Obj | null = null;
      for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
        try {
          posting = find(JSON.parse(script.textContent ?? ""));
        } catch {
          continue;
        }
        if (posting) break;
      }
      if (!posting) return null;
      const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
      const name = (v: unknown) => (typeof v === "string" ? v : str((v as Obj | null)?.name));
      const org = (posting.hiringOrganization ?? {}) as Obj;
      const logoValue = typeof org.logo === "string" ? org.logo : str((org.logo as Obj | null)?.url);
      const address = ([posting.jobLocation].flat()[0] as Obj | undefined)?.address as Obj | undefined;
      const place = address ? [str(address.addressLocality), str(address.addressRegion), name(address.addressCountry)].filter(Boolean).join(", ") : "";
      const doc = new DOMParser().parseFromString(str(posting.description), "text/html");
      doc.querySelectorAll("script, style, template, noscript").forEach((el) => el.remove());
      doc.querySelectorAll("br, p, li, div, h1, h2, h3, h4, tr").forEach((el) => el.append("\n"));
      doc.querySelectorAll("li").forEach((el) => el.prepend("• "));
      const description = clean(doc.body.textContent ?? "")
        .replace(/[ \t]+/g, " ")
        .replace(/ ?\n ?/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .slice(0, 20000);
      const title = clean(name(posting.title)) || clean(document.title.split(/ [|\-–] /)[0]);
      if (!title || !description) return null;
      // the page's address without trackers; gh_jid stays, it's the job on a company's own Greenhouse page
      const url = new URL(location.href);
      url.hash = "";
      for (const k of [...url.searchParams.keys()])
        if (/^(utm_|gh_src$|lever-(source|origin)$|src$|ref$|source$|trk$|fbclid$|gclid$)/.test(k)) url.searchParams.delete(k);
      return {
        title,
        company: clean(name(posting.hiringOrganization)),
        place: clean(place),
        logo: logoValue.startsWith("https://") ? logoValue : "",
        url: url.toString(),
        description,
        html: "",
      };
  };

  const fromLinkedin = (): Captured | null => {
    const id = location.pathname.match(/\/jobs\/view\/(\d+)/)?.[1] ?? new URLSearchParams(location.search).get("currentJobId");
    if (!id || !/^\d+$/.test(id)) return null;

    // LinkedIn changes its markup often. The 2026 signed-in UI has scrambled class names, so it's found by structure:
    // the "About the job" heading, its section's expandable-text-box, the pane's /jobs/view/<id> link and /company/ link.
    // The older signed-in and signed-out class names follow as fallbacks.
    const first = (root: ParentNode, selectors: string[]) => {
      for (const s of selectors) {
        const el = root.querySelector<HTMLElement>(s);
        if (el?.innerText.trim()) return el;
      }
      return null;
    };
    const aboutHeading = [...document.querySelectorAll<HTMLElement>("h2, h3")].find((h) => /^(about the job|sobre a vaga)$/i.test(h.innerText.trim()));
    const aboutSection = aboutHeading?.closest<HTMLElement>("[componentkey]") ?? null;
    const describe =
      first(document, ["#job-details", ".jobs-description__content", ".jobs-box__html-content", ".show-more-less-html__markup", ".description__text"]) ??
      (aboutSection && first(aboutSection, ["[data-testid='expandable-text-box']"])) ??
      aboutSection;
    if (!describe) return null;

    // the pane that holds the job, for `html` and to look for the title, company and logo
    const pane =
      describe.closest<HTMLElement>("[data-testid='lazy-column'], .jobs-search__job-details--container, .jobs-details, .job-view-layout, .decorated-job-posting__details, main") ??
      document.body;
    // the signed-out page keeps its top card (title, company, place) outside the description's pane: those class names
    // are specific enough to look for in the whole page when the pane doesn't have them
    const topCard = (selectors: string[]) => first(pane, selectors) ?? first(document, selectors);
    const titleEl =
      topCard([".job-details-jobs-unified-top-card__job-title h1", ".job-details-jobs-unified-top-card__job-title", ".top-card-layout__title"]) ??
      first(pane, [`a[href*='/jobs/view/${id}']`]);
    const companyEl =
      topCard([".job-details-jobs-unified-top-card__company-name", ".topcard__org-name-link"]) ?? first(pane, ["a[href*='/company/']"]);
    const logo = pane.querySelector<HTMLImageElement>(
      ".job-details-jobs-unified-top-card__container--two-pane img, .jobs-company img, .top-card-layout__entity-image, a[href*='/company/'] img",
    );
    // The tab title is "Title | Company | LinkedIn" for the open job on both the job's page and search results; it comes
    // first because the pane's /jobs/view/<id> links also wrap chips like "Full-time".
    const tab = document.title.replace(/^\(\d+\)\s*/, "").split(" | ");
    const [tabTitle, tabCompany] = tab.length >= 3 ? tab : [];
    const title = tabTitle || titleEl?.innerText || "";
    // place: the old UIs' metadata line, else the line under the title ("Greater São Paulo Area · Reposted 2 days ago · …")
    const lines = pane.innerText.split("\n").map((l) => l.trim()).filter(Boolean);
    const placeLine =
      topCard([
        ".job-details-jobs-unified-top-card__tertiary-description-container .tvm__text",
        ".job-details-jobs-unified-top-card__primary-description-container .tvm__text",
        ".topcard__flavor--bullet",
      ])?.innerText ?? lines.find((l, i) => i > 0 && lines[i - 1] === title.trim() && l.includes("·"));

    // Hide, for one read, whatever the user can't see but innerText would still return: opacity 0, zero or 1px boxes,
    // off-screen boxes, tiny type, aria-hidden. innerText already drops display:none and visibility:hidden.
    // shortcut: text coloured like its background still gets through; it shows up in the popup's card, which the user reviews.
    const hidden: Element[] = [];
    for (const el of describe.querySelectorAll<HTMLElement>("*")) {
      if (el.tagName === "BR") continue;
      const r = el.getBoundingClientRect();
      const tiny = parseFloat(getComputedStyle(el).fontSize) < 6;
      if (
        el.tagName === "BUTTON" || // "See more" / "Show more"
        el.getAttribute("aria-hidden") === "true" ||
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
        (el.textContent?.trim() && (r.width <= 1 || r.height <= 1 || tiny)) ||
        r.right + scrollX <= 0 ||
        r.bottom + scrollY <= 0
      )
        hidden.push(el);
    }
    const style = document.createElement("style");
    style.textContent = "[data-rayume-hidden]{display:none!important}";
    hidden.forEach((el) => el.setAttribute("data-rayume-hidden", ""));
    document.head.append(style);
    const read = describe.innerText;
    hidden.forEach((el) => el.removeAttribute("data-rayume-hidden"));
    style.remove();

    const description = clean(read)
      .replace(/^(about the job|sobre a vaga)\s*/i, "")
      .replace(/\n{3,}/g, "\n\n")
      .slice(0, 20000); // the API's cap on job-postings.description
    // "São Paulo, Brazil · 2 weeks ago · 40 applicants": keep the place
    const place = clean(placeLine).split("·")[0].trim();
    // a company link can hold more lines ("Amazon\n37,902,760 followers"): keep the name
    const company = clean(companyEl?.innerText.split("\n")[0]) || clean(tabCompany);
    if (!description || !clean(title)) return null;

    return {
      title: clean(title),
      company,
      place,
      logo: logo?.src.startsWith("https://") ? logo.src : "",
      url: `https://www.linkedin.com/jobs/view/${id}/`, // no tracking parameters
      description,
      html: pane.outerHTML,
    };
  };

  // LinkedIn first (its own pages carry a JobPosting too, without the clean /jobs/view/<id>/ url)
  return fromLinkedin() ?? (/(^|\.)linkedin\.com$/.test(location.hostname) ? null : fromJsonLd());
}
