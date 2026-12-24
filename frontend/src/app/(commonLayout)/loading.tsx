import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-5 lg:px-0 pt-8">
                <Skeleton className="h-9 w-56" />
                <Skeleton className="mt-3 h-4 w-80 max-w-full" />
                <Skeleton className="mt-6 h-10 w-full max-w-xl" />
            </div>

            <div className="container mx-auto py-8">
                <div className="grid grid-cols-1 gap-6 px-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:px-0 mt-4">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <div key={index} className="flex flex-col gap-3">
                            <Skeleton className="h-64 w-full rounded-xl" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
