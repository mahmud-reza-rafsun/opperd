"use client";

// Mobile bottom navigation — feed-app vibe, kintu Opperd-er blue porichoy.
// Shudhu common layout-e boshe: dashboard-e sidebar ache bole sekhane
// dekhano hoy na, auth page-o porishkar thake. Desktop-e md:hidden.
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, Home, Plus, Search, ShoppingBag } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useNavPanels } from "@/hooks/useNavPanels";
import { useUser } from "@/hooks/useUser";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/hooks/useLanguage";

export default function MobileBottomNav() {
    const pathname = usePathname() ?? "/";
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const { user, loading } = useUser();
    // Search/Cart route-e jabe na — top navbar-er moto popup/drawer khulbe
    const searchOpen = useNavPanels((state) => state.searchOpen);
    const setSearchOpen = useNavPanels((state) => state.setSearchOpen);
    const cartOpen = useNavPanels((state) => state.cartOpen);
    const setCartOpen = useNavPanels((state) => state.setCartOpen);
    const items = useCart((state) => state.items);
    // persist kora cart SSR-e thake na — mount-er por badge dekhale
    // hydration mismatch hobe na
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false,
    );

    const cartCount = mounted ? items.reduce((sum, item) => sum + item.qty, 0) : 0;

    // Login na thakle Sell/Profile soja login page-e (popup noy) —
    // navbar-er Sell button-er eki rule, login-er por fire ashe.
    const sellHref = !loading && !user ? "/login?redirect=/sell" : "/sell";
    // Profile icon -> nijer profile page, dashboard noy.
    // Dashboard/Settings top menu theke alada jay.
    const profileHref = !loading && !user ? "/login?redirect=/profile" : "/profile";

    const searchActive =
        searchOpen ||
        pathname.startsWith("/products") ||
        pathname.startsWith("/product-category");
    const cartActive =
        cartOpen || pathname.startsWith("/cart") || pathname.startsWith("/checkout");

    const linkClass = (active: boolean) =>
        cn(
            "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
            active
                ? "text-blue-600 dark:text-blue-400"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
        );

    return (
        <nav
            aria-label="Mobile"
            data-mobile-bottom-nav
            className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-100 bg-white/95 shadow-[0_-1px_12px_rgba(0,0,0,0.04)] pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-zinc-800/70 dark:bg-gray-900/95"
        >
            <div className="mx-auto flex max-w-md items-stretch px-1">
                <Link
                    href="/"
                    aria-current={pathname === "/" ? "page" : undefined}
                    className={linkClass(pathname === "/")}
                >
                    <Home className="h-6 w-6" strokeWidth={pathname === "/" ? 2.1 : 1.6} aria-hidden="true" />
                    {t("home")}
                </Link>
                <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={searchOpen}
                    className={cn(linkClass(searchActive), "cursor-pointer")}
                >
                    <Search className="h-6 w-6" strokeWidth={searchActive ? 2.1 : 1.6} aria-hidden="true" />
                    {t("search")}
                </button>

                {/* Majhkhane Sell — blue circle, ektu prominent */}
                <Link
                    href={sellHref}
                    aria-label="Sell a product"
                    aria-current={pathname.startsWith("/sell") ? "page" : undefined}
                    className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
                >
                    <span
                        className={cn(
                            "-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-blue-700 via-blue-500 to-sky-400 text-white shadow-md shadow-blue-600/20 ring-4 ring-white transition-transform active:scale-95 dark:ring-gray-900",
                            pathname.startsWith("/sell") && "ring-blue-100 dark:ring-blue-950",
                        )}
                    >
                        <Plus className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <span className={cn(pathname.startsWith("/sell") && "text-blue-600 dark:text-blue-400")}>
                        {t("sell")}
                    </span>
                </Link>

                <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={cartOpen}
                    className={cn(linkClass(cartActive), "cursor-pointer")}
                >
                    <span className="relative">
                        <ShoppingBag className="h-6 w-6" strokeWidth={cartActive ? 2.1 : 1.6} aria-hidden="true" />
                        {cartCount > 0 && (
                            <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                                {cartCount > 99 ? "99+" : cartCount}
                            </span>
                        )}
                    </span>
                    {t("cart")}
                </button>
                <Link
                    href={profileHref}
                    aria-current={pathname.startsWith("/profile") ? "page" : undefined}
                    className={linkClass(pathname.startsWith("/profile"))}
                >
                    <CircleUserRound
                        className="h-6 w-6"
                        strokeWidth={pathname.startsWith("/profile") ? 2.1 : 1.6}
                        aria-hidden="true"
                    />
                    {t("profile")}
                </Link>
            </div>
        </nav>
    );
}
