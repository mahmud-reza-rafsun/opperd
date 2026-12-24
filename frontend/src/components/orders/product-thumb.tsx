import Image from "next/image";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

// next.config.ts e allowed remote host gulo; onno host er image hole
// optimizer error khabe bole plain img fallback use kora hoy.
const OPTIMIZED_HOSTS = new Set(["images.unsplash.com", "res.cloudinary.com"]);

function isOptimizable(src: string): boolean {
    if (src.startsWith("/")) return true;
    try {
        return OPTIMIZED_HOSTS.has(new URL(src).hostname);
    } catch {
        return false;
    }
}

export function ProductThumb({
    src,
    alt,
    className,
    sizes = "(max-width: 640px) 56px, 72px",
}: {
    src?: string;
    alt: string;
    className?: string;
    sizes?: string;
}) {
    const boxClass = cn(
        "relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted sm:h-[72px] sm:w-[72px]",
        className,
    );

    if (!src) {
        return (
            <div className={boxClass} aria-hidden="true">
                <Package className="h-6 w-6 text-muted-foreground" />
            </div>
        );
    }

    if (isOptimizable(src)) {
        return (
            <div className={boxClass}>
                <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
            </div>
        );
    }

    return (
        <div className={boxClass}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
        </div>
    );
}
