import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { supportService } from "@/service/support.service";
import SupportInbox from "../../_components/Admin/SupportInbox";

export const metadata: Metadata = {
    title: "Admin — Support",
    description: "Opperd chatbot support inbox and spam blocks.",
};

async function Inbox() {
    const [convRes, blockRes] = await Promise.all([
        supportService.adminConversations(),
        supportService.adminBlocks(),
    ]);
    if (convRes.error) {
        return (
            <ErrorState
                message={convRes.error}
                showLogin={convRes.status === 401}
            />
        );
    }
    return (
        <SupportInbox
            conversations={Array.isArray(convRes.data) ? convRes.data : []}
            blocks={Array.isArray(blockRes.data) ? blockRes.data : []}
        />
    );
}

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-1 text-xl font-semibold tracking-tight sm:text-2xl">
                Support inbox
            </h1>
            <p className="mb-4 text-sm text-muted-foreground sm:mb-6">
                Chatbot je proshner uttor pareni, segulo ekhane ashe. Reply dile
                customer-er chat-ei dekha jabe.
            </p>
            <Suspense fallback={<ListSkeleton rows={4} />}>
                <Inbox />
            </Suspense>
        </main>
    );
}
