import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main id="main-content" className="container space-y-10 py-14" aria-busy="true" aria-live="polite">
      <div className="space-y-4">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-12 w-full max-w-2xl" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="h-44 w-full rounded-lg" />
        ))}
      </div>
    </main>
  );
}
