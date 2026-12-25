'use client';

// Sob jaygay (homepage, all products, category, search) eki feed-style
// card — card-er kaj ProductCard-e, ekhane shudhu list merge + grid.
import Link from 'next/link';
import { PackageSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ProductItem } from '@/types/products.type';
import { demoProducts } from '@/data/demo-products';
import ProductCard from './ProductCard';

type ProductsProps = {
    products: ProductItem[] | { data?: ProductItem[] } | null | undefined;
    // true hole real product-er pore demo/show card boshe (site bhora dekhanor jonno)
    withDemo?: boolean;
    // category/search onujayi filter kora demo list dile setai boshe, sob demo na
    demoItems?: ProductItem[];
};

export default function Products({ products, withDemo = false, demoItems }: ProductsProps) {
    const realList: ProductItem[] = Array.isArray(products)
        ? products
        : products?.data && Array.isArray(products.data)
          ? products.data
          : [];
    const merged = withDemo ? [...realList, ...(demoItems ?? demoProducts)] : realList;
    // eki product duibar ashle (real + demo / load more) ekbar-i show korbe
    const productList = merged.filter(
        (product, index) => merged.findIndex((item) => item.id === product.id) === index,
    );

    if (productList.length === 0) {
        return (
            <div className="px-4 py-12 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                    <PackageSearch className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-4 font-medium">No products found.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Try another category, or be the first to sell here.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button asChild className="h-11 bg-blue-600 px-5 font-medium text-white hover:bg-blue-700">
                        <Link href="/products">Browse all products</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5 font-medium">
                        <Link href="/sell">Sell a product</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                {productList.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    );
}
