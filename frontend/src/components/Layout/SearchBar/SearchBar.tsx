'use client';

import * as React from "react";
import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import {
    SearchIcon,
    Undo2Icon,
    ArrowUpIcon,
    ArrowDownIcon,
} from "lucide-react";
import { searchAction } from "@/components/actions/searchAction";
import { searchDemoProducts } from "@/data/demo-products";
import { formatPrice, parseProductImages } from "@/lib/product-images";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useNavPanels } from "@/hooks/useNavPanels";

type Product = {
    id: string;
    images: string;
    price: string;
    productTitle: string;
};

// withDialog=false hole shudhu trigger button — popup ekta-i thakbe,
// na hole navbar-er duita SearchBar duita dialog khule felto.
// Open state shared: bottom nav-er Search-o eki popup khole.
export default function SearchBar({ withDialog = true }: { withDialog?: boolean }) {
    const router = useRouter();
    const open = useNavPanels((state) => state.searchOpen);
    const setOpen = useNavPanels((state) => state.setSearchOpen);
    const [searchTerm, setSearchTerm] = React.useState("");
    const [products, setProducts] = React.useState<Product[]>([]);
    const [loading, setLoading] = React.useState(false);

    React.useEffect(() => {
        if (!withDialog) return;
        const down = (event: KeyboardEvent) => {
            if (event.key === "j" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOpen(!useNavPanels.getState().searchOpen);
            }
        };

        document.addEventListener("keydown", down);

        return () => document.removeEventListener("keydown", down);
    }, [withDialog, setOpen]);

    React.useEffect(() => {
        if (!open || !searchTerm.trim()) {
            setProducts([]);
            setLoading(false);
            return;
        }

        let active = true;

        const timer = setTimeout(async () => {
            setLoading(true);

            const result = await searchAction({
                searchTerm: searchTerm.trim(),
            });

            if (!active) return;

            // Backend error/empty holeo demo product search-e match korbe
            const demoMatches: Product[] = searchDemoProducts(searchTerm.trim()).map(
                (item) => ({
                    id: item.id,
                    images: parseProductImages(item.images, item.thumbnail)[0] || "/logo.png",
                    price: formatPrice(item.price, item.currency),
                    productTitle: item.productTitle,
                }),
            );
            if (result.error) {
                setProducts(demoMatches);
            } else {
                const productList = result.data?.data || result.data || [];
                const realList: Product[] = (Array.isArray(productList) ? productList : []).map(
                    (item: any) => ({
                        id: item.id,
                        images:
                            parseProductImages(item.images, item.thumbnail)[0] || "/logo.png",
                        price: formatPrice(item.price, item.currency),
                        productTitle: item.productTitle,
                    }),
                );
                setProducts([
                    ...realList,
                    ...demoMatches.filter(
                        (demo) => !realList.some((item) => item.id === demo.id),
                    ),
                ]);
            }

            setLoading(false);
        }, 400);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [searchTerm, open]);

    return (
        <>
            <Button
                onClick={() => setOpen(true)}
                variant="outline"
                className="relative h-10 w-10 shrink-0 rounded-lg p-0 lg:w-80 lg:justify-start lg:px-4 lg:py-2.5 xl:w-96"
            >
                <SearchIcon className="size-4 shrink-0 text-muted-foreground lg:mr-3" />

                <span className="hidden text-sm font-normal text-muted-foreground lg:inline-flex">
                    Search products, categories...
                </span>

                <Kbd className="hidden lg:inline-flex ml-auto pointer-events-none text-[10px]">
                    ⌘J
                </Kbd>
            </Button>

            {withDialog && (
            <CommandDialog
                open={open}
                onOpenChange={setOpen}
                className="top-[24%] translate-y-0 max-w-[calc(100%-2rem)] sm:max-w-lg rounded-xl"
            >
                <Command shouldFilter={false} className="rounded-xl">
                    <CommandInput
                        value={searchTerm}
                        onValueChange={setSearchTerm}
                        className="h-14 text-sm"
                        placeholder="Search products..."
                    />

                    <CommandList className="max-h-105">
                        {loading ? (
                            <div className="p-2 space-y-2">
                                {[1, 2, 3].map((item) => (
                                    <div key={item} className="flex items-center gap-3 p-2">
                                        <Skeleton className="size-9 rounded-md" />
                                        <div className="space-y-1.5 flex-1">
                                            <Skeleton className="h-4 w-3/4" />
                                        </div>
                                        <Skeleton className="h-4 w-12" />
                                    </div>
                                ))}
                            </div>
                        ) : products.length === 0 ? (
                            <CommandEmpty>
                                {searchTerm.trim()
                                    ? "No products found."
                                    : "Start typing to search products."}
                            </CommandEmpty>
                        ) : (
                            <CommandGroup heading="Products">
                                {products.map((product) => (
                                    <CommandItem
                                        key={product.id}
                                        value={product.productTitle}
                                        onSelect={() => { setOpen(false); router.push(`/products/${product.id}`); }}
                                        className="cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="relative size-9 shrink-0 overflow-hidden rounded-md bg-muted">
                                                <Image
                                                    src={product.images}
                                                    alt={product.productTitle}
                                                    fill
                                                    className="object-cover"
                                                />
                                            </div>

                                            <span>{product.productTitle}</span>
                                        </div>

                                        <span className="ml-auto text-xs text-muted-foreground">
                                            {product.price}
                                        </span>
                                    </CommandItem>
                                ))}
                                <CommandItem
                                    value={`view-all-${searchTerm}`}
                                    onSelect={() => {
                                        setOpen(false);
                                        router.push(
                                            `/products?search=${encodeURIComponent(searchTerm.trim())}`,
                                        );
                                    }}
                                    className="cursor-pointer font-medium text-blue-600 dark:text-blue-400"
                                >
                                    View all results for &ldquo;{searchTerm.trim()}&rdquo;
                                </CommandItem>
                            </CommandGroup>
                        )}
                    </CommandList>

                    <CommandSeparator />

                    <div className="text-muted-foreground flex flex-wrap items-center gap-4 p-4">
                        <div className="flex flex-1 items-center gap-2">
                            <kbd className="rounded border px-1 text-sm">esc</kbd>
                            <span>To close</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="flex size-5 items-center justify-center rounded border">
                                <Undo2Icon className="size-4" />
                            </div>
                            <span>To Select</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="flex size-5 items-center justify-center rounded border">
                                <ArrowUpIcon className="size-4" />
                            </div>

                            <div className="flex size-5 items-center justify-center rounded border">
                                <ArrowDownIcon className="size-4" />
                            </div>

                            <span>To Navigate</span>
                        </div>
                    </div>
                </Command>
            </CommandDialog>
            )}
        </>
    );
}
