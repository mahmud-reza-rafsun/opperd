'use client';

// Sob jaygay (homepage, all products, category, search) eki feed-style
// card — card-er kaj ProductCard-e, ekhane shudhu list merge + grid.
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
            <div className="px-4 py-10 text-center">
                <p className="text-gray-500 dark:text-gray-400">No products found.</p>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                {productList.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    );
}
