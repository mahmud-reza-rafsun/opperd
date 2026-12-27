import type { Metadata } from "next";
import { Suspense } from "react";
import {
    SidebarProvider,
    SidebarInset,
} from "@/components/ui/sidebar";

import DashboardSidebar from "./_components/Sidebar/Sidebar";
import DashboardNavbar from "./_components/Navbar/DashboardNavbar";
import DashboardLoading from "./loading";
import { Roles } from "@/constants/role";
import { userService } from "@/service/user.service";

// Dashboard/settings/admin page Google-e index hobe na.
export const metadata: Metadata = {
    robots: { index: false, follow: false },
};

export default function DashboardLayout({
    superAdmin,
    cxAdmin,
    customer
}: {
    superAdmin: React.ReactNode;
    cxAdmin: React.ReactNode;
    customer: React.ReactNode;
}) {
    return (
        <Suspense fallback={<DashboardLoading />}>
            <DashboardContent
                superAdmin={superAdmin}
                cxAdmin={cxAdmin}
                customer={customer}
            />
        </Suspense>
    );
}

async function DashboardContent({
    superAdmin,
    cxAdmin,
    customer
}: {
    superAdmin: React.ReactNode;
    cxAdmin: React.ReactNode;
    customer: React.ReactNode;
}) {
    const session = await userService.getMe();
    // getMe() backend-er { data: user } theke user tai return kore.
    const userRole = session?.data?.role;

    return (
        <SidebarProvider defaultOpen={true}>
            <DashboardSidebar userRole={userRole} />

            <SidebarInset className="min-w-0">
                <DashboardNavbar />

                <main className="min-w-0">
                    {
                        userRole === Roles.superAdmin
                            ? superAdmin
                            : userRole === Roles.cxAdmin
                                ? cxAdmin
                                : customer
                    }
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
