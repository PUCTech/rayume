import { Guide, guideMeta } from "../guide";

export const generateMetadata = guideMeta("interview-prep");

export default function Page() {
  return <Guide slug="interview-prep" />;
}
