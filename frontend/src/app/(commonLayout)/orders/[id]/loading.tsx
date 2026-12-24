import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    return (
        <main className="min-h-screen bg-background" aria-label="Loading order details">
            <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="mt-3 h-4 w-64 max-w-full" />
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="rounded-xl border border-border/60 p-4">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="mt-3 h-6 w-32" />
                        </div>
                    ))}
                </div>
                <div className="mt-4 rounded-xl border border-border/60 p-5">
                    <Skeleton className="h-5 w-40" />
                    <div className="mt-5 flex flex-col gap-3">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={index} className="flex items-center gap-4">
                                <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
                                <Skeleton className="h-4 w-1/3" />
                                <Skeleton className="ml-auto h-4 w-20" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
}
