"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Bell, PackageCheck } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message: string;
    link: string | null;
    readAt: string | null;
    createdAt: string;
}

const POLL_MS = 15_000;

function timeAgo(value: string) {
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(value).toLocaleDateString();
}

export default function NotificationDropdown() {
    const [notifs, setNotifs] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const mountedRef = useRef(true);

    const load = useCallback(async () => {
        try {
            const res = await fetch("/api/notifications", { cache: "no-store" });
            const result = await res.json().catch(() => null);
            if (!mountedRef.current) return;
            if (!res.ok || !result?.success) {
                setError(result?.error || "Could not load notifications.");
                return;
            }
            setError(null);
            setNotifs(result.data?.notifications ?? []);
            setUnreadCount(result.data?.unreadCount ?? 0);
        } catch {
            if (mountedRef.current) setError("Could not load notifications.");
        } finally {
            if (mountedRef.current) setLoading(false);
        }
    }, []);

    // Live update: 15 second por por poll + tab-e ferot ele sathe sathe.
    // Vercel serverless-e SSE-r cheye polling-i reliable.
    useEffect(() => {
        mountedRef.current = true;
        void load();
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") void load();
        }, POLL_MS);
        const onFocus = () => void load();
        window.addEventListener("focus", onFocus);
        return () => {
            mountedRef.current = false;
            window.clearInterval(timer);
            window.removeEventListener("focus", onFocus);
        };
    }, [load]);

    const markAllRead = async () => {
        const previous = notifs;
        const previousUnread = unreadCount;
        const now = new Date().toISOString();
        setNotifs((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? now })));
        setUnreadCount(0);
        const res = await fetch("/api/notifications/read-all", { method: "PATCH" }).catch(() => null);
        if (!res?.ok) {
            setNotifs(previous);
            setUnreadCount(previousUnread);
        }
    };

    const markRead = async (id: string) => {
        const target = notifs.find((n) => n.id === id);
        if (!target || target.readAt) return;
        const now = new Date().toISOString();
        setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: now } : n)));
        setUnreadCount((count) => Math.max(0, count - 1));
        await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
            method: "PATCH",
        }).catch(() => null);
    };

    return (
        <DropdownMenu onOpenChange={(open) => { if (open) void load(); }}>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="relative h-10 w-10 shrink-0 text-zinc-700 dark:text-zinc-200 cursor-pointer" aria-label="Notifications">
                    <Bell size={20} />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-0.5 text-[10px] font-semibold text-white">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-80 max-w-[calc(100vw-1rem)] bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800/60 text-zinc-900 dark:text-zinc-100 shadow-xl" align="end" sideOffset={6} collisionPadding={8}>
                <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-100 dark:border-zinc-800/60">
                    <DropdownMenuLabel className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 tracking-wide uppercase p-0">
                        Notifications
                    </DropdownMenuLabel>
                    {unreadCount > 0 && (
                        <button onClick={() => void markAllRead()} className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer transition-colors font-medium">
                            Mark all as read
                        </button>
                    )}
                </div>
                <DropdownMenuGroup className="max-h-80 overflow-y-auto p-1">
                    {loading ? (
                        <div className="space-y-2 p-2" aria-label="Loading notifications">
                            {[0, 1, 2].map((item) => (
                                <div key={item} className="h-12 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800" />
                            ))}
                        </div>
                    ) : error ? (
                        <div className="px-3 py-6 text-center">
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">{error}</p>
                            <button onClick={() => void load()} className="mt-2 text-xs font-medium text-blue-600 hover:underline cursor-pointer">
                                Try again
                            </button>
                        </div>
                    ) : notifs.length === 0 ? (
                        <div className="px-3 py-8 text-center">
                            <PackageCheck className="mx-auto h-6 w-6 text-zinc-400" />
                            <p className="mt-2 text-sm font-medium">No notifications yet</p>
                            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                                Order and payment updates will appear here.
                            </p>
                        </div>
                    ) : (
                        notifs.map((notif) => {
                            const content = (
                                <>
                                    <div className="relative shrink-0 mt-0.5">
                                        <Avatar className="h-8 w-8 rounded-md">
                                            <AvatarFallback className="text-[11px] font-semibold bg-blue-600/10 text-blue-600 dark:text-blue-400 rounded-md">
                                                OP
                                            </AvatarFallback>
                                        </Avatar>
                                        {!notif.readAt && (
                                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-500 border border-white dark:border-zinc-900" />
                                        )}
                                    </div>
                                    <div className="flex flex-1 flex-col min-w-0 gap-0.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`text-sm truncate ${!notif.readAt ? "font-semibold text-zinc-900 dark:text-zinc-100" : "font-medium text-zinc-600 dark:text-zinc-400"}`}>
                                                {notif.title}
                                            </span>
                                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 shrink-0">{timeAgo(notif.createdAt)}</span>
                                        </div>
                                        <span className={`text-[12px] leading-snug ${!notif.readAt ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-500 dark:text-zinc-500"}`}>{notif.message}</span>
                                    </div>
                                </>
                            );
                            const className = "gap-2.5 px-2 py-2 cursor-pointer rounded-md items-start focus:bg-zinc-100 dark:focus:bg-zinc-800/80 transition-colors";
                            return notif.link ? (
                                <DropdownMenuItem key={notif.id} asChild className={className}>
                                    <Link href={notif.link} onClick={() => void markRead(notif.id)}>
                                        {content}
                                    </Link>
                                </DropdownMenuItem>
                            ) : (
                                <DropdownMenuItem key={notif.id} className={className} onClick={() => void markRead(notif.id)}>
                                    {content}
                                </DropdownMenuItem>
                            );
                        })
                    )}
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
