export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page content"
      className="min-h-screen bg-white px-4 sm:px-6 lg:px-8 py-12 max-w-5xl mx-auto space-y-6"
    >
      <div className="h-8 w-56 rounded-xl bg-mint-100 animate-pulse" />
      <div className="h-12 w-3/4 rounded-xl bg-slate-100 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
}
