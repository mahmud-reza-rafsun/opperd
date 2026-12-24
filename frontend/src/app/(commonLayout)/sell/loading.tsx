import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    return (
        <main className="min-h-screen bg-background" aria-label="Loading sell form">
            <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-12">
                <div className="mx-auto w-full max-w-2xl rounded-xl border border-border/60 p-5 sm:p-6">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="mt-3 h-4 w-72 max-w-full" />
                    <div className="mt-6 grid gap-4">
                        <Skeleton className="h-28 w-full" />
                        <Skeleton className="h-11 w-full" />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Skeleton className="h-11 w-full" />
                            <Skeleton className="h-11 w-full" />
                        </div>
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </div>
            </div>
        </main>
    );
}
