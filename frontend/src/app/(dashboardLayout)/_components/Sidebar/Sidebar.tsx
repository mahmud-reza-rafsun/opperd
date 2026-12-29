"use client";

import {
    LayoutDashboard,
    UserCircle,
    Users,
    Package,
    ShoppingBag,
    Wallet,
    Eye,
    Settings,
    Store,
    Plus,
    MessageCircle,
} from "lucide-react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
    Sidebar as ShadcnSidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from "@/components/ui/sidebar";
import LogoMark from "@/components/Layout/Logo";

interface SidebarProps {
    userRole?: string;
}

const navConfig = {
    SUPER_ADMIN: [
        {
            title: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
        },
        {
            title: "Visitors",
            href: "/dashboard/visitors",
            icon: Eye,
        },
        {
            title: "Users",
            href: "/users",
            icon: Users,
        },
        {
            title: "Products",
            href: "/manage-products",
            icon: Package,
        },
        {
            title: "Orders",
            href: "/manage-orders",
            icon: ShoppingBag,
        },
        {
            title: "Sellers",
            href: "/sellers",
            icon: Store,
        },
        {
            title: "Support",
            href: "/support",
            icon: MessageCircle,
        },
        {
            title: "Settings",
            href: "/settings",
            icon: Settings,
        },
    ],
    // CX admin-o backend-e admin API gulo pay, tai super admin-er
    // motoi asol admin page gulotei jay.
    CX_ADMIN: [
        {
            title: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
        },
        {
            title: "Visitors",
            href: "/dashboard/visitors",
            icon: Eye,
        },
        {
            title: "Users",
            href: "/users",
            icon: Users,
        },
        {
            title: "Products",
            href: "/manage-products",
            icon: Package,
        },
        {
            title: "Orders",
            href: "/manage-orders",
            icon: ShoppingBag,
        },
        {
            title: "Sellers",
            href: "/sellers",
            icon: Store,
        },
        {
            title: "Support",
            href: "/support",
            icon: MessageCircle,
        },
        {
            title: "Settings",
            href: "/settings",
            icon: Settings,
        },
    ],
    CUSTOMER: [
        {
            title: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
        },
        {
            title: "My Products",
            href: "/dashboard#my-products",
            icon: Package,
        },
        {
            title: "My Orders",
            href: "/dashboard#my-orders",
            icon: ShoppingBag,
        },
        {
            title: "Sales & Earnings",
            href: "/dashboard#sales-earnings",
            icon: Wallet,
        },
        {
            title: "Seller",
            href: "/dashboard/seller",
            icon: Store,
        },
        {
            title: "Profile",
            href: "/profile",
            icon: UserCircle,
        },
        {
            title: "Settings",
            href: "/settings",
            icon: Settings,
        },
    ],
};

export default function DashboardSidebar({ userRole }: SidebarProps) {
    const pathname = usePathname();
    const normalizedRole = userRole?.toUpperCase();

    const navLinks =
        navConfig[normalizedRole as keyof typeof navConfig] ??
        navConfig.CUSTOMER;

    return (
        <ShadcnSidebar
            collapsible="icon"
            variant="sidebar"
            className="border-r transition-[width] duration-300 ease-in-out"
        >
            {/* Header */}
            <SidebarHeader className="border-b px-3 group-data-[collapsible=icon]:px-0">
                <div
                    className="flex items-center gap-3 overflow-hidden px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                >
                    <Link href="/" aria-label="Opperd home" className="flex items-center gap-2 text-xl font-bold tracking-tight text-primary">
                        <LogoMark className="h-10 w-10" />
                    </Link>


                </div>
            </SidebarHeader>

            {/* Navigation */}
            <SidebarContent className="px-2 py-3 group-data-[collapsible=icon]:px-0">
                <SidebarGroup className="group-data-[collapsible=icon]:px-0">
                    <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden">
                        {normalizedRole === "SUPER_ADMIN" || normalizedRole === "CX_ADMIN" ? "Manage" : "My account"}
                    </SidebarGroupLabel>
                    <SidebarMenu className="gap-1">
                        {navLinks.map((link) => {
                            const isActive =
                                pathname === link.href ||
                                (link.href !== "" &&
                                    link.href !== "/dashboard" &&
                                    pathname.startsWith(`${link.href}/`));

                            const Icon = link.icon;

                            return (
                                <SidebarMenuItem key={link.href}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isActive}
                                        tooltip={link.title}
                                        className="h-11 mx-auto rounded-lg px-3 sm:h-10 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                                    >
                                        <Link
                                            href={link.href}
                                            className="flex w-full items-center gap-2 group-data-[collapsible=icon]:justify-center"
                                        >
                                            <Icon className="size-4.5 shrink-0" />

                                            <span className="truncate transition-opacity duration-200 group-data-[collapsible=icon]:hidden">
                                                {link.title}
                                            </span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t px-2 py-3 group-data-[collapsible=icon]:px-0">
                <SidebarMenu className="gap-1">
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip="Sell a product"
                            className="h-11 mx-auto rounded-lg px-3 sm:h-10 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
                            <Link href="/sell" className="flex w-full items-center gap-2 group-data-[collapsible=icon]:justify-center">
                                <Plus className="size-4.5 shrink-0" />
                                <span className="group-data-[collapsible=icon]:hidden">Sell a product</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip="View site"
                            className="h-11 mx-auto rounded-lg px-3 sm:h-10 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
                            <Link href="/" className="flex w-full items-center gap-2 group-data-[collapsible=icon]:justify-center">
                                <Store className="size-4.5 shrink-0" />
                                <span className="group-data-[collapsible=icon]:hidden">View site</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
            <SidebarRail />
        </ShadcnSidebar>
    );
}
