import { Guide, guideMeta } from "../guide";

export const generateMetadata = guideMeta("resume-guide");

export default function Page() {
  return <Guide slug="resume-guide" />;
}
