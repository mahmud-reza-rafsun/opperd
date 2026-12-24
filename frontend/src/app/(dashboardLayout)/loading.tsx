import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
    return (
        <div className="p-4 sm:p-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-3 h-4 w-72 max-w-full" />

            {/* stat cards */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="flex flex-col gap-3 rounded-xl border border-border/60 p-4">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-3 w-32" />
                    </div>
                ))}
            </div>

            {/* table rows */}
            <div className="mt-6 rounded-xl border border-border/60 p-4">
                <Skeleton className="h-5 w-40" />
                <div className="mt-4 flex flex-col gap-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div key={index} className="flex items-center gap-4">
                            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                            <Skeleton className="h-4 w-1/4" />
                            <Skeleton className="hidden h-4 w-1/4 sm:block" />
                            <Skeleton className="ml-auto h-4 w-16" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
