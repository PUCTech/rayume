export type Captured = { title: string; company: string; place: string; logo: string; url: string; description: string; html: string };

// Runs inside the LinkedIn tab through chrome.scripting.executeScript, which serializes the function: it can't use
// imports or anything outside its own body. Returns null when the tab isn't showing a job, so the popup shows No job.
// Text follows docs/security/README.md (prompt injection, defence 5): only what the user can see, no zero-width
// characters. `html` is the job pane's raw markup, hidden parts included; it's never shown, so don't feed it to the AI.
export function capture(): Captured | null {
  const id = location.pathname.match(/\/jobs\/view\/(\d+)/)?.[1] ?? new URLSearchParams(location.search).get("currentJobId");
  if (!id || !/^\d+$/.test(id)) return null;

  // LinkedIn changes its markup often: signed-in class names first, then the signed-out page's, then structure
  const first = (root: ParentNode, selectors: string[]) => {
    for (const s of selectors) {
      const el = root.querySelector<HTMLElement>(s);
      if (el?.innerText.trim()) return el;
    }
    return null;
  };
  const aboutHeading = [...document.querySelectorAll<HTMLElement>("h2, h3")].find((h) => /^(about the job|sobre a vaga)$/i.test(h.innerText.trim()));
  const describe =
    first(document, ["#job-details", ".jobs-description__content", ".jobs-box__html-content", ".show-more-less-html__markup", ".description__text"]) ??
    (aboutHeading?.parentElement as HTMLElement | null);
  const titleEl = first(document, [".job-details-jobs-unified-top-card__job-title h1", ".job-details-jobs-unified-top-card__job-title", ".top-card-layout__title", "main h1", "h1"]);
  if (!describe || !titleEl) return null;

  // the pane that holds the job, for `html` and to look for the company and logo near the title
  const pane =
    describe.closest<HTMLElement>(".jobs-search__job-details--container, .jobs-details, .job-view-layout, .decorated-job-posting__details, main") ?? document.body;
  const companyEl = first(pane, [".job-details-jobs-unified-top-card__company-name", ".topcard__org-name-link", "a[href*='/company/']:not(:has(img))"]);
  const placeEl = first(pane, [
    ".job-details-jobs-unified-top-card__tertiary-description-container .tvm__text",
    ".job-details-jobs-unified-top-card__primary-description-container .tvm__text",
    ".topcard__flavor--bullet",
  ]);
  const logo = pane.querySelector<HTMLImageElement>(
    ".job-details-jobs-unified-top-card__container--two-pane img, .jobs-company img, .top-card-layout__entity-image, a[href*='/company/'] img",
  );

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

  const clean = (s: string | undefined) => (s ?? "").replace(/[​-‍⁠﻿­]/g, "").trim();
  const description = clean(read)
    .replace(/^(about the job|sobre a vaga)\s*/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .slice(0, 20000); // the API's cap on job-postings.description
  // signed-in pages put "São Paulo, Brazil · 2 weeks ago · 40 applicants" in one line: keep the place
  const place = clean(placeEl?.innerText).split("·")[0].trim();
  // the tab title is "Title | Company | LinkedIn" on a job's own page, a fallback for the company
  const company = clean(companyEl?.innerText) || clean(document.title.split(" | ")[1]);
  if (!description) return null;

  return {
    title: clean(titleEl.innerText),
    company,
    place,
    logo: logo?.src.startsWith("https://") ? logo.src : "",
    url: `https://www.linkedin.com/jobs/view/${id}/`, // no tracking parameters
    description,
    html: pane.outerHTML,
  };
}
