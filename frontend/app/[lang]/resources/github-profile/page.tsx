import { Guide, guideMeta } from "../guide";

export const generateMetadata = guideMeta("github-profile");

export default function Page() {
  return <Guide slug="github-profile" />;
}
