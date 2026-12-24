"use client";

import { Toaster } from "sonner";
import { useTheme } from "next-themes";

// Modern popup notification: upore dan dike, close button shoho,
// light/dark theme-er sathe mile jay.
export default function AppToaster() {
    const { resolvedTheme } = useTheme();

    return (
        <Toaster
            position="top-right"
            theme={resolvedTheme as "light" | "dark"}
            richColors
            closeButton
            expand
            duration={4000}
            toastOptions={{
                classNames: {
                    toast: "rounded-xl border shadow-lg",
                    title: "text-sm font-semibold",
                    description: "text-sm",
                },
            }}
        />
    );
}
