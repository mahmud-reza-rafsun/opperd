import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                <Skeleton className="h-9 w-56 max-w-full" />
                <Skeleton className="mt-3 h-4 w-80 max-w-full" />
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <div key={index} className="flex flex-col gap-3">
                            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-11 w-full" />
                            <div className="grid grid-cols-2 gap-2">
                                <Skeleton className="h-11 w-full" />
                                <Skeleton className="h-11 w-full" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
