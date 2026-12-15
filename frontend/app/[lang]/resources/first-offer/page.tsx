import { Guide, guideMeta } from "../guide";

export const generateMetadata = guideMeta("first-offer");

export default function Page() {
  return <Guide slug="first-offer" />;
}
