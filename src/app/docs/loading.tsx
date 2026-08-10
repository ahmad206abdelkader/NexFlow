import { Skeleton } from "@/components/ui/skeleton";

export default function DocsLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-5 py-12 sm:px-8">
      <div className="space-y-4 border-b pb-8">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-6 w-full max-w-2xl" />
      </div>
      {["first", "second", "third"].map((section) => (
        <div key={section} className="space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      ))}
      <span className="sr-only">Loading documentation...</span>
    </div>
  );
}
