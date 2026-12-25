"use client";

// Website-e dhuklei prothome logo loading splash — pray 1 second,
// tarpor fade hoye content. Shudhu prothom load-e, route change-e na.
import { useEffect, useState } from "react";
import LogoMark from "@/components/Layout/Logo";

export default function SplashScreen() {
    const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

    useEffect(() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const showMs = reduced ? 300 : 1000;
        const fadeTimer = setTimeout(() => setPhase("fade"), showMs);
        const goneTimer = setTimeout(() => setPhase("gone"), showMs + 350);
        return () => {
            clearTimeout(fadeTimer);
            clearTimeout(goneTimer);
        };
    }, []);

    if (phase === "gone") return null;

    return (
        <div
            aria-hidden="true"
            className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-background transition-opacity duration-300 ${
                phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
        >
            <span className="flex animate-[splash-logo_0.9s_ease-out_both] items-center gap-3 text-5xl font-bold tracking-tight text-primary">
                <LogoMark className="h-16 w-16" />
                Opperd
            </span>
            <span className="h-1 w-28 overflow-hidden rounded-full bg-primary/15">
                <span className="block h-full w-full origin-left animate-[splash-bar_1s_ease-out_both] rounded-full bg-primary" />
            </span>
            <style>{`
                @keyframes splash-logo {
                    from { opacity: 0; transform: translateY(10px) scale(0.96); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
                @keyframes splash-bar {
                    from { transform: scaleX(0); }
                    to { transform: scaleX(1); }
                }
            `}</style>
        </div>
    );
}
