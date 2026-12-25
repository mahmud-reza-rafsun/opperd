"use client";

// Mobile top bar — left-e logo, right-e three-dot menu.
// Bottom nav ager motoi main navigation, eta shudhu logo + menu.
import Link from "next/link";
import TopBarMenu from "./TopBarMenu";
import LogoMark from "@/components/Layout/Logo";

export default function MobileTopBar() {
    return (
        <header className="sticky top-0 z-50 w-full border-b border-zinc-100 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.03)] backdrop-blur transition-colors md:hidden dark:border-zinc-800/70 dark:bg-gray-900/95">
            <div className="flex h-14 items-center justify-between px-4">
                <Link href="/" aria-label="Opperd home" className="flex min-h-10 shrink-0 items-center gap-2">
                    <LogoMark className="h-8 w-8" />
                    <span className="text-xl font-semibold tracking-tight text-primary">Opperd</span>
                </Link>
                <TopBarMenu />
            </div>
        </header>
    );
}
