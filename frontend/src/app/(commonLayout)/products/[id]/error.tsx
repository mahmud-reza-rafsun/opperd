'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-4 py-16 text-center break-words">
                <h2 className="text-xl font-semibold">Something went wrong</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                    {error.message || 'We could not load this page. Please try again.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button
                        type="button"
                        onClick={reset}
                        className="h-11 bg-blue-600 px-5 text-white hover:bg-blue-700"
                    >
                        Try again
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5">
                        <Link href="/products">Browse products</Link>
                    </Button>
                </div>
            </div>
        </main>
    );
}
