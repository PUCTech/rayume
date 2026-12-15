import { ResumesSkeleton, ShellSkeleton } from "../skeletons";

export default function Loading() {
  return (
    <ShellSkeleton>
      <ResumesSkeleton />
    </ShellSkeleton>
  );
}
