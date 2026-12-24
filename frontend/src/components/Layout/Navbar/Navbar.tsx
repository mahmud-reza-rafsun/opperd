"use client";

import { UserRoundPlus, } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import NotificationDropdown from "./Notification";
import Theme from "@/components/provider/Theme";
import { useLocation } from "@/hooks/useLocation";
import SellProduct from "./SellProduct";
import { useUser } from "@/hooks/useUser";
import UserMenu from "@/components/modules/user/User";
import SearchBar from "../SearchBar/SearchBar";
import { CartDrawer } from "./AddToCard";

export default function Navbar() {
    const { location } = useLocation();
    const { user, loading } = useUser();
    // Mobile-e top navbar nai — bottom nav-i main navigation,
    // duita navbar eksathe biroktikor. Desktop-e (md+) ager motoi.
    return (
        <header className="sticky top-0 z-50 hidden w-full border-b border-zinc-100 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.03)] backdrop-blur transition-colors md:block dark:border-zinc-800/70 dark:bg-gray-900/95">

            <div className="container mx-auto px-2.5 sm:px-4">

                <div className="relative flex h-16 min-w-0 items-center justify-between gap-1.5 sm:gap-3 lg:gap-5">
                    {/* Logo */}
                    <Link href="/" aria-label="Opperd home" className="z-10 flex min-h-10 shrink-0 items-center">
                        <span className="text-xl font-bold tracking-tight text-primary sm:text-2xl lg:text-[1.7rem]">Opperd</span>
                    </Link>

                    {/* Desktop search bar - truly centered regardless of side widths */}
                    <div className="pointer-events-none absolute inset-0 hidden items-center justify-center px-40 lg:flex xl:px-48">
                        <div className="pointer-events-auto w-full max-w-2xl">
                            <SearchBar />
                        </div>
                    </div>

                    {/* Desktop Actions */}
                    <div className="z-10 flex min-w-0 shrink-0 items-center justify-end gap-0.5 sm:gap-1">
                        <div className="flex shrink-0 items-center lg:hidden">
                            {/* Shudhu trigger — popup uporer SearchBar-e ekta-i */}
                            <SearchBar withDialog={false} />
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                            {/* Location */}
                            {location?.country && (
                                <div
                                    title={location.country}
                                    className="hidden h-10 w-10 shrink-0 cursor-default items-center justify-center rounded-lg border border-zinc-100 text-base dark:border-zinc-800 sm:flex"
                                >
                                    {location.countryCode ? (
                                        <span className="text-lg leading-none">
                                            {location.countryCode
                                                .toUpperCase()
                                                .replace(/./g, (char) =>
                                                    String.fromCodePoint(127397 + char.charCodeAt(0))
                                                )}
                                        </span>
                                    ) : (
                                        <span>🌍</span>
                                    )}
                                </div>
                            )}
                            <CartDrawer />
                            {user && <NotificationDropdown />}
                            <span className="hidden shrink-0 sm:flex"><Theme /></span>
                        </div>
                        <div className="mx-1 hidden h-6 w-px bg-zinc-200 dark:bg-zinc-800 sm:block" />

                        {/* Sell Product */}
                        <SellProduct />

                        {/* User — loading-e Join button jeno flash na kore */}
                        {loading ? (
                            <div className="h-10 w-10 shrink-0" aria-hidden="true" />
                        ) : user ? (
                            <UserMenu />
                        ) : (
                            <Button
                                asChild
                                className="flex h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-2.5 text-sm text-white hover:bg-blue-500/90 sm:px-3 md:px-4"
                                title="Sign up"
                            >
                                <Link href="/join">
                                <UserRoundPlus size={17} className="shrink-0" />
                                <span className="hidden sm:inline">Sign up</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Quick links row */}
            <nav aria-label="Marketplace" className="border-t border-zinc-100/80 dark:border-zinc-800/70">
                <div className="container mx-auto flex items-center gap-1 overflow-x-auto px-2.5 sm:px-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <Link href="/products" className="flex h-10 shrink-0 items-center rounded-md px-2.5 text-sm font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400">
                        All products
                    </Link>
                    <Link href="/sell" className="flex h-10 shrink-0 items-center rounded-md px-2.5 text-sm font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400">
                        Sell a product
                    </Link>
                    {user ? (
                        <>
                            <Link href="/orders" className="flex h-10 shrink-0 items-center rounded-md px-2.5 text-sm font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400">
                                My orders
                            </Link>
                            <Link href="/dashboard" className="flex h-10 shrink-0 items-center rounded-md px-2.5 text-sm font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400">
                                Dashboard
                            </Link>
                        </>
                    ) : (
                        <Link href="/login" className="flex h-10 shrink-0 items-center rounded-md px-2.5 text-sm font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400">
                            Log in
                        </Link>
                    )}
                </div>
            </nav>
        </header>
    );
}
