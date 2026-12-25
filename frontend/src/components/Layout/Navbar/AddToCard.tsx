import { useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Trash2, TriangleAlertIcon, X, Plus, Minus, ArrowRight } from "lucide-react";
import { formatPrice } from "@/lib/product-images";
import { ProductThumb } from "@/components/orders/product-thumb";
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { useNavPanels } from "@/hooks/useNavPanels";
import { useCurrencyVersion } from '@/lib/currency';


export function CartDrawer() {
    useCurrencyVersion(); // location currency bodlale price update
    const cart = useCart((state) => state.items);
    const removeItem = useCart((state) => state.removeItem);
    const updateQty = useCart((state) => state.changeQty);
    const clearCartItems = useCart((state) => state.clearCart);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    // Open state shared — bottom nav-er Cart-o eki drawer khole, route noy
    const cartOpen = useNavPanels((state) => state.cartOpen);
    const setCartOpen = useNavPanels((state) => state.setCartOpen);

    const totalQty = cart.reduce((s, i) => s + i.qty, 0);
    // Currency onujayi subtotal — cart page-er eki hisab, geolocation
    // diye currency guess noy, shipping checkout-e hisab hobe
    const subtotals = cart.reduce<Record<string, number>>((acc, item) => {
        const code = (item.currency || "EUR").toUpperCase();
        acc[code] = (acc[code] || 0) + item.price * item.qty;
        return acc;
    }, {});

    const changeQty = (id: string, delta: number) => {
        const item = cart.find((i) => i.id === id);
        if (item) updateQty(id, Math.max(1, item.qty + delta));
    };

    const confirmRemoveItem = () => {
        if (deleteId !== null) {
            removeItem(deleteId);
            setDeleteId(null);
        }
    };

    return (
        <>
            <Drawer direction="right" open={cartOpen} onOpenChange={setCartOpen}>
                <DrawerTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Open cart"
                        className="relative h-10 w-10 shrink-0 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                    >
                        <ShoppingBag size={20} />
                        {totalQty > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-0.5 text-[10px] font-semibold text-white">
                                {totalQty > 99 ? "99+" : totalQty}
                            </span>
                        )}
                    </Button>
                </DrawerTrigger>

                <DrawerContent className="h-dvh data-[vaul-drawer-direction=right]:w-[min(90vw,400px)] data-[vaul-drawer-direction=right]:max-w-100 p-0 dark:border-zinc-800/60 dark:bg-gray-900 flex flex-col justify-between">
                    {/* Header */}
                    <DrawerHeader className="flex h-16 shrink-0 flex-row items-center justify-between border-b border-zinc-100 px-4 py-0 dark:border-zinc-800/60">
                        <div className="flex items-center gap-2">
                            <ShoppingBag className="h-5 w-5 text-blue-600" />
                            <DrawerTitle className="text-base font-medium tracking-tight text-zinc-900 dark:text-zinc-100">
                                Your Cart ({totalQty})
                            </DrawerTitle>
                        </div>
                        <DrawerClose asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Close cart"
                                className="h-9 w-9 shrink-0 cursor-pointer"
                            >
                                <X size={20} />
                            </Button>
                        </DrawerClose>
                    </DrawerHeader>

                    {/* Cart Body / Items List */}
                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                        {cart.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center space-y-3 py-12">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
                                    <ShoppingBag size={28} />
                                </div>
                                <p className="text-base font-medium text-zinc-800 dark:text-zinc-200">Your cart is empty</p>
                                <p className="text-xs text-zinc-500 max-w-55">Explore our products and add items to your cart to get started.</p>
                                <Button
                                    className="mt-2 h-11 bg-blue-600 px-5 font-medium text-white hover:bg-blue-700"
                                    onClick={() => setCartOpen(false)}
                                    asChild
                                >
                                    <Link href="/products">Browse products</Link>
                                </Button>
                            </div>
                        ) : (
                            cart.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-3 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-800/50"
                                >
                                    <ProductThumb
                                        src={item.image}
                                        alt={item.name}
                                        className="h-14 w-14 rounded-lg"
                                        sizes="56px"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <h4 className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            <Link
                                                href={`/products/${item.id}`}
                                                onClick={() => setCartOpen(false)}
                                                className="hover:underline"
                                            >
                                                {item.name}
                                            </Link>
                                        </h4>
                                        
                                        <div className="mt-1.5 flex items-center justify-between">
                                            <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                                {formatPrice(item.price, item.currency)}
                                            </span>
                                            {/* Quantity Controls */}
                                            <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/60 rounded-md px-1 py-0.5">
                                                <button
                                                    type="button"
                                                    aria-label={`Decrease quantity of ${item.name}`}
                                                    onClick={() => changeQty(item.id, -1)}
                                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                                >
                                                    <Minus size={14} />
                                                </button>
                                                <span className="px-1 text-xs font-medium text-zinc-800 dark:text-zinc-200">{item.qty}</span>
                                                <button
                                                    type="button"
                                                    aria-label={`Increase quantity of ${item.name}`}
                                                    onClick={() => changeQty(item.id, 1)}
                                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                                >
                                                    <Plus size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteId(item.id)}
                                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-zinc-400 transition-colors hover:text-red-600 dark:hover:text-red-400"
                                        aria-label={`Remove ${item.name} from cart`}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer / Summary & Checkout */}
                    {cart.length > 0 && (
                        <div className="shrink-0 border-t border-zinc-100 bg-zinc-50/80 p-4 dark:border-zinc-800/60 dark:bg-zinc-900/80 space-y-3">
                            <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                                {Object.entries(subtotals).map(([code, total]) => (
                                    <div key={code} className="flex justify-between text-sm">
                                        <span>
                                            Subtotal
                                            {Object.keys(subtotals).length > 1 ? ` (${code})` : ""}
                                        </span>
                                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                            {formatPrice(total, code)}
                                        </span>
                                    </div>
                                ))}
                                <p>Delivery charge will be calculated at checkout.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <Button
                                    variant="outline"
                                    asChild
                                    className="h-11 w-full cursor-pointer text-xs font-medium"
                                >
                                    <Link href="/cart" onClick={() => setCartOpen(false)}>
                                        View Cart
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    className="flex h-11 w-full cursor-pointer items-center gap-1.5 bg-blue-600 text-xs font-medium text-white hover:bg-blue-700"
                                >
                                    <Link href="/checkout" onClick={() => setCartOpen(false)}>
                                        Checkout <ArrowRight size={14} />
                                    </Link>
                                </Button>
                            </div>
                            <button
                                type="button"
                                onClick={clearCartItems}
                                className="mx-auto flex min-h-9 cursor-pointer items-center text-xs text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
                            >
                                Clear cart
                            </button>
                        </div>
                    )}
                </DrawerContent>
            </Drawer>

            {/* Delete Alert Dialog */}
            <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
                <AlertDialogContent className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/60 text-zinc-900 dark:text-zinc-100 shadow-2xl w-[calc(100%-2rem)] max-w-sm">
                    <AlertDialogHeader className="place-items-center items-center">
                        <div className="bg-red-100 dark:bg-red-950/50 mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
                            <TriangleAlertIcon className="text-red-600 dark:text-red-400 size-6" />
                        </div>
                        <AlertDialogTitle className="w-full text-center text-zinc-900 dark:text-zinc-100 text-base font-medium">
                            Are you sure you want to delete?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-center text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm">
                            This action cannot be undone. This will permanently remove the item from your cart.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="cursor-pointer text-xs">Cancel</AlertDialogCancel>
                        <AlertDialogAction className="cursor-pointer text-xs" variant="destructive" onClick={confirmRemoveItem}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
