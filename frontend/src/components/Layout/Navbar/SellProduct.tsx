"use client";

// Navbar-er Sell button soja /sell page-e jay — bottom nav-er eki rule.
// Age ekhane alada dialog chilo: seta seller-account gate bypass korto
// ar chobir blob: URL backend-e pathiye dito (server-e oi URL chole na),
// tai ekhon ekta-i sell flow: /sell page-er form (Cloudinary upload shoho).
// Login na thakle popup noy — soja login, login-er por /sell-e fire ashe.
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/useUser";
import { useLanguage } from "@/hooks/useLanguage";

export default function SellProduct() {
    const { user, loading } = useUser();
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const href = !loading && !user ? "/login?redirect=/sell" : "/sell";

    return (
        <Button
            asChild
            className="flex h-10 min-w-10 shrink-0 cursor-pointer items-center gap-1.5 bg-blue-500 px-2.5 text-sm font-medium text-white hover:bg-blue-500/90 sm:px-3 md:px-4"
        >
            <Link href={href} aria-label="Sell a product">
                <Plus size={20} className="shrink-0" />
                {/* lg-te search bar-er jayga rakhte label shudhu xl theke */}
                <span className="hidden xl:inline">{t("sellProduct")}</span>
            </Link>
        </Button>
    );
}
