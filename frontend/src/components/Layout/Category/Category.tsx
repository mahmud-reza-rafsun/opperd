'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
    Baby,
    Bike,
    Car,
    Cpu,
    Home,
    LayoutGrid,
    Music,
    Shirt,
    Sofa,
    type LucideIcon,
} from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { demoCategories } from '@/data/demo-products';

// Category image na thakle name dekhe icon boshe
function categoryIcon(name: string): LucideIcon {
    const key = name.toLowerCase();
    if (/electronic|phone|computer|gadget|tech/.test(key)) return Cpu;
    if (/furniture|sofa/.test(key)) return Sofa;
    if (/vehicle|car|bike|motor/.test(key)) return Car;
    if (/fashion|cloth|wear|shoe/.test(key)) return Shirt;
    if (/home|kitchen|garden/.test(key)) return Home;
    if (/sport|fitness|bicycle|cycle/.test(key)) return Bike;
    if (/baby|kid|child|toy/.test(key)) return Baby;
    if (/music|instrument/.test(key)) return Music;
    return LayoutGrid;
}

export default function Category() {
    const { categories: apiCategories } = useCategories();
    // API/DB theke category na ele demo category show kore (seed hole API category asbe)
    const categories = apiCategories.length > 0 ? apiCategories : demoCategories;

    return (
        <section aria-label="Browse by categories" className='container mx-auto min-w-0 py-6 sm:py-8'>
            <div className="flex flex-wrap items-end justify-between gap-2 px-4 sm:px-5 lg:px-0">
                <div>
                    <h2 className='text-xl font-semibold break-words text-gray-800 lg:text-2xl dark:text-gray-100'>
                        Browse by Categories
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">Today&apos;s deals, category by category</p>
                </div>
                <Link href="/products" className="inline-flex min-h-10 items-center text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
                    View all
                </Link>
            </div>

            {/* Story-circle style: mobile-e horizontal scroll, boro screen-e wrap.
                Ring Opperd blue gradient — onno app-er rong copy noy. */}
            <div
                data-category-circles
                className='no-scrollbar mt-5 flex snap-x gap-4 overflow-x-auto px-4 pb-1 sm:gap-6 sm:px-5 md:flex-wrap md:overflow-visible lg:px-0'
            >
                {Array.isArray(categories) && categories.map((category) => {
                    const Icon = categoryIcon(category.name || '');
                    return (
                        <Link
                            key={category.id}
                            href={`/product-category/${category.id}`}
                            aria-label={`Browse ${category.name}`}
                            className='group flex w-20 shrink-0 snap-start flex-col items-center gap-2 sm:w-24'
                        >
                            <span className='rounded-full bg-gradient-to-tr from-blue-700 via-blue-500 to-sky-300 p-[3px] transition-transform duration-300 group-hover:scale-105 group-active:scale-95'>
                                <span className='block rounded-full bg-background p-[3px]'>
                                    <span className='relative flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full bg-blue-50 text-blue-600 sm:h-20 sm:w-20 dark:bg-blue-950 dark:text-blue-300'>
                                        {category.image ? (
                                            <Image
                                                src={category.image}
                                                alt={category.name || 'Category'}
                                                fill
                                                sizes="(max-width: 640px) 68px, 80px"
                                                className='object-cover transition-transform duration-300 group-hover:scale-110'
                                            />
                                        ) : (
                                            <Icon className='h-8 w-8' aria-hidden="true" />
                                        )}
                                    </span>
                                </span>
                            </span>
                            <span className='w-full truncate text-center text-xs font-medium text-foreground sm:text-sm'>
                                {category.name}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
