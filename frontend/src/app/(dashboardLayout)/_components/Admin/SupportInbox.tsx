"use client";

// Admin/CX support inbox: chatbot je proshner uttor pareni segulo
// ekhane ashe, reply dile customer-er chatbot-e dekha jay.
// Niche spam/scam blocked list (unblock sudhu Super Admin).
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    closeSupportAction,
    replySupportAction,
    unblockSupportAction,
} from "@/components/actions/support.action";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, StatusBadge } from "@/components/orders/order-ui";
import { formatDateTime } from "@/types/order.type";
import { useUser } from "@/hooks/useUser";
import { cn } from "@/lib/utils";

export interface SupportMsg {
    id: string;
    sender: string;
    body: string;
    flagged?: boolean;
    createdAt?: string;
}
export interface SupportConv {
    id: string;
    visitorId: string;
    status: string;
    lastMessageAt?: string;
    messages: SupportMsg[];
}
export interface SupportBlockItem {
    id: string;
    visitorId: string;
    reason: string;
    offenseCount: number;
    blockedUntil: string;
}

function ConversationCard({ conv }: { conv: SupportConv }) {
    const router = useRouter();
    const [reply, setReply] = useState("");
    const [isPending, startTransition] = useTransition();
    const messages = [...conv.messages].reverse();

    const run = (
        action: () => Promise<{ success: boolean; error?: string | null }>,
        ok: string,
    ) =>
        startTransition(async () => {
            const res = await action();
            if (res.success) {
                toast.success(ok);
                setReply("");
                router.refresh();
            } else {
                toast.error(res.error || "Something went wrong.");
            }
        });

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="break-all">Visitor {conv.visitorId.slice(0, 18)}…</span>
                    <StatusBadge status={conv.status} />
                    <span className="text-xs font-normal text-muted-foreground">
                        {formatDateTime(conv.lastMessageAt)}
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
                <div className="grid max-h-72 gap-2 overflow-y-auto">
                    {messages.map((m) => (
                        <p
                            key={m.id}
                            className={cn(
                                "max-w-[90%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words",
                                m.sender === "CUSTOMER"
                                    ? "justify-self-start bg-muted"
                                    : "justify-self-end bg-[#0074E8] text-white",
                                m.flagged && "border border-destructive/50",
                            )}>
                            <span className="mb-0.5 block text-[11px] font-semibold opacity-80">
                                {m.sender}
                                {m.flagged ? " · flagged spam/scam" : ""}
                            </span>
                            {m.body}
                        </p>
                    ))}
                </div>
                <Textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Reply to customer…"
                    rows={2}
                    aria-label="Support reply"
                />
                <div className="flex flex-wrap gap-2">
                    <Button
                        size="sm"
                        className="h-10 px-4 sm:h-9"
                        disabled={isPending || !reply.trim()}
                        onClick={() =>
                            run(() => replySupportAction(conv.id, reply), "Reply sent")
                        }>
                        Send reply
                    </Button>
                    {conv.status !== "CLOSED" ? (
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-10 px-4 sm:h-9"
                            disabled={isPending}
                            onClick={() =>
                                run(() => closeSupportAction(conv.id), "Conversation closed")
                            }>
                            Close
                        </Button>
                    ) : null}
                </div>
            </CardContent>
        </Card>
    );
}

export default function SupportInbox({
    conversations,
    blocks,
}: {
    conversations: SupportConv[];
    blocks: SupportBlockItem[];
}) {
    const { user } = useUser();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const now = Date.now();

    return (
        <div className="grid gap-4 sm:gap-6">
            {conversations.length === 0 ? (
                <EmptyState
                    title="No support chats yet"
                    message="Customer chatbot messages will appear here."
                />
            ) : (
                conversations.map((conv) => (
                    <ConversationCard key={conv.id} conv={conv} />
                ))
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Blocked visitors (spam/scam)</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2">
                    {blocks.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No blocked visitors.
                        </p>
                    ) : (
                        blocks.map((block) => (
                            <div
                                key={block.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
                                <span className="min-w-0 break-all">
                                    {block.visitorId.slice(0, 22)}… · {block.reason} ·
                                    offenses {block.offenseCount} · until{" "}
                                    {formatDateTime(block.blockedUntil)}
                                    {new Date(block.blockedUntil).getTime() > now
                                        ? " (active)"
                                        : " (expired)"}
                                </span>
                                {user?.role === "SUPER_ADMIN" ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-9 px-3"
                                        disabled={isPending}
                                        onClick={() =>
                                            startTransition(async () => {
                                                const res =
                                                    await unblockSupportAction(block.id);
                                                if (res.success) {
                                                    toast.success("Visitor unblocked");
                                                    router.refresh();
                                                } else {
                                                    toast.error(
                                                        res.error || "Could not unblock.",
                                                    );
                                                }
                                            })
                                        }>
                                        Unblock
                                    </Button>
                                ) : null}
                            </div>
                        ))
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
