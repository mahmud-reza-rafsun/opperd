"use client";

import { UserRoundPlus, } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import NotificationDropdown from "./Notification";
import Theme from "@/components/provider/Theme";
import SellProduct from "./SellProduct";
import { useUser } from "@/hooks/useUser";
import UserMenu from "@/components/modules/user/User";
import SearchBar from "../SearchBar/SearchBar";
import { CartDrawer } from "./AddToCard";
import { DesktopLocationMenu } from "./TopBarMenu";
import LanguageMenu from "./LanguageMenu";
import { useLanguage } from "@/hooks/useLanguage";
import LogoMark from "@/components/Layout/Logo";

export default function Navbar() {
    const { user, loading } = useUser();
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    // Mobile-e top navbar nai — bottom nav-i main navigation,
    // duita navbar eksathe biroktikor. Desktop-e (md+) ager motoi.
    return (
        <header className="sticky top-0 z-50 hidden w-full border-b border-zinc-100 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.03)] backdrop-blur transition-colors md:block dark:border-zinc-800/70 dark:bg-gray-900/95">

            <div className="container mx-auto px-2.5 sm:px-4">

                <div className="relative flex h-16 min-w-0 items-center justify-between gap-1.5 sm:gap-3 lg:gap-5">
                    {/* Logo */}
                    <Link href="/" aria-label="Opperd home" className="z-10 flex min-h-10 shrink-0 items-center gap-2">
                        <LogoMark className="h-11 w-11 lg:h-12 lg:w-12" />
                    </Link>

                    {/* Desktop search bar - truly centered regardless of side widths */}
                    <div className="pointer-events-none absolute inset-0 hidden items-center justify-center px-40 lg:flex xl:px-48">
                        <div className="pointer-events-auto flex w-full max-w-2xl justify-center">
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
                            {/* Order: language, location, dark/light switch */}
                            <LanguageMenu />
                            <DesktopLocationMenu />
                            <span className="hidden shrink-0 sm:flex"><Theme /></span>
                            <CartDrawer />
                            {user && <NotificationDropdown />}
                        </div>
                        <div className="mx-1 hidden h-6 w-px bg-zinc-100 dark:bg-zinc-800/60 sm:block" />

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
                                <span className="hidden sm:inline">{t("signUp")}</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
