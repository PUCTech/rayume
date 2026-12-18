import { Guide, guideMeta } from "../guide";

export const generateMetadata = guideMeta("applications");

export default function Page() {
  return <Guide slug="applications" />;
}
