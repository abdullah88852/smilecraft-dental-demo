import { TreatmentCardSkeletonGrid } from "@/components/ui/SkeletonLoaders";

export default function TreatmentsLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="space-y-2">
        <div className="h-9 w-64 rounded-xl skeleton-shimmer" />
        <div className="h-5 w-80 max-w-full rounded-lg skeleton-shimmer" />
      </div>
      <TreatmentCardSkeletonGrid count={8} />
    </div>
  );
}
