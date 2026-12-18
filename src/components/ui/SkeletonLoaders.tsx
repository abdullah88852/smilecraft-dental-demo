export function TreatmentCardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading treatments"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-row md:flex-col"
        >
          <div className="w-28 min-[400px]:w-32 md:w-full h-32 md:h-auto md:aspect-[16/10] shrink-0 skeleton-shimmer" />
          <div className="p-4 flex-1 space-y-2.5">
            <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-full rounded-md skeleton-shimmer" />
            <div className="h-4 w-1/2 rounded-md skeleton-shimmer" />
            <div className="pt-2 flex gap-2">
              <div className="h-11 w-20 rounded-xl skeleton-shimmer" />
              <div className="h-11 w-24 rounded-xl skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DentistCardSkeletonGrid({
  count = 3,
  compactBooking = false,
}: {
  count?: number;
  compactBooking?: boolean;
}) {
  if (compactBooking) {
    return (
      <div
        role="status"
        aria-label="Loading dentists"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5"
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border-2 border-slate-200 bg-white overflow-hidden p-2 space-y-2"
          >
            <div className="w-full aspect-[4/2.8] rounded-xl skeleton-shimmer" />
            <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded skeleton-shimmer" />
            <div className="h-5 w-full rounded-md skeleton-shimmer" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Loading dentists"
      className="grid grid-cols-1 md:grid-cols-3 gap-5"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-[410px] sm:h-[420px] rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between"
        >
          <div className="flex-1 skeleton-shimmer" />
          <div className="p-5 space-y-2 border-t border-slate-100">
            <div className="h-5 w-2/3 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-1/2 rounded-md skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReviewCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading reviews"
      className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 space-y-5"
    >
      <div className="flex items-center justify-between">
        <div className="h-6 w-36 rounded-full skeleton-shimmer" />
        <div className="h-5 w-24 rounded-md skeleton-shimmer" />
      </div>
      <div className="space-y-2.5 min-h-[104px]">
        <div className="h-5 w-full rounded-md skeleton-shimmer" />
        <div className="h-5 w-5/6 rounded-md skeleton-shimmer" />
        <div className="h-4 w-48 rounded-md skeleton-shimmer mt-2" />
      </div>
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
        <div className="flex gap-2">
          <div className="h-2.5 w-7 rounded-full skeleton-shimmer" />
          <div className="h-2.5 w-2.5 rounded-full skeleton-shimmer" />
          <div className="h-2.5 w-2.5 rounded-full skeleton-shimmer" />
        </div>
        <div className="flex gap-2">
          <div className="w-11 h-11 rounded-xl skeleton-shimmer" />
          <div className="w-11 h-11 rounded-xl skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function TimeSlotSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading available time slots"
      className="grid grid-cols-3 sm:grid-cols-4 gap-2"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="min-h-[44px] rounded-lg skeleton-shimmer" />
      ))}
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading admin workspace" className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5">
        <div className="h-5 w-48 rounded-lg skeleton-shimmer" />
        <div className="h-4 w-72 rounded-md skeleton-shimmer" />
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <div className="h-5 w-24 rounded skeleton-shimmer" />
                <div className="h-5 w-36 rounded skeleton-shimmer" />
                <div className="h-5 w-20 rounded-full skeleton-shimmer" />
              </div>
              <div className="h-3.5 w-64 max-w-full rounded skeleton-shimmer" />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="h-9 w-16 rounded-lg skeleton-shimmer" />
              <div className="h-9 w-24 rounded-lg skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
