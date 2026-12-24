
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    PanelLeft,
    ChevronRight,
    Store,
} from "lucide-react";

import {
    SidebarTrigger,
} from "@/components/ui/sidebar";

import { Separator } from "@/components/ui/separator";
import UserSession from "../user/User";
import Theme from "@/components/provider/Theme";
import NotificationDropdown from "@/components/Layout/Navbar/Notification";

const pageTitles: Record<string, string> = {
    dashboard: "Dashboard",
    users: "Users",
    "manage-products": "Products",
    "manage-orders": "Orders",
    settings: "Settings",
};

export default function DashboardNavbar() {
    const pathname = usePathname();

    const currentPage =
        pathname.split("/").filter(Boolean).pop() || "dashboard";

    const pageTitle =
        pageTitles[currentPage] ||
        currentPage
            .split("-")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

    return (
        <header className="sticky top-2 z-30 mx-3 flex h-12.5 shrink-0 items-center justify-between gap-2 rounded-lg border bg-background dark:bg-[#171717] px-3 sm:mx-6 sm:px-5 lg:mx-8">
            <div className="flex min-w-0 items-center gap-3">
                <SidebarTrigger className="-ml-1 size-10 shrink-0 sm:size-9">
                    <PanelLeft className="size-5" />
                </SidebarTrigger>

                <Separator orientation="vertical" className="" />

                <div className="flex min-w-0 items-center gap-2 text-sm">
                    <span className="hidden text-muted-foreground sm:inline">
                        Workspace
                    </span>

                    <ChevronRight className="hidden size-3 text-muted-foreground sm:inline" />

                    <h1 className="truncate font-semibold">
                        {pageTitle}
                    </h1>
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
                <Link
                    href="/"
                    className="hidden h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-accent sm:inline-flex sm:h-9">
                    <Store className="size-4" />
                    View site
                </Link>
                <NotificationDropdown />
                <Theme />
                <UserSession />
            </div>
        </header>
    );
}
