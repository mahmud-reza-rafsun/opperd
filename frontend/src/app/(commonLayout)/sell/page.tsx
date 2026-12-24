import type { Metadata } from 'next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { categoryService } from '@/service/category.service';
import type { CategoryItem } from '@/types/category.type';
import SellForm from './SellForm';

export const metadata: Metadata = {
    title: 'Sell a Product | Opperd',
    description:
        'List your second-hand or new product for sale on Opperd. Add photos, a title, category, condition, price, description and location.',
};

export default async function Page() {
    const response = await categoryService.getAllCategories();
    const raw = response?.data;
    const categories: CategoryItem[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-12">
                <Card className="mx-auto w-full max-w-2xl">
                    <CardHeader>
                        <CardTitle className="text-xl font-bold tracking-tight break-words sm:text-2xl">
                            Sell a Product
                        </CardTitle>
                        <CardDescription>
                            Add photos and details below to list your product on Opperd.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <SellForm
                            categories={categories}
                            categoriesError={
                                categories.length === 0
                                    ? response?.error || 'No categories available'
                                    : null
                            }
                        />
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
