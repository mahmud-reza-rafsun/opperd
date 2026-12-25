'use client';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

// /products er category filter — shadcn Select. Form GET submit e
// name="category" hidden input diye value jay (Radix Select name support kore).
// "All categories" er jonno empty value Radix e chole na, tai 'all' sentinel —
// submit er age page 'all' ke category chara dhore (searchParams check).
export default function CategorySelect({
    categories,
    categoryId,
}: {
    categories: { id: string; name: string }[];
    categoryId?: string;
}) {
    return (
        <Select name="category" defaultValue={categoryId ?? 'all'}>
            <SelectTrigger
                aria-label="Filter by category"
                className="h-11 w-full min-w-0 sm:w-48">
                <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                        {item.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
