import { Suspense } from "react";
import Footer from "@/components/Layout/Footer/Footer";
import Navbar from "@/components/Layout/Navbar/Navbar";
import MobileTopBar from "@/components/Layout/Navbar/MobileTopBar";
import MobileBottomNav from "@/components/Layout/Navbar/MobileBottomNav";


export default function Layout({ children }: { children: React.ReactNode }) {

    return (
        // Mobile-e bottom nav-er niche jeno content dhaka na pore —
        // bar-er height + safe-area poriman bottom padding (desktop-e nai)
        <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
            <MobileTopBar />
            <Navbar />
            <div className="f">
                {children}
            </div>
            <Footer />
            {/* usePathname runtime data — Cache Components-e Suspense
                chara prerender block hoy; fallback eki height-er bar */}
            <Suspense
                fallback={
                    <div
                        aria-hidden="true"
                        className="fixed inset-x-0 bottom-0 z-50 h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-zinc-100 bg-white md:hidden dark:border-zinc-800/70 dark:bg-gray-900"
                    />
                }
            >
                <MobileBottomNav />
            </Suspense>
        </div>
    );
}
