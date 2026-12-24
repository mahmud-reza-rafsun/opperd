import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
    title: "Admin — Users",
    description: "Manage Opperd users from the admin dashboard.",
};

// Admin users list UI. User list API integration baki ache —
// API ready hole ekhane fetch kore table e bosate hobe.
export default function Page() {
    return (
        <main className="mx-auto w-full max-w-6xl px-4 py-8">
            <h1 className="mb-6 text-2xl font-bold">Users</h1>
            <Card>
                <CardHeader>
                    <CardTitle>All users</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Joined</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                                        No users to show yet.
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
