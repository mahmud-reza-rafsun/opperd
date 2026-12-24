import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
    title: 'Track Order | Opperd',
    description: 'Track the delivery status of your order.',
};

const steps = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

export default async function OrderTrackingPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto max-w-3xl px-4 py-6 sm:py-8">
                <Button asChild variant="ghost" size="sm" className="-ml-2 h-10 px-3 sm:h-8">
                    <Link href="/orders">
                        <ArrowLeft className="h-4 w-4" />
                        Back to orders
                    </Link>
                </Button>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl font-bold sm:text-3xl">Track Order</h1>
                    <Badge variant="secondary" className="whitespace-normal text-center">Live status API pending</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                    Order ID: <span className="font-medium break-all text-foreground">{id}</span>
                </p>

                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Delivery Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {/* status API connect hole current step highlight hobe */}
                        <ol className="flex flex-col">
                            {steps.map((step, index) => (
                                <li key={step} className="relative flex gap-4 pb-8 last:pb-0">
                                    {index < steps.length - 1 && (
                                        <span className="absolute left-4 top-8 h-[calc(100%-2rem)] w-px bg-border" />
                                    )}
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-medium text-muted-foreground">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0 pt-1">
                                        <p className="font-medium break-words">{step}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Waiting for live status update.
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </CardContent>
                </Card>

                <p className="mt-4 text-sm text-muted-foreground">
                    Live tracking will be available once the order status API is connected.
                </p>
            </div>
        </main>
    );
}
