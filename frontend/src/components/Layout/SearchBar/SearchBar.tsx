'use client';

import * as React from "react";
import {
    Command,
    CommandDialog,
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
import { useLanguage } from "@/hooks/useLanguage";
import { useCurrencyVersion } from '@/lib/currency';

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
    useCurrencyVersion(); // location currency bodlale price update
    const router = useRouter();
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const open = useNavPanels((state) => state.searchOpen);
    const setOpen = useNavPanels((state) => state.setSearchOpen);
    const [searchTerm, setSearchTerm] = React.useState("");
    const [products, setProducts] = React.useState<Product[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [searchError, setSearchError] = React.useState(false);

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
            setSearchError(false);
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
                // Backend fail hole demo match thakle setai, na hole
                // "no products" na bole error state dekhai
                setSearchError(demoMatches.length === 0);
                setProducts(demoMatches);
            } else {
                setSearchError(false);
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
                aria-label="Search products"
                className="relative h-10 w-10 shrink-0 rounded-lg p-0 lg:w-64 lg:justify-start lg:px-4 lg:py-2.5 xl:w-80"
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
                onOpenChange={(next) => {
                    setOpen(next);
                    if (!next) setSearchTerm("");
                }}
                className="top-[24%] translate-y-0 max-w-[calc(100%-2rem)] sm:max-w-lg rounded-xl"
            >
                <Command shouldFilter={false} className="rounded-xl">
                    <CommandInput
                        value={searchTerm}
                        onValueChange={setSearchTerm}
                        className="h-14 text-sm"
                        placeholder={t("searchPlaceholder")}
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
                            <div className="px-4 py-8 text-center">
                                <p className="text-sm font-medium">
                                    {searchError
                                        ? "Search is unavailable right now."
                                        : searchTerm.trim()
                                          ? `No products found for "${searchTerm.trim()}".`
                                          : "Start typing to search products."}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {searchError
                                        ? "Please try again in a moment, or browse all products."
                                        : "Try a shorter word, or browse everything instead."}
                                </p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="mt-4 h-10 px-4 font-medium"
                                    onClick={() => {
                                        setOpen(false);
                                        router.push("/products");
                                    }}
                                >
                                    Browse all products
                                </Button>
                            </div>
                        ) : (
                            <CommandGroup heading="Products">
                                {products.map((product) => (
                                    <CommandItem
                                        key={product.id}
                                        value={`${product.id}-${product.productTitle}`}
                                        onSelect={() => { setOpen(false); router.push(`/products/${product.id}`); }}
                                        className="cursor-pointer"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="relative size-9 shrink-0 overflow-hidden rounded-md bg-muted">
                                                <Image
                                                    src={product.images}
                                                    alt={product.productTitle}
                                                    fill
                                                    className="object-cover"
                                                />
                                            </div>

                                            <span className="truncate">{product.productTitle}</span>
                                        </div>

                                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">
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
                                    className="min-h-10 cursor-pointer font-medium text-blue-600 dark:text-blue-400"
                                >
                                    View all results for &ldquo;{searchTerm.trim()}&rdquo;
                                </CommandItem>
                            </CommandGroup>
                        )}
                    </CommandList>

                    <CommandSeparator />

                    <div className="text-muted-foreground hidden flex-wrap items-center gap-4 p-4 sm:flex">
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
