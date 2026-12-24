import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    return (
        <main className="min-h-screen bg-background" aria-label="Loading orders">
            <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
                <Skeleton className="h-8 w-40" />
                <Skeleton className="mt-3 h-4 w-80 max-w-full" />
                <div className="mt-6 rounded-xl border border-border/60 p-5">
                    <Skeleton className="h-5 w-32" />
                    <div className="mt-5 flex flex-col gap-3">
                        {Array.from({ length: 5 }).map((_, index) => (
                            <div key={index} className="flex items-center gap-4">
                                <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
                                <Skeleton className="h-4 w-1/4" />
                                <Skeleton className="hidden h-4 w-1/5 sm:block" />
                                <Skeleton className="ml-auto h-4 w-16" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
}
