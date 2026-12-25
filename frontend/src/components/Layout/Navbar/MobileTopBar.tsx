"use client";

// Mobile top bar — left-e shudhu logo, right-e dark/light theme
// switch ar location set korar icon. Two-line menu nai.
import Link from "next/link";
import { DesktopLocationMenu } from "./TopBarMenu";
import LanguageMenu from "./LanguageMenu";
import LogoMark from "@/components/Layout/Logo";
import Theme from "@/components/provider/Theme";

export default function MobileTopBar() {
    return (
        <header className="sticky top-0 z-50 w-full border-b border-zinc-100 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.03)] backdrop-blur transition-colors md:hidden dark:border-zinc-800/70 dark:bg-gray-900/95">
            <div className="flex h-14 items-center justify-between px-4">
                <Link href="/" aria-label="Opperd home" className="flex min-h-10 shrink-0 items-center gap-2">
                    <LogoMark className="h-10 w-10" />
                </Link>
                <div className="flex shrink-0 items-center gap-1">
                    <LanguageMenu mobile />
                    <DesktopLocationMenu mobile />
                    <Theme />
                </div>
            </div>
        </header>
    );
}
