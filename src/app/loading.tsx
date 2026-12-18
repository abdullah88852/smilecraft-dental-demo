import {
  DentistCardSkeletonGrid,
  ReviewCardSkeleton,
  TreatmentCardSkeletonGrid,
} from "@/components/ui/SkeletonLoaders";

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page content"
      className="min-h-screen bg-white px-4 sm:px-6 lg:px-8 py-10 max-w-7xl mx-auto space-y-10"
    >
      <div className="space-y-3">
        <div className="h-9 w-64 rounded-xl skeleton-shimmer" />
        <div className="h-5 w-96 max-w-full rounded-lg skeleton-shimmer" />
      </div>
      <TreatmentCardSkeletonGrid count={4} />
      <DentistCardSkeletonGrid count={3} />
      <ReviewCardSkeleton />
    </div>
  );
}
