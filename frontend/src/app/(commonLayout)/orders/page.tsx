import type { Metadata } from 'next';
import Link from 'next/link';
import { Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

export const metadata: Metadata = {
    title: 'My Orders | Opperd',
    description: 'View your orders and track their delivery status.',
};

export default function OrdersPage() {
    // order API connect hole ekhane real orders list asbe
    const orders: { id: string; date: string; total: number; status: string }[] = [];

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
                <h1 className="text-2xl font-bold sm:text-3xl">My Orders</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Once you place an order, you can track its status from here.
                </p>

                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Order History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {orders.length === 0 ? (
                            <div className="px-2 py-10 text-center">
                                <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                                <p className="mt-4 font-medium">No orders yet</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Your placed orders will appear here with tracking updates.
                                </p>
                                <Button asChild className="mt-6 h-11 px-5 sm:h-9">
                                    <Link href="/products">Browse products</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                                <Table className="min-w-[560px]">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Order ID</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Total</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {orders.map((order) => (
                                            <TableRow key={order.id}>
                                                <TableCell className="font-medium break-all whitespace-normal">
                                                    {order.id}
                                                </TableCell>
                                                <TableCell>{order.date}</TableCell>
                                                <TableCell>
                                                    ৳{order.total.toLocaleString('en-BD')}
                                                </TableCell>
                                                <TableCell>{order.status}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                                                        <Link href={`/orders/${order.id}`}>
                                                            Track
                                                        </Link>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
