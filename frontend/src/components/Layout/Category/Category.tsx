'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCategories } from '@/hooks/useCategories';
import { demoCategories } from '@/data/demo-products';

export default function Category() {
    const { categories: apiCategories, loading } = useCategories();
    // API/DB theke category na ele demo category show kore (seed hole API category asbe)
    const categories = apiCategories.length > 0 ? apiCategories : demoCategories;

    return (
        <div className='container mx-auto min-w-0 py-6 sm:py-8'>
            <div className="mb-6 flex flex-col items-center justify-between border-none bg-blue-500 px-4 py-5 sm:mb-8 sm:flex-row sm:p-6 lg:rounded-md dark:bg-blue-500/90">
                <div className="mx-auto max-w-full text-center text-lg font-semibold break-words uppercase text-white sm:text-xl lg:text-2xl">
                    Browse by Categories
                </div>
            </div>

            <h2 className='px-4 text-xl font-bold break-words text-gray-800 sm:px-5 lg:px-0 lg:text-2xl dark:text-gray-100'>Today's Deals</h2>

            {/* Loading & Error States */}
            {loading && apiCategories.length === 0 && <p className="px-5 lg:px-0 mt-4 text-gray-500">Loading categories...</p>}

            {/* Categories Grid */}
            {(!loading || categories.length > 0) && (
                <div className='mt-4 grid grid-cols-2 gap-3 px-4 min-[480px]:grid-cols-3 sm:gap-4 sm:px-5 md:grid-cols-4 lg:grid-cols-6 lg:gap-6 lg:px-0'>
                    {Array.isArray(categories) && categories.map((category) => (
                        <Link
                            key={category.id}
                            href={`/product-category/${category.id}`}
                            className='group relative flex min-w-0 flex-col justify-between rounded-md bg-transparent'
                        >
                            <div className='flex h-36 flex-col items-center justify-center sm:h-44 lg:h-52'>
                                <div className='isolate relative h-full w-full overflow-hidden rounded-md bg-gray-100 dark:bg-zinc-800'>
                                    {category.image ? (
                                        <Image
                                            src={category.image}
                                            alt={category.name || 'Category'}
                                            fill
                                            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 16vw"
                                            className='object-cover transition-transform duration-300 group-hover:scale-105'
                                        />
                                    ) : null}
                                    <div className='absolute top-2 left-2 max-w-[calc(100%-1rem)] rounded-sm border border-white/10 bg-black/40 px-2.5 py-1 backdrop-blur-md sm:top-3 sm:left-3 sm:px-3'>
                                        <h3 className='truncate text-xs font-semibold text-white'>
                                            {category.name}
                                        </h3>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
