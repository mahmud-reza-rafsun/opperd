import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export const metadata: Metadata = {
    title: 'Sell a Product | Opperd',
    description:
        'List your second-hand or new product for sale on Opperd. Add a title, category, condition, price, description and image.',
};

// TODO: listing API লাগবে — ekhono ei page theke product publish hoy na.
// API ready hole ekhane productService.sellsProducts / sellProducts action call korte hobe,
// success hole toast.success dekhate hobe. Tar age fake success dekhano jabe na.
// Note: metadata export er jonno page ta server component; toast er jonno form ta
// alada client component file e nite hobe (ek file e metadata + 'use client' hoy na).
async function handleSubmit() {
    'use server';
    redirect('/sell?pending=1');
}

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ pending?: string }>;
}) {
    const { pending } = await searchParams;

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-12">
                <Card className="mx-auto w-full max-w-2xl">
                    <CardHeader>
                        <CardTitle className="text-xl font-bold tracking-tight break-words sm:text-2xl">
                            Sell a Product
                        </CardTitle>
                        <CardDescription>
                            Fill in the details below to list your product on Opperd.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        {pending && (
                            <p className="mb-5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm break-words text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                Listing API integration is pending — your product has not been
                                published yet.
                            </p>
                        )}

                        <form action={handleSubmit} className="flex flex-col gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="title">Product Title</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    placeholder="e.g. iPhone 13 Pro Max / Minimal Sofa"
                                    className="h-11 px-4"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid min-w-0 gap-2">
                                    <Label htmlFor="category">Category</Label>
                                    {/* placeholder options — real category API theke asbe */}
                                    <Select name="category" required>
                                        <SelectTrigger id="category" className="min-h-11 w-full px-4">
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="electronics">Electronics</SelectItem>
                                            <SelectItem value="furniture">Furniture</SelectItem>
                                            <SelectItem value="fashion">Fashion</SelectItem>
                                            <SelectItem value="vehicles">Vehicles</SelectItem>
                                            <SelectItem value="home-appliances">Home Appliances</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid min-w-0 gap-2">
                                    <Label htmlFor="condition">Condition</Label>
                                    <Select name="condition" defaultValue="GOOD" required>
                                        <SelectTrigger id="condition" className="min-h-11 w-full px-4">
                                            <SelectValue placeholder="Select condition" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="NEW">Brand New</SelectItem>
                                            <SelectItem value="LIKE_NEW">Like New</SelectItem>
                                            <SelectItem value="GOOD">Good Condition</SelectItem>
                                            <SelectItem value="FAIR">Fair / Used</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="price">Price</Label>
                                <Input
                                    id="price"
                                    name="price"
                                    type="number"
                                    inputMode="decimal"
                                    step="0.01"
                                    min="0"
                                    placeholder="e.g. 150"
                                    className="h-11 px-4"
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    placeholder="Write details about your item..."
                                    className="min-h-[110px] p-4"
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="imageUrl">Image URL</Label>
                                <Input
                                    id="imageUrl"
                                    name="imageUrl"
                                    type="url"
                                    placeholder="https://example.com/product-image.jpg"
                                    className="h-11 px-4"
                                />
                            </div>

                            <Button type="submit" className="h-11 w-full font-semibold">
                                Publish Product
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
