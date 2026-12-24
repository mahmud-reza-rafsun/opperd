import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10" aria-label="Loading">
            <div className="w-full max-w-sm rounded-lg border border-border/60 p-5 sm:p-6">
                <Skeleton className="mx-auto h-7 w-40" />
                <Skeleton className="mx-auto mt-3 h-4 w-56 max-w-full" />
                <Skeleton className="mt-6 h-11 w-full" />
                <Skeleton className="mt-4 h-11 w-full" />
                <Skeleton className="mt-4 h-11 w-full" />
                <Skeleton className="mx-auto mt-6 h-4 w-48" />
            </div>
        </main>
    );
}
