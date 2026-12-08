// A resume as the signed-in pages show it, from the API's Resume (docs/backend/endpoints/resumes.md): id is its
// public_id, template its slug (also the basename of the template's sample in public/resumes/), job the posting
// it was tailored to (job_posting_id) and company that posting's name and logo, for the card, when the site has
// the logo. version is the current one. The Master Resume is your experiences rendered whole
// (docs/backend/endpoints/experiences.md), not a row in resumes; it sits in the list with id "master" so the
// pages can treat it like the others.
export type Saved = {
  id: string;
  title: string;
  template: string;
  job?: string;
  company?: { name: string; logo: string };
  updated: string;
  version?: number;
};

// Classic: the schema has no preferred template for the master. updated is when an experience last changed.
export const master: Saved = { id: "master", title: "Master resume", template: "classic", updated: "" };
