import { Guide, guideMeta } from "../guide";

export const generateMetadata = guideMeta("ats-checklist");

export default function Page() {
  return <Guide slug="ats-checklist" />;
}
