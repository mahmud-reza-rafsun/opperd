import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { dashboardService } from "@/service/dashboard.service";
import { asList, normalizeUser } from "@/types/order.type";
import { AdminUsersTable } from "../../_components/Admin/AdminTables";

export const metadata: Metadata = {
    title: "Admin — Users",
    description: "Manage Opperd users from the admin dashboard.",
};

async function UsersList() {
    const res = await dashboardService.getAdminUsers();
    const users = asList(res.data, ["users"]).map(normalizeUser);

    if (res.error) {
        return <ErrorState message={res.error} showLogin={res.status === 401} />;
    }
    if (users.length === 0) {
        return <EmptyState title="No users yet" message="Registered users will appear here." />;
    }
    return <AdminUsersTable users={users} />;
}

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-4 text-xl font-semibold tracking-tight sm:mb-6 sm:text-2xl">Users</h1>
            <Card>
                <CardHeader>
                    <CardTitle>All users</CardTitle>
                </CardHeader>
                <CardContent>
                    <Suspense fallback={<ListSkeleton rows={6} />}>
                        <UsersList />
                    </Suspense>
                </CardContent>
            </Card>
        </main>
    );
}
